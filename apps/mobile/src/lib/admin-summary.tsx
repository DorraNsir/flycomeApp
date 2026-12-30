import type { AdminSummary } from '@flycome/shared';
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Vibration } from 'react-native';

import { useSession } from './session';
import { errorMessage } from './use-focus-query';

const POLL_MS = 15_000;

interface AdminSummaryValue {
  summary: AdminSummary | null;
  /** The shop the super admin is looking at. Null for the whole network (SA-10). */
  boutiqueId: string | null;
  selectBoutique: (id: string | null) => void;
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

/** Counters of the super admin, checked again every 15 seconds while the app is open (SA-01). */
export function AdminSummaryProvider({ children }: { children: ReactNode }) {
  const { client } = useSession();
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [boutiqueId, selectBoutique] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Only the answer of the latest request is kept.
  const latest = useRef(0);
  const lastUnseen = useRef<number | null>(null);

  const replace = useCallback((next: AdminSummary) => {
    latest.current++;
    const unseen = countUnseen(next);
    if (lastUnseen.current !== null && unseen > lastUnseen.current) Vibration.vibrate();
    lastUnseen.current = unseen;
    setSummary(next);
    setError(null);
  }, []);

  const refresh = useCallback((): Promise<void> => {
    const request = ++latest.current;
    return client.get<AdminSummary>('/admin/summary').then(
      (next) => {
        if (request === latest.current) replace(next);
      },
      (failure: unknown) => {
        if (request === latest.current) setError(errorMessage(failure));
      },
    );
  }, [client, replace]);

  useEffect(() => {
    const check = () => {
      if (AppState.currentState === 'active') void refresh();
    };
    void refresh();
    const timer = setInterval(check, POLL_MS);
    const subscription = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [refresh]);

  const value = useMemo(
    () => ({
      summary,
      boutiqueId,
      selectBoutique,
      unseen: summary ? countUnseen(summary) : 0,
      error,
      refresh,
      replace,
    }),
    [summary, boutiqueId, error, refresh, replace],
  );
  return <AdminSummaryContext value={value}>{children}</AdminSummaryContext>;
}

export function useAdminSummary(): AdminSummaryValue {
  const value = use(AdminSummaryContext);
  if (!value) throw new Error('useAdminSummary must be used inside AdminSummaryProvider');
  return value;
}
