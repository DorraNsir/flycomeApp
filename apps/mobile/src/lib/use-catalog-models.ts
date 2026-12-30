import type { CatalogModel } from '@flycome/shared';
import { useCallback } from 'react';

import { useSession } from './session';
import { useFocusQuery } from './use-focus-query';

/** Every model of the catalogue. */
export function useCatalogModels() {
  const { client } = useSession();
  const load = useCallback(() => client.get<CatalogModel[]>('/catalog/models'), [client]);
  return useFocusQuery(load);
}
