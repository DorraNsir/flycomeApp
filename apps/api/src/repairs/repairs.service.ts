import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type ApiErrorBody,
  type CreateRepairRequest,
  REPAIR_STAGES,
  type RepairDetail,
  type RepairListQuery,
  type RepairPage,
  type RepairStage,
  type RepairStatus,
  type RepairSummary,
} from '@flycome/shared';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { detailInclude, listInclude, toDetail, toListItem } from './repair-mapper.js';

const PAGE_SIZE = 30;

interface StatusCount {
  status: RepairStatus;
  count: number;
  unpaid: number;
}

/** Every method takes the id of the logged-in repairer, who only ever sees their own data. */
@Injectable()
export class RepairsService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(repairerId: string): Promise<RepairSummary> {
    const rows = await this.prisma.$queryRaw<StatusCount[]>`
      SELECT r."status"::text AS "status",
             count(*)::int AS "count",
             (count(*) FILTER (
               WHERE coalesce(r."laborPrice", 0) + coalesce(parts.total, 0)
                     > coalesce(payments.total, 0)
             ))::int AS "unpaid"
      FROM "Repair" r
      LEFT JOIN LATERAL (
        SELECT sum("price") AS total FROM "RepairPart" WHERE "repairId" = r."id"
      ) parts ON true
      LEFT JOIN LATERAL (
        SELECT sum("amount") AS total FROM "RepairPayment" WHERE "repairId" = r."id"
      ) payments ON true
      WHERE r."repairerId" = ${repairerId}
      GROUP BY r."status"`;

    const countOf = (stage: RepairStage) => {
      const statuses: RepairStatus[] = REPAIR_STAGES[stage].statuses;
      return rows
        .filter((row) => statuses.includes(row.status))
        .reduce((sum, row) => sum + row.count, 0);
    };
    return {
      diagnosis: countOf('diagnosis'),
      inProgress: countOf('inProgress'),
      ready: countOf('ready'),
      delivered: countOf('delivered'),
      waitingPart: rows.find((row) => row.status === 'WAITING_PART')?.count ?? 0,
      deliveredUnpaid: rows.find((row) => row.status === 'DELIVERED')?.unpaid ?? 0,
    };
  }

  /** Latest first. */
  async list(repairerId: string, { stage, cursor }: RepairListQuery): Promise<RepairPage> {
    const rows = await this.prisma.repair.findMany({
      where: {
        repairerId,
        status: { in: REPAIR_STAGES[stage].statuses },
        number: cursor === undefined ? undefined : { lt: cursor },
      },
      include: listInclude,
      orderBy: { number: 'desc' },
      // One more than the page, to know whether there is a next one.
      take: PAGE_SIZE + 1,
    });
    const page = rows.slice(0, PAGE_SIZE);
    return {
      items: page.map(toListItem),
      nextCursor: rows.length > PAGE_SIZE ? (page.at(-1)?.number ?? null) : null,
    };
  }

  async get(repairerId: string, id: string): Promise<RepairDetail> {
    const row = await this.prisma.repair.findFirst({
      where: { id, repairerId },
      include: detailInclude,
    });
    if (!row) throw new NotFoundException('Réparation introuvable');
    return toDetail(row);
  }

  async create(repairerId: string, request: CreateRepairRequest): Promise<RepairDetail> {
    const { client, parts, deposit, ...fields } = request;
    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const clientId = await this.resolveClient(tx, repairerId, client);
        // Locks the repairer's row, so two repairs can never get the same number.
        const { lastRepairNumber } = await tx.repairer.update({
          where: { id: repairerId },
          data: { lastRepairNumber: { increment: 1 } },
          select: { lastRepairNumber: true },
        });
        return tx.repair.create({
          data: {
            ...fields,
            repairerId,
            clientId,
            number: lastRepairNumber,
            parts: { create: parts },
            payments: deposit ? { create: deposit } : undefined,
            events: { create: { status: 'RECEIVED' } },
          },
          include: detailInclude,
        });
      });
      return toDetail(row);
    } catch (error) {
      // The same new client sent twice at the same time.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw phoneTaken('un client existant');
      }
      throw error;
    }
  }

  private async resolveClient(
    tx: Prisma.TransactionClient,
    repairerId: string,
    client: CreateRepairRequest['client'],
  ): Promise<string> {
    if (client.kind === 'existing') {
      const found = await tx.client.findFirst({ where: { id: client.id, repairerId } });
      if (!found) {
        throw new BadRequestException({
          message: 'Client introuvable',
          fieldErrors: { 'client.id': 'Choisissez un client' },
        } satisfies ApiErrorBody);
      }
      return found.id;
    }

    const { firstName, lastName, phone } = client;
    const existing = await tx.client.findUnique({
      where: { repairerId_phone: { repairerId, phone } },
    });
    if (existing) throw phoneTaken(`${existing.firstName} ${existing.lastName}`);
    const created = await tx.client.create({ data: { repairerId, firstName, lastName, phone } });
    return created.id;
  }
}

function phoneTaken(owner: string): ConflictException {
  return new ConflictException({
    message: 'Ce client est déjà enregistré',
    fieldErrors: {
      'client.phone': `Ce numéro est celui de ${owner}. Utilisez « Client existant ».`,
    },
  } satisfies ApiErrorBody);
}
