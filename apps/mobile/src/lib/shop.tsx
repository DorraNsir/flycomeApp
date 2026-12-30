import type { Boutique, ShopSummary } from '@flycome/shared';
import { createContext, type ReactNode, use, useCallback, useMemo, useState } from 'react';

import { useSession } from './session';
import { usePolled } from './use-polled';

interface ShopValue {
  boutiques: Boutique[];
  /** The shop on the screen. Null for the whole network, only for the super admin (SA-10). */
  selected: Boutique | null;
  select: (id: string | null) => void;
  /** Availability requests and orders to handle, in the selected shop. */
  checks: number;
  orders: number;
  error: string | null;
  refresh: () => Promise<void>;
  /** Shows a summary received in the answer to a change. */
  replace: (summary: ShopSummary) => void;
}

const ShopContext = createContext<ShopValue | null>(null);

const countWork = ({ boutiques }: ShopSummary) =>
  boutiques.reduce((sum, boutique) => sum + boutique.checks + boutique.orders, 0);

/** The shop the staff works on, and what is waiting there. */
export function ShopProvider({ children }: { children: ReactNode }) {
  const { client } = useSession();
  const [selectedId, select] = useState<string | null>(null);
  const load = useCallback(() => client.get<ShopSummary>('/shop/summary'), [client]);
  const { data, error, refresh, replace } = usePolled(load, countWork);

  const value = useMemo(() => {
    const boutiques = data?.boutiques ?? [];
    const selected = boutiques.find(({ id }) => id === selectedId) ?? null;
    const shown = selected ? [selected] : boutiques;
    return {
      boutiques,
      selected,
      select,
      checks: shown.reduce((sum, { checks }) => sum + checks, 0),
      orders: shown.reduce((sum, { orders }) => sum + orders, 0),
      error,
      refresh,
      replace,
    };
  }, [data, selectedId, error, refresh, replace]);
  return <ShopContext value={value}>{children}</ShopContext>;
}

export function useShop(): ShopValue {
  const value = use(ShopContext);
  if (!value) throw new Error('useShop must be used inside ShopProvider');
  return value;
}
