import { z } from 'zod';

export const REPAIR_STATUSES = [
  'RECEIVED',
  'DIAGNOSIS',
  'QUOTE_ACCEPTED',
  'WAITING_PART',
  'IN_REPAIR',
  'READY',
  'DELIVERED',
] as const;
export type RepairStatus = (typeof REPAIR_STATUSES)[number];

export const REPAIR_STATUS_LABELS: Record<RepairStatus, string> = {
  RECEIVED: 'Reçu',
  DIAGNOSIS: 'Diagnostic',
  QUOTE_ACCEPTED: 'Devis accepté',
  WAITING_PART: 'Attente pièce',
  IN_REPAIR: 'En préparation',
  READY: 'Prêt',
  DELIVERED: 'Remis',
};

/** The tiles of the workshop (REP-08). Each one groups one or more statuses. */
export const REPAIR_STAGES = {
  diagnosis: { label: 'En diagnostic', statuses: ['RECEIVED', 'DIAGNOSIS'] },
  inProgress: {
    label: 'En cours de réparation',
    statuses: ['QUOTE_ACCEPTED', 'WAITING_PART', 'IN_REPAIR'],
  },
  ready: { label: 'Prêt', statuses: ['READY'] },
  delivered: { label: 'Remis', statuses: ['DELIVERED'] },
} satisfies Record<string, { label: string; statuses: RepairStatus[] }>;
export type RepairStage = keyof typeof REPAIR_STAGES;

export const FAULT_TYPES = ['HARD', 'SOFT'] as const;
export type FaultType = (typeof FAULT_TYPES)[number];

export const FAULT_LABELS = {
  HARD: {
    SCREEN: 'Écran cassé',
    BATTERY: 'Batterie',
    CHARGING: 'Charge',
    MOTHERBOARD: 'Carte mère',
    CAMERA: 'Caméra',
    AUDIO: 'Haut-parleur/micro',
    BACK_GLASS: 'Vitre arrière',
    BUTTONS: 'Boutons',
    OTHER: 'Autre',
  },
  SOFT: {
    FLASH: 'Flash/logiciel',
    ACCOUNT_UNLOCK: 'Déblocage compte',
    UPDATE: 'Mise à jour',
    DATA_RECOVERY: 'Récupération de données',
    VIRUS: 'Virus/lenteur',
  },
} satisfies Record<FaultType, Record<string, string>>;

export function faultLabel(type: FaultType, fault: string): string {
  return (FAULT_LABELS[type] as Record<string, string>)[fault] ?? fault;
}

export const PAYMENT_METHODS = ['CASH', 'CARD', 'TRANSFER', 'CHEQUE'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Espèces',
  CARD: 'Carte',
  TRANSFER: 'Virement',
  CHEQUE: 'Chèque',
};

const text = (message: string, max = 100) =>
  z.string(message).trim().min(1, message).max(max, `${max} caractères maximum`);

/** In millimes, up to 100 000 DT. */
const amount = z
  .number('Montant invalide')
  .int('Montant invalide')
  .min(0, 'Montant invalide')
  .max(100_000_000, 'Montant trop élevé');

const clientSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('existing'), id: text('Choisissez un client') }),
  z.object({
    kind: z.literal('new'),
    lastName: text('Saisissez le nom'),
    firstName: text('Saisissez le prénom'),
    phone: z
      .string('Saisissez le numéro')
      .transform((value) => value.replace(/\s/g, ''))
      .pipe(z.string().regex(/^\d{8}$/, 'Le numéro doit comporter 8 chiffres')),
  }),
]);

/** New repair (REP-09, REP-10, REP-12). A null price means "à définir". */
export const createRepairSchema = z
  .object({
    client: clientSchema,
    brand: text('Choisissez la marque', 50),
    model: text('Saisissez le modèle'),
    faultType: z.enum(FAULT_TYPES),
    faults: z.array(z.string()).min(1, 'Cochez au moins une panne').max(20),
    note: z.string().trim().max(500, '500 caractères maximum'),
    /** Price of the part of each hardware fault, for the client. */
    parts: z.array(z.object({ fault: z.string(), price: amount.nullable() })).max(20),
    laborPrice: amount.nullable(),
    deposit: z
      .object({ amount: amount.min(1, 'Montant invalide'), method: z.enum(PAYMENT_METHODS) })
      .nullable(),
  })
  .superRefine((repair, context) => {
    const issue = (path: (string | number)[], message: string) =>
      context.addIssue({ code: 'custom', path, message });

    const known = Object.keys(FAULT_LABELS[repair.faultType]);
    if (repair.faults.some((fault) => !known.includes(fault)) || hasDuplicates(repair.faults)) {
      issue(['faults'], 'Panne inconnue');
    }
    const expected = repair.faultType === 'HARD' ? repair.faults : [];
    const priced = repair.parts.map((part) => part.fault);
    if (priced.length !== expected.length || expected.some((fault) => !priced.includes(fault))) {
      issue(['parts'], 'Les pièces ne correspondent pas aux pannes');
    }
    const quote = computeQuote(repair);
    if (repair.deposit && quote.isComplete && repair.deposit.amount > quote.total) {
      issue(['deposit', 'amount'], "L'acompte dépasse le total du devis");
    }
  });

export type CreateRepairRequest = z.output<typeof createRepairSchema>;

function hasDuplicates(values: string[]): boolean {
  return new Set(values).size !== values.length;
}

export interface Quote {
  /** Sum of the known prices, in millimes. */
  total: number;
  /** False while a price is still "à définir": the total can go up. */
  isComplete: boolean;
}

export function computeQuote(repair: {
  laborPrice: number | null;
  parts: { price: number | null }[];
}): Quote {
  const prices = [repair.laborPrice, ...repair.parts.map((part) => part.price)];
  return {
    total: prices.reduce<number>((sum, price) => sum + (price ?? 0), 0),
    isComplete: prices.every((price) => price !== null),
  };
}

export const repairListQuerySchema = z.object({
  stage: z.enum(Object.keys(REPAIR_STAGES) as [RepairStage, ...RepairStage[]]),
  /** `nextCursor` of the previous page. */
  cursor: z.coerce.number().int().positive().optional(),
});
export type RepairListQuery = z.output<typeof repairListQuerySchema>;

export const clientSearchSchema = z.object({ search: z.string().trim().max(100).default('') });

export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
}

export interface RepairSummary extends Record<RepairStage, number> {
  /** Among `inProgress`, how many wait for a part. */
  waitingPart: number;
  /** Among `delivered`, how many are not fully paid. */
  deliveredUnpaid: number;
}

export interface RepairListItem {
  id: string;
  /** e.g. R-0006 */
  reference: string;
  status: RepairStatus;
  client: Client;
  brand: string;
  model: string;
  faultType: FaultType;
  faults: string[];
  quote: Quote;
  /** Sum of the payments, in millimes. */
  paid: number;
  createdAt: string;
}

export interface RepairPage {
  items: RepairListItem[];
  nextCursor: number | null;
}

export interface RepairDetail extends RepairListItem {
  note: string;
  laborPrice: number | null;
  parts: { id: string; fault: string; price: number | null }[];
  payments: { id: string; amount: number; method: PaymentMethod; createdAt: string }[];
  /** Status changes, oldest first. */
  events: { id: string; status: RepairStatus; createdAt: string }[];
}
