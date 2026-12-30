import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { LoadError } from './load-error';
import { colors } from '@/lib/theme';
import type { usePages } from '@/lib/use-pages';

interface PagedListProps<Item> {
  pages: ReturnType<typeof usePages<Item>>;
  renderItem: (item: Item) => ReactElement;
  empty: string;
  header?: ReactElement;
  /** On screens without a tab bar, the height of the system buttons. */
  paddingBottom?: number;
}

export function PagedList<Item extends { id: string }>(props: PagedListProps<Item>) {
  const { pages, renderItem, empty, header, paddingBottom = 0 } = props;
  const { items, error, isRefreshing, refresh, loadMore, isLoadingMore } = pages;
  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={[styles.content, { paddingBottom: paddingBottom + 24 }]}
      data={items ?? undefined}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => renderItem(item)}
      refreshing={isRefreshing}
      onRefresh={refresh}
      onEndReached={loadMore}
      ListHeaderComponent={
        <View style={styles.header}>
          {header}
          {error && <LoadError message={error} onRetry={refresh} />}
        </View>
      }
      ListEmptyComponent={
        items ? (
          <Text style={styles.empty}>{empty}</Text>
        ) : error ? undefined : (
          <ActivityIndicator color={colors.black} />
        )
      }
      ListFooterComponent={isLoadingMore ? <ActivityIndicator color={colors.black} /> : undefined}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 12 },
  header: { gap: 12 },
  empty: { paddingVertical: 40, fontSize: 15, textAlign: 'center', color: colors.textMuted },
});
