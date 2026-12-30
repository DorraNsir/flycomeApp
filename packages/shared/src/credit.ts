import { z } from 'zod';

import { amountSchema } from './money.js';
import { PAYMENT_METHODS, type PaymentMethod } from './repairs.js';

/** From this share of the limit, the credit of a repairer has to be watched (SA-05). */
const WATCHED_PERCENT = 80;

export function isCreditWatched({ debt, creditLimit }: { debt: number; creditLimit: number }) {
  return debt > 0 && debt * 100 >= creditLimit * WATCHED_PERCENT;
}

/** What the repairer can still order on credit (RG-02). */
export function availableCredit({ debt, creditLimit }: { debt: number; creditLimit: number }) {
  return Math.max(0, creditLimit - debt);
}

/** The account of a repairer at Flycom. Amounts are in millimes. */
export interface RepairerCredit {
  creditLimit: number;
  debt: number;
  /** End of the Pro version. Null when it was never offered. */
  proUntil: string | null;
}

export function isPro({ proUntil }: { proUntil: string | null }): boolean {
  return proUntil !== null && new Date(proUntil) > new Date();
}

/** `OPENING` is what the repairer already owed before using the app. */
export const CREDIT_ENTRY_KINDS = ['OPENING', 'PAYMENT', 'ORDER'] as const;
export type CreditEntryKind = (typeof CREDIT_ENTRY_KINDS)[number];
export const CREDIT_ENTRY_LABELS: Record<CreditEntryKind, string> = {
  OPENING: "Dette avant l'application",
  PAYMENT: 'Paiement reçu',
  ORDER: 'Commande à crédit',
};

/** Cancelled entries stay visible and no longer count (RG-11). */
export interface CreditEntry {
  id: string;
  kind: CreditEntryKind;
  amount: number;
  /** Only for payments. */
  method: PaymentMethod | null;
  /** Only for orders, e.g. C-0001. */
  orderReference: string | null;
  createdAt: string;
  cancelledAt: string | null;
}

export const creditLimitSchema = z.object({ creditLimit: amountSchema });
export type CreditLimitRequest = z.output<typeof creditLimitSchema>;

const entry = {
  amount: amountSchema.min(1, 'Saisissez un montant'),
  /** The debt shown on the screen: refuses a payment sent twice or decided on old figures. */
  expectedDebt: z.number().int().min(0),
};
export const creditEntrySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('OPENING'), ...entry }),
  z.object({ kind: z.literal('PAYMENT'), method: z.enum(PAYMENT_METHODS), ...entry }),
]);
export type CreditEntryRequest = z.output<typeof creditEntrySchema>;

/** `expectedProUntil` is the date shown on the screen, so that one press offers one month. */
export const proMonthSchema = z.object({ expectedProUntil: z.string().max(40).nullable() });
export type ProMonthRequest = z.output<typeof proMonthSchema>;
