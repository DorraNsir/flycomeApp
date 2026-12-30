import {
  type Accessory,
  ACCESSORY_SORT_LABELS,
  ACCESSORY_SORTS,
  type AccessoryFilters,
  type AccessoryPage,
  type AccessorySort,
  type AddToCartRequest,
  type Cart,
  formatMoney,
  MAX_QUANTITY,
} from '@flycome/shared';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chips } from '@/components/chips';
import { LoadError } from '@/components/load-error';
import { ScreenHeader } from '@/components/screen-header';
import { Stepper } from '@/components/stepper';
import { StockLabel } from '@/components/stock-label';
import { useSession } from '@/lib/session';
import { colors, radius } from '@/lib/theme';
import { errorMessage, useFocusQuery } from '@/lib/use-focus-query';

type FilterName = 'family' | 'brand' | 'connector';
type Selection = Partial<Record<FilterName, string>>;

const FILTERS: { name: FilterName; label: string; values: keyof AccessoryFilters }[] = [
  { name: 'family', label: 'Famille', values: 'families' },
  { name: 'brand', label: 'Marque', values: 'brands' },
  { name: 'connector', label: 'Connectique', values: 'connectors' },
];
const SORT_OPTIONS = ACCESSORY_SORTS.map((value) => ({
  value,
  label: ACCESSORY_SORT_LABELS[value],
}));

/** Accessories with their filters (REP-29). */
export default function AccessoriesScreen() {
  const { client } = useSession();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Chosen quantities, kept while the filters change.
  const [chosenItems, setChosenItems] = useState<
    Record<string, { price: number; quantity: number }>
  >({});
  const [isAdding, setIsAdding] = useState(false);
  const [selection, setSelection] = useState<Selection>({});
  const [sort, setSort] = useState<AccessorySort>('name');
  const [isFiltering, setIsFiltering] = useState(false);

  const loadFilters = useCallback(
    () => client.get<AccessoryFilters>('/catalog/accessories/filters'),
    [client],
  );
  const { data: filters } = useFocusQuery(loadFilters);

  const chosen = Object.entries(selection).filter(([, value]) => value !== undefined);
  const path =
    `/catalog/accessories?sort=${sort}` +
    chosen.map(([name, value]) => `&${name}=${encodeURIComponent(value)}`).join('');
  const load = useCallback(
    async () => ({ path, page: await client.get<AccessoryPage>(path) }),
    [client, path],
  );
  const { data, error, isRefreshing, refresh } = useFocusQuery(load);
  // The list of the previous filters is not shown under the new ones.
  const firstPage = data?.path === path ? data.page : null;

  // Next pages, dropped as soon as the first one is loaded again.
  const [more, setMore] = useState<{ after: AccessoryPage; pages: AccessoryPage[] } | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const pages = firstPage ? [firstPage, ...(more?.after === firstPage ? more.pages : [])] : [];
  const nextPage = pages.at(-1)?.nextPage ?? null;

  async function loadMore() {
    if (!firstPage || nextPage === null || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const page = await client.get<AccessoryPage>(`${path}&page=${nextPage}`);
      setMore({ after: firstPage, pages: [...pages.slice(1), page] });
    } catch {
      // Scrolling again retries.
    }
    setIsLoadingMore(false);
  }

  const items = Object.entries(chosenItems).filter(([, { quantity }]) => quantity > 0);
  const pieces = items.reduce((sum, [, { quantity }]) => sum + quantity, 0);
  const total = items.reduce((sum, [, { price, quantity }]) => sum + price * quantity, 0);

  async function addToCart() {
    setIsAdding(true);
    const request: AddToCartRequest = {
      items: items.map(([productId, { quantity }]) => ({ productId, quantity, repairId: null })),
    };
    try {
      await client.post<Cart>('/cart/items', request);
      setChosenItems({});
      router.push('/panier');
    } catch (failure) {
      Alert.alert('Panier', errorMessage(failure));
    }
    setIsAdding(false);
  }

  const toggle = (name: FilterName, value: string) =>
    setSelection((current) => ({
      ...current,
      [name]: current[name] === value ? undefined : value,
    }));

  const header = (
    <View style={styles.header}>
      <Button
        title={
          isFiltering
            ? 'Masquer les filtres'
            : chosen.length > 0
              ? `Filtres et tri (${chosen.length})`
              : 'Filtres et tri'
        }
        variant="light"
        onPress={() => setIsFiltering(!isFiltering)}
      />
      {isFiltering && (
        <Card>
          <Text style={styles.label}>Trier par</Text>
          <Chips options={SORT_OPTIONS} selected={[sort]} onPress={setSort} />
          {FILTERS.map(({ name, label, values }) => (
            <View key={name} style={styles.filter}>
              <Text style={styles.label}>{label}</Text>
              <Chips
                multiple
                options={(filters?.[values] ?? []).map((value) => ({ value, label: value }))}
                selected={[selection[name] ?? '']}
                onPress={(value) => toggle(name, value)}
              />
            </View>
          ))}
        </Card>
      )}
      {error && <LoadError message={error} onRetry={refresh} />}
    </View>
  );

  return (
    <View style={styles.page}>
      <ScreenHeader title="Accessoires" canGoBack />
      <FlatList
        style={styles.list}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        data={pages.flatMap((page) => page.items)}
        keyExtractor={(accessory) => accessory.id}
        renderItem={({ item }) => (
          <AccessoryCard
            accessory={item}
            quantity={chosenItems[item.id]?.quantity ?? 0}
            onQuantity={(quantity) =>
              setChosenItems((current) => ({
                ...current,
                [item.id]: { price: item.price, quantity },
              }))
            }
          />
        )}
        extraData={chosenItems}
        refreshing={isRefreshing}
        onRefresh={refresh}
        onEndReached={loadMore}
        ListHeaderComponent={header}
        ListEmptyComponent={
          firstPage ? (
            <Text style={styles.empty}>Aucun accessoire avec ces filtres.</Text>
          ) : error ? undefined : (
            <ActivityIndicator color={colors.black} />
          )
        }
        ListFooterComponent={isLoadingMore ? <ActivityIndicator color={colors.black} /> : undefined}
      />
      {pieces > 0 && (
        <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
          <Button
            title={`Ajouter ${pieces} article${pieces > 1 ? 's' : ''} · ${formatMoney(total)}`}
            onPress={addToCart}
            loading={isAdding}
          />
        </View>
      )}
    </View>
  );
}

interface AccessoryCardProps {
  accessory: Accessory;
  quantity: number;
  onQuantity: (quantity: number) => void;
}

function AccessoryCard({ accessory, quantity, onQuantity }: AccessoryCardProps) {
  const { name, price, family, color, reference, inStock } = accessory;
  return (
    <View style={styles.card}>
      <View style={styles.line}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.price}>{formatMoney(price)}</Text>
      </View>
      <Text style={styles.text}>{[family, color, reference].filter(Boolean).join(' · ')}</Text>
      <View style={styles.bottom}>
        <StockLabel inStock={inStock} />
        <Stepper label={name} value={quantity} min={0} max={MAX_QUANTITY} onChange={onQuantity} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.black },
  list: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 10 },
  header: { gap: 12 },
  filter: { gap: 8 },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  empty: { paddingVertical: 40, fontSize: 15, textAlign: 'center', color: colors.textMuted },
  card: {
    padding: 16,
    gap: 4,
    borderRadius: radius.large,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  bar: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: colors.white },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  name: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.text },
  price: { fontSize: 16, fontWeight: '900', color: colors.text },
  text: { fontSize: 13, color: colors.textMuted },
});
