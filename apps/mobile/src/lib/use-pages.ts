import type { OrderPage } from '@flycome/shared';
import { useCallback, useState } from 'react';

import { useSession } from './session';
import { useFocusQuery } from './use-focus-query';

/** A list loaded page by page while scrolling. `path` must already have a query string. */
export function usePages<Item>(path: string) {
  type Page = OrderPage<Item>;
  const { client } = useSession();
  const load = useCallback(
    async () => ({ path, page: await client.get<Page>(path) }),
    [client, path],
  );
  const { data, error, isRefreshing, refresh } = useFocusQuery(load);
  // The list of the previous path is not shown under the new one.
  const first = data?.path === path ? data.page : null;

  // Next pages, dropped as soon as the first one is loaded again.
  const [more, setMore] = useState<{ after: Page; pages: Page[] } | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const pages = first ? [first, ...(more?.after === first ? more.pages : [])] : [];
  const cursor = pages.at(-1)?.nextCursor ?? null;

  async function loadMore() {
    if (!first || cursor === null || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const page = await client.get<Page>(`${path}&cursor=${cursor}`);
      setMore({ after: first, pages: [...pages.slice(1), page] });
    } catch {
      // Scrolling again retries.
    }
    setIsLoadingMore(false);
  }

  return {
    /** Null until the first page is loaded. */
    items: first ? pages.flatMap((page) => page.items) : null,
    error,
    isRefreshing,
    refresh,
    loadMore,
    isLoadingMore,
  };
}
