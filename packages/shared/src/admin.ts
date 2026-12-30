import { z } from 'zod';

import type { Boutique } from './auth.js';
import type { CreditEntry, RepairerCredit } from './credit.js';

export const REPAIRER_STATUSES = ['PENDING', 'ACTIVE', 'REFUSED'] as const;
export type RepairerStatus = (typeof REPAIRER_STATUSES)[number];

/** The tiles of the super admin (SA-02, SA-05). Each one opens a list. */
export const REPAIRER_FILTERS = [
  'pending',
  'active',
  'creditWatch',
  'missingPatente',
  'refused',
] as const;
export type RepairerFilter = (typeof REPAIRER_FILTERS)[number];
export const REPAIRER_FILTER_LABELS: Record<RepairerFilter, string> = {
  pending: 'À valider',
  active: 'Actifs',
  creditWatch: 'Crédit à surveiller',
  missingPatente: 'Patente manquante',
  refused: 'Refusés',
};

export const repairerListQuerySchema = z.object({
  filter: z.enum(REPAIRER_FILTERS),
  boutiqueId: z.string().max(100).optional(),
  /** `nextCursor` of the previous page. */
  cursor: z.coerce.number().int().positive().optional(),
});
export type RepairerListQuery = z.output<typeof repairerListQuerySchema>;

export type RepairerCounts = Record<RepairerFilter, number>;

export interface BoutiqueSummary extends Boutique, RepairerCounts {
  /** Among `pending`, those that arrived since the super admin last opened this shop. */
  unseen: number;
}

/** Totals of the network, then of each shop. */
export interface AdminSummary extends RepairerCounts {
  boutiques: BoutiqueSummary[];
}

/** An account as the super admin sees it. */
export interface ManagedRepairer extends RepairerCredit {
  id: string;
  status: RepairerStatus;
  /** Null until the first approval. */
  identifier: string | null;
  firstName: string;
  lastName: string;
  shopName: string;
  email: string;
  whatsapp: string;
  address: string;
  boutique: Boutique;
  hasPatente: boolean;
  createdAt: string;
}

export interface ManagedRepairerDetail extends ManagedRepairer {
  /** Latest first. */
  creditEntries: CreditEntry[];
}

export interface ManagedRepairerPage {
  items: ManagedRepairer[];
  nextCursor: number | null;
}

/** The password is only known at this moment: the API keeps nothing but its hash. */
export interface CredentialsResponse {
  repairer: ManagedRepairerDetail;
  identifier: string;
  password: string;
}
