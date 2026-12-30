import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  AdminSummary,
  CreditEntry,
  CredentialsResponse,
  ManagedRepairer,
  ManagedRepairerDetail,
  ManagedRepairerPage,
  RepairerCounts,
  RepairerFilter,
  RepairerListQuery,
  RepairerStatus,
} from '@flycome/shared';

import { generatePassword, hashPassword } from '../auth/credentials.js';
import type { Prisma } from '../generated/prisma/client.js';
import { orderReference } from '../orders/order-mapper.js';
import { PrismaService } from '../prisma/prisma.service.js';

const PAGE_SIZE = 30;
const MAX_ENTRIES = 100;

const FILTERS: Record<RepairerFilter, Prisma.RepairerWhereInput> = {
  pending: { status: 'PENDING' },
  active: { status: 'ACTIVE' },
  creditWatch: { status: 'ACTIVE', isCreditWatched: true },
  missingPatente: { status: 'ACTIVE', patente: null },
  refused: { status: 'REFUSED' },
};

const managedSelect = {
  id: true,
  number: true,
  status: true,
  identifier: true,
  firstName: true,
  lastName: true,
  shopName: true,
  email: true,
  whatsapp: true,
  address: true,
  createdAt: true,
  creditLimit: true,
  debt: true,
  proUntil: true,
  boutique: { select: { id: true, name: true } },
  // Never the photo itself, which is heavy.
  patente: { select: { repairerId: true } },
} satisfies Prisma.RepairerSelect;

type ManagedRow = Prisma.RepairerGetPayload<{ select: typeof managedSelect }>;

/** Approval of the repairers by the super admin (SA-01 to SA-05). */
@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(): Promise<AdminSummary> {
    const filters = Object.keys(FILTERS) as RepairerFilter[];
    const [boutiques, unseen, ...counts] = await Promise.all([
      this.prisma.boutique.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
      this.countByBoutique({ ...FILTERS.pending, seenAt: null }),
      ...filters.map(async (filter) => ({
        filter,
        count: await this.countByBoutique(FILTERS[filter]),
      })),
    ]);
    const toCounts = (read: (count: Map<string, number>) => number) =>
      Object.fromEntries(
        counts.map(({ filter, count }) => [filter, read(count)]),
      ) as RepairerCounts;

    return {
      ...toCounts((count) => [...count.values()].reduce((sum, value) => sum + value, 0)),
      boutiques: boutiques.map((boutique) => ({
        ...boutique,
        ...toCounts((count) => count.get(boutique.id) ?? 0),
        unseen: unseen.get(boutique.id) ?? 0,
      })),
    };
  }

  /** Latest first. */
  async list({ filter, boutiqueId, cursor }: RepairerListQuery): Promise<ManagedRepairerPage> {
    const rows = await this.prisma.repairer.findMany({
      where: {
        ...FILTERS[filter],
        boutiqueId,
        number: cursor === undefined ? undefined : { lt: cursor },
      },
      select: managedSelect,
      orderBy: { number: 'desc' },
      // One more than the page, to know whether there is a next one.
      take: PAGE_SIZE + 1,
    });
    const page = rows.slice(0, PAGE_SIZE);
    return {
      items: page.map(toManaged),
      nextCursor: rows.length > PAGE_SIZE ? (page.at(-1)?.number ?? null) : null,
    };
  }

  /** Stops the alert of a shop. Its counter stays until a decision (SA-01). */
  async markSeen(boutiqueId: string): Promise<void> {
    await this.prisma.repairer.updateMany({
      where: { ...FILTERS.pending, boutiqueId, seenAt: null },
      data: { seenAt: new Date() },
    });
  }

  async get(id: string): Promise<ManagedRepairerDetail> {
    const [row, entries] = await Promise.all([
      this.find(id),
      this.prisma.creditEntry.findMany({
        where: { repairerId: id },
        select: {
          id: true,
          kind: true,
          amount: true,
          method: true,
          createdAt: true,
          cancelledAt: true,
          order: { select: { number: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: MAX_ENTRIES,
      }),
    ]);
    const creditEntries = entries.map(({ order, ...entry }): CreditEntry => ({
      ...entry,
      orderReference: order && orderReference(order.number),
      createdAt: entry.createdAt.toISOString(),
      cancelledAt: entry.cancelledAt?.toISOString() ?? null,
    }));
    return { ...toManaged(row), creditEntries };
  }

  async patente(id: string): Promise<{ mimeType: string; data: Uint8Array }> {
    const patente = await this.prisma.patente.findUnique({ where: { repairerId: id } });
    if (!patente) throw new NotFoundException('Patente introuvable');
    return patente;
  }

  approve(id: string): Promise<CredentialsResponse> {
    return this.issueCredentials(id, 'PENDING');
  }

  /** New password for an active account, when the first message was lost. */
  renewCredentials(id: string): Promise<CredentialsResponse> {
    return this.issueCredentials(id, 'ACTIVE');
  }

  /** Also closes the access of an account that was active. */
  async refuse(id: string): Promise<ManagedRepairerDetail> {
    await this.update(id, ['PENDING', 'ACTIVE'], { status: 'REFUSED' });
    return this.get(id);
  }

  async reopen(id: string): Promise<ManagedRepairerDetail> {
    await this.update(id, ['REFUSED'], { status: 'PENDING', seenAt: new Date() });
    return this.get(id);
  }

  private async issueCredentials(id: string, from: RepairerStatus): Promise<CredentialsResponse> {
    const { number } = await this.find(id);
    const identifier = `REP-${String(number).padStart(4, '0')}`;
    const password = generatePassword();
    const passwordHash = await hashPassword(password);
    await this.update(id, [from], { status: 'ACTIVE', identifier, passwordHash });
    return { repairer: await this.get(id), identifier, password };
  }

  /** Changes the account only from an expected status, and closes its sessions. */
  private async update(
    id: string,
    from: RepairerStatus[],
    data: Prisma.RepairerUpdateManyMutationInput,
  ): Promise<void> {
    await this.find(id);
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.repairer.updateMany({ where: { id, status: { in: from } }, data });
      if (count === 0) {
        throw new ConflictException('Ce compte a changé entre-temps. Actualisez la page.');
      }
      await tx.session.deleteMany({ where: { repairerId: id } });
    });
  }

  private async find(id: string): Promise<ManagedRow> {
    const row = await this.prisma.repairer.findUnique({ where: { id }, select: managedSelect });
    if (!row) throw new NotFoundException('Compte introuvable');
    return row;
  }

  private async countByBoutique(where: Prisma.RepairerWhereInput): Promise<Map<string, number>> {
    const rows = await this.prisma.repairer.groupBy({
      by: ['boutiqueId'],
      where,
      _count: { _all: true },
    });
    return new Map(rows.map((row) => [row.boutiqueId, row._count._all]));
  }
}

function toManaged(row: ManagedRow): ManagedRepairer {
  const { number: _number, patente, createdAt, proUntil, ...rest } = row;
  return {
    ...rest,
    hasPatente: patente !== null,
    createdAt: createdAt.toISOString(),
    proUntil: proUntil?.toISOString() ?? null,
  };
}
