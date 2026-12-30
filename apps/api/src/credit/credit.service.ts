import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type ApiErrorBody,
  type CreditEntryKind,
  type CreditEntryRequest,
  formatMoney,
  isCreditWatched,
  type ProMonthRequest,
  type RepairerCredit,
} from '@flycome/shared';

import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

interface LockedAccount {
  status: string;
  creditLimit: number;
  debt: number;
  proUntil: Date | null;
}

/** What an entry does to the debt. */
const SIGN: Record<CreditEntryKind, 1 | -1> = { OPENING: 1, PAYMENT: -1 };

/** 1 000 000 DT, well inside what the database column can hold. */
const MAX_DEBT = 1_000_000_000;

/** Credit and Pro version of the repairers (SA-06, SA-07). */
@Injectable()
export class CreditService {
  constructor(private readonly prisma: PrismaService) {}

  async get(repairerId: string): Promise<RepairerCredit> {
    const { proUntil, ...credit } = await this.prisma.repairer.findUniqueOrThrow({
      where: { id: repairerId },
      select: { creditLimit: true, debt: true, proUntil: true },
    });
    return { ...credit, proUntil: proUntil?.toISOString() ?? null };
  }

  setLimit(repairerId: string, creditLimit: number): Promise<void> {
    return this.change(repairerId, (tx, { debt }) => save(tx, repairerId, { debt, creditLimit }));
  }

  addEntry(repairerId: string, staffId: string, entry: CreditEntryRequest): Promise<void> {
    const { kind, amount, expectedDebt } = entry;
    return this.change(repairerId, async (tx, { debt, creditLimit }) => {
      if (debt !== expectedDebt) throw outdated();
      if (kind === 'PAYMENT' && amount > debt) {
        const message = `La dette est de ${formatMoney(debt)}`;
        throw new BadRequestException({
          message,
          fieldErrors: { amount: message },
        } satisfies ApiErrorBody);
      }
      const next = debt + SIGN[kind] * amount;
      if (next > MAX_DEBT) throw new BadRequestException('Dette trop élevée');
      const method = entry.kind === 'PAYMENT' ? entry.method : null;
      await tx.creditEntry.create({
        data: { repairerId, kind, amount, method, createdById: staffId },
      });
      await save(tx, repairerId, { creditLimit, debt: next });
    });
  }

  /** The entry stays in the history and its effect on the debt is undone (RG-11). */
  cancelEntry(repairerId: string, staffId: string, entryId: string): Promise<void> {
    return this.change(repairerId, async (tx, { debt, creditLimit }) => {
      const entry = await tx.creditEntry.findFirst({ where: { id: entryId, repairerId } });
      if (!entry) throw new NotFoundException('Opération introuvable');
      if (entry.cancelledAt) throw outdated();

      const next = debt - SIGN[entry.kind] * entry.amount;
      if (next < 0) {
        throw new ConflictException(
          "Cette dette est déjà payée en partie. Annulez d'abord le paiement.",
        );
      }
      await tx.creditEntry.update({
        where: { id: entryId },
        data: { cancelledAt: new Date(), cancelledById: staffId },
      });
      await save(tx, repairerId, { creditLimit, debt: next });
    });
  }

  /** Adds a month after the current end, or from now when the Pro version is over. */
  offerProMonth(repairerId: string, { expectedProUntil }: ProMonthRequest): Promise<void> {
    return this.change(repairerId, async (tx, { status, proUntil }) => {
      if (status !== 'ACTIVE') throw new ConflictException("Ce compte n'est pas actif");
      if ((proUntil?.toISOString() ?? null) !== expectedProUntil) throw outdated();
      const now = new Date();
      await tx.repairer.update({
        where: { id: repairerId },
        data: { proUntil: addMonth(proUntil && proUntil > now ? proUntil : now) },
      });
    });
  }

  /** Locks the account, so that two changes at the same time cannot lose one of them. */
  private async change(
    repairerId: string,
    apply: (tx: Prisma.TransactionClient, account: LockedAccount) => Promise<void>,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<unknown[]>`
        SELECT 1 FROM "Repairer" WHERE "id" = ${repairerId} FOR UPDATE`;
      if (locked.length === 0) throw new NotFoundException('Compte introuvable');
      const account = await tx.repairer.findUniqueOrThrow({
        where: { id: repairerId },
        select: { status: true, creditLimit: true, debt: true, proUntil: true },
      });
      // A refused repairer can still owe money, but a new one has to be approved first.
      if (account.status === 'PENDING') {
        throw new ConflictException("Validez d'abord ce compte");
      }
      await apply(tx, account);
    });
  }
}

async function save(
  tx: Prisma.TransactionClient,
  id: string,
  credit: { creditLimit: number; debt: number },
): Promise<void> {
  await tx.repairer.update({
    where: { id },
    data: { ...credit, isCreditWatched: isCreditWatched(credit) },
  });
}

/** 31 January gives 28 or 29 February, not a day in March. */
function addMonth(date: Date): Date {
  const next = new Date(date);
  next.setUTCMonth(next.getUTCMonth() + 1);
  if (next.getUTCDate() !== date.getUTCDate()) next.setUTCDate(0);
  return next;
}

const outdated = () =>
  new ConflictException('Ce compte a changé entre-temps. Vérifiez les montants et recommencez.');
