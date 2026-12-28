import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  amountDue,
  type ApiErrorBody,
  computeQuote,
  formatMoney,
  isPartMissing,
  type RepairDetail,
  type RepairPaymentRequest,
  type RepairStatus,
  type RepairStep,
  type UpdateQuoteRequest,
} from '@flycome/shared';

import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { detailInclude, toDetail } from './repair-mapper.js';

type Change = (tx: Prisma.TransactionClient, repair: RepairDetail) => Promise<void>;

/** Everything that happens to a repair between its creation and its last payment. */
@Injectable()
export class RepairStepsService {
  constructor(private readonly prisma: PrismaService) {}

  advance(repairerId: string, id: string, step: RepairStep): Promise<RepairDetail> {
    return this.change(repairerId, id, async (tx, repair) => {
      switch (step) {
        case 'START_DIAGNOSIS':
          requireStatus(repair, 'RECEIVED');
          return this.moveTo(tx, id, 'DIAGNOSIS');
        case 'ACCEPT_QUOTE':
          requireStatus(repair, 'DIAGNOSIS');
          if (!repair.quote.isComplete) {
            throw new BadRequestException("Complétez le devis avant d'enregistrer l'accord");
          }
          return this.moveTo(tx, id, 'QUOTE_ACCEPTED', workStatus(repair.parts));
        case 'FINISH':
          requireStatus(repair, 'IN_REPAIR');
          return this.moveTo(tx, id, 'READY');
      }
    });
  }

  updateQuote(repairerId: string, id: string, quote: UpdateQuoteRequest): Promise<RepairDetail> {
    return this.change(repairerId, id, async (tx, repair) => {
      if (repair.status === 'DELIVERED') {
        throw new ConflictException("L'appareil est déjà remis : le devis ne change plus");
      }
      const { total, isComplete } = computeQuote(quote);
      if (isComplete && total < repair.paid) {
        throw new BadRequestException(
          `Le client a déjà payé ${formatMoney(repair.paid)} : le total ne peut pas être inférieur`,
        );
      }

      const kept = quote.parts.map((part) => part.fault);
      await tx.repairPart.deleteMany({ where: { repairId: id, fault: { notIn: kept } } });
      for (const { fault, ...fields } of quote.parts) {
        const previous = repair.parts.find((part) => part.fault === fault);
        // A part from somewhere else is another part: it has not arrived yet.
        const isSamePart =
          previous?.source === fields.source && previous.supplierName === fields.supplierName;
        await tx.repairPart.upsert({
          where: { repairId_fault: { repairId: id, fault } },
          create: { repairId: id, fault, ...fields },
          update: { ...fields, receivedAt: isSamePart ? undefined : null },
        });
      }
      await tx.repair.update({ where: { id }, data: { laborPrice: quote.laborPrice } });

      if (repair.status === 'WAITING_PART' || repair.status === 'IN_REPAIR') {
        await this.followParts(tx, id, repair.status);
      }
    });
  }

  receivePart(repairerId: string, id: string, partId: string): Promise<RepairDetail> {
    return this.change(repairerId, id, async (tx, repair) => {
      requireStatus(repair, 'WAITING_PART');
      const { count } = await tx.repairPart.updateMany({
        where: { id: partId, repairId: id, receivedAt: null },
        data: { receivedAt: new Date() },
      });
      if (count === 0) throw outdated();
      await this.followParts(tx, id, repair.status);
    });
  }

  deliver(repairerId: string, id: string, payment: RepairPaymentRequest): Promise<RepairDetail> {
    return this.change(repairerId, id, async (tx, repair) => {
      requireStatus(repair, 'READY');
      if (!repair.quote.isComplete) {
        throw new BadRequestException("Complétez le devis avant de remettre l'appareil");
      }
      await this.savePayment(tx, repair, payment);
      await this.moveTo(tx, id, 'DELIVERED');
    });
  }

  addPayment(repairerId: string, id: string, payment: RepairPaymentRequest): Promise<RepairDetail> {
    return this.change(repairerId, id, async (tx, repair) => {
      requireStatus(repair, 'DELIVERED');
      if (payment.amount === 0) throw invalidAmount('Saisissez le montant reçu');
      await this.savePayment(tx, repair, payment);
    });
  }

  /** Runs a change on a locked repair, so simultaneous requests are handled one after the other. */
  private async change(repairerId: string, id: string, apply: Change): Promise<RepairDetail> {
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<unknown[]>`
        SELECT 1 FROM "Repair" WHERE "id" = ${id} AND "repairerId" = ${repairerId} FOR UPDATE`;
      if (locked.length === 0) throw new NotFoundException('Réparation introuvable');

      const read = () => tx.repair.findUniqueOrThrow({ where: { id }, include: detailInclude });
      await apply(tx, toDetail(await read()));
      return toDetail(await read());
    });
  }

  /** Records each status in the history. The repair stays on the last one. */
  private async moveTo(tx: Prisma.TransactionClient, id: string, ...statuses: RepairStatus[]) {
    const now = Date.now();
    await tx.repair.update({ where: { id }, data: { status: statuses.at(-1) } });
    await tx.repairEvent.createMany({
      // One millisecond apart, to keep their order.
      data: statuses.map((status, i) => ({ repairId: id, status, createdAt: new Date(now + i) })),
    });
  }

  /** Switches between waiting for a part and repairing, after the parts have changed. */
  private async followParts(tx: Prisma.TransactionClient, id: string, current: RepairStatus) {
    const rows = await tx.repairPart.findMany({ where: { repairId: id } });
    const next = workStatus(
      rows.map((row) => ({ source: row.source, isReceived: row.receivedAt !== null })),
    );
    if (next !== current) await this.moveTo(tx, id, next);
  }

  private async savePayment(
    tx: Prisma.TransactionClient,
    repair: RepairDetail,
    { amount, method, expectedDue }: RepairPaymentRequest,
  ) {
    const due = amountDue(repair);
    if (due !== expectedDue) throw outdated();
    if (amount > due) throw invalidAmount(`Le reste à payer est de ${formatMoney(due)}`);
    if (amount > 0) {
      await tx.repairPayment.create({ data: { repairId: repair.id, amount, method } });
    }
  }
}

function workStatus(parts: Parameters<typeof isPartMissing>[0][]): RepairStatus {
  return parts.some(isPartMissing) ? 'WAITING_PART' : 'IN_REPAIR';
}

function requireStatus(repair: RepairDetail, status: RepairStatus) {
  if (repair.status !== status) throw outdated();
}

function outdated(): ConflictException {
  return new ConflictException('Cette réparation a changé entre-temps. Actualisez la page.');
}

function invalidAmount(message: string): BadRequestException {
  return new BadRequestException({
    message,
    fieldErrors: { amount: message },
  } satisfies ApiErrorBody);
}
