import type { AdminSummary } from '@flycome/shared';
import { createContext, type ReactNode, use, useMemo } from 'react';

import { useSession } from './session';
import { usePolled } from './use-polled';

interface AdminSummaryValue {
  summary: AdminSummary | null;
  /** Sign-ups that arrived since their shop was last opened. */
  unseen: number;
  error: string | null;
  refresh: () => Promise<void>;
  /** Shows a summary received in the answer to a change. */
  replace: (summary: AdminSummary) => void;
}

const AdminSummaryContext = createContext<AdminSummaryValue | null>(null);

const countUnseen = (summary: AdminSummary) =>
  summary.boutiques.reduce((sum, boutique) => sum + boutique.unseen, 0);

/** Repairer accounts of the super admin (SA-01). Stays empty for the admin of a shop. */
export function AdminSummaryProvider({ children }: { children: ReactNode }) {
  const { account, client } = useSession();
  const isAllowed = account?.role === 'SUPER_ADMIN';
  const load = useMemo(
    () => (isAllowed ? () => client.get<AdminSummary>('/admin/summary') : null),
    [client, isAllowed],
  );
  const { data: summary, error, refresh, replace } = usePolled(load, countUnseen);

  const value = useMemo(
    () => ({ summary, unseen: summary ? countUnseen(summary) : 0, error, refresh, replace }),
    [summary, error, refresh, replace],
  );
  return <AdminSummaryContext value={value}>{children}</AdminSummaryContext>;
}

export function useAdminSummary(): AdminSummaryValue {
  const value = use(AdminSummaryContext);
  if (!value) throw new Error('useAdminSummary must be used inside AdminSummaryProvider');
  return value;
}
