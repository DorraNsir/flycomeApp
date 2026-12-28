import {
  amountDue,
  faultLabel,
  formatMoney,
  REPAIR_STAGES,
  type RepairListItem,
  type RepairPage,
  type RepairStage,
} from '@flycome/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadError } from '@/components/load-error';
import { ScreenHeader } from '@/components/screen-header';
import { StatusBadge } from '@/components/status-badge';
import { formatDateTime } from '@/lib/format';
import { useSession } from '@/lib/session';
import { colors, radius } from '@/lib/theme';
import { useFocusQuery } from '@/lib/use-focus-query';

export default function RepairListScreen() {
  const params = useLocalSearchParams<{ stage?: string }>();
  const stage: RepairStage = Object.hasOwn(REPAIR_STAGES, params.stage ?? '')
    ? (params.stage as RepairStage)
    : 'diagnosis';
  const { client } = useSession();
  const insets = useSafeAreaInsets();

  const load = useCallback(
    () => client.get<RepairPage>(`/repairs?stage=${stage}`),
    [client, stage],
  );
  const { data: firstPage, error, isRefreshing, refresh } = useFocusQuery(load);

  // Next pages, dropped as soon as the first one is loaded again.
  const [more, setMore] = useState<{ after: RepairPage; pages: RepairPage[] } | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const pages = firstPage ? [firstPage, ...(more?.after === firstPage ? more.pages : [])] : [];
  const nextCursor = pages.at(-1)?.nextCursor ?? null;

  async function loadMore() {
    if (!firstPage || nextCursor === null || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const page = await client.get<RepairPage>(`/repairs?stage=${stage}&cursor=${nextCursor}`);
      setMore({ after: firstPage, pages: [...pages.slice(1), page] });
    } catch {
      // Scrolling again retries.
    }
    setIsLoadingMore(false);
  }

  return (
    <View style={styles.page}>
      <ScreenHeader title={REPAIR_STAGES[stage].label} canGoBack />
      <FlatList
        style={styles.list}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        data={pages.flatMap((page) => page.items)}
        keyExtractor={(repair) => repair.id}
        renderItem={({ item }) => <RepairCard repair={item} />}
        refreshing={isRefreshing}
        onRefresh={refresh}
        onEndReached={loadMore}
        ListHeaderComponent={error ? <LoadError message={error} onRetry={refresh} /> : undefined}
        ListEmptyComponent={
          firstPage ? (
            <Text style={styles.empty}>Aucune réparation ici pour le moment.</Text>
          ) : error ? undefined : (
            <ActivityIndicator color={colors.black} />
          )
        }
        ListFooterComponent={isLoadingMore ? <ActivityIndicator color={colors.black} /> : undefined}
      />
    </View>
  );
}

function RepairCard({ repair }: { repair: RepairListItem }) {
  const router = useRouter();
  const { quote, client } = repair;
  const due = amountDue(repair);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/reparations/[id]', params: { id: repair.id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.line}>
        <Text style={styles.device}>
          {repair.brand} {repair.model}
        </Text>
        <Text style={styles.reference}>{repair.reference}</Text>
      </View>
      <Text style={styles.text}>
        {client.firstName} {client.lastName} · {client.phone}
      </Text>
      <Text style={styles.text}>
        {repair.faults.map((fault) => faultLabel(repair.faultType, fault)).join(', ')}
      </Text>
      <View style={styles.line}>
        <StatusBadge status={repair.status} />
        <Text style={styles.price}>
          {!quote.isComplete
            ? 'Devis à compléter'
            : due > 0
              ? `Reste ${formatMoney(due)}`
              : 'Soldé'}
        </Text>
      </View>
      <Text style={styles.date}>{formatDateTime(repair.createdAt)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.black },
  list: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 12 },
  empty: { paddingVertical: 40, fontSize: 15, textAlign: 'center', color: colors.textMuted },
  card: {
    padding: 16,
    gap: 6,
    borderRadius: radius.large,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  pressed: { opacity: 0.7 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  device: { flex: 1, fontSize: 17, fontWeight: '800', color: colors.text },
  reference: { fontSize: 15, fontWeight: '800', color: colors.text },
  text: { fontSize: 14, color: colors.textMuted },
  price: { fontSize: 14, fontWeight: '800', color: colors.text },
  date: { fontSize: 12, color: colors.textMuted },
});
