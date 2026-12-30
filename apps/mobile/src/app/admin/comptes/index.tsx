import {
  type AdminSummary,
  formatMoney,
  isPro,
  type ManagedRepairer,
  type ManagedRepairerPage,
  REPAIRER_FILTER_LABELS,
  type RepairerFilter,
} from '@flycome/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { LoadError } from '@/components/load-error';
import { ScreenHeader } from '@/components/screen-header';
import { useAdminSummary } from '@/lib/admin-summary';
import { formatDateTime } from '@/lib/format';
import { useSession } from '@/lib/session';
import { colors, radius } from '@/lib/theme';
import { useFocusQuery } from '@/lib/use-focus-query';

export default function AdminRepairersScreen() {
  const params = useLocalSearchParams<{
    filter?: string;
    boutiqueId?: string;
    boutiqueName?: string;
  }>();
  const { boutiqueId, boutiqueName } = params;
  const filter: RepairerFilter = Object.hasOwn(REPAIRER_FILTER_LABELS, params.filter ?? '')
    ? (params.filter as RepairerFilter)
    : 'pending';
  const { client } = useSession();
  const { summary, replace: replaceSummary } = useAdminSummary();
  const insets = useSafeAreaInsets();

  const path =
    `/admin/repairers?filter=${filter}` +
    (boutiqueId ? `&boutiqueId=${encodeURIComponent(boutiqueId)}` : '');

  const load = useCallback(async () => {
    // Before the list: a sign-up that arrives in between keeps its alert.
    if (filter === 'pending' && boutiqueId) {
      const seen = `/admin/boutiques/${encodeURIComponent(boutiqueId)}/seen`;
      replaceSummary(await client.post<AdminSummary>(seen));
    }
    return client.get<ManagedRepairerPage>(path);
  }, [client, path, filter, boutiqueId, replaceSummary]);
  const { data: firstPage, error, isRefreshing, refresh } = useFocusQuery(load);
  const arrivals =
    filter === 'pending'
      ? (summary?.boutiques.find((boutique) => boutique.id === boutiqueId)?.unseen ?? 0)
      : 0;

  // Next pages, dropped as soon as the first one is loaded again.
  const [more, setMore] = useState<{
    after: ManagedRepairerPage;
    pages: ManagedRepairerPage[];
  } | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const pages = firstPage ? [firstPage, ...(more?.after === firstPage ? more.pages : [])] : [];
  const nextCursor = pages.at(-1)?.nextCursor ?? null;

  async function loadMore() {
    if (!firstPage || nextCursor === null || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const page = await client.get<ManagedRepairerPage>(`${path}&cursor=${nextCursor}`);
      setMore({ after: firstPage, pages: [...pages.slice(1), page] });
    } catch {
      // Scrolling again retries.
    }
    setIsLoadingMore(false);
  }

  return (
    <View style={styles.page}>
      <ScreenHeader title={REPAIRER_FILTER_LABELS[filter]} subtitle={boutiqueName} canGoBack />
      <FlatList
        style={styles.list}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        data={pages.flatMap((page) => page.items)}
        keyExtractor={(repairer) => repairer.id}
        renderItem={({ item }) => <RepairerCard repairer={item} />}
        refreshing={isRefreshing}
        onRefresh={refresh}
        onEndReached={loadMore}
        ListHeaderComponent={
          error ? (
            <LoadError message={error} onRetry={refresh} />
          ) : firstPage && arrivals > 0 ? (
            <Button title="Nouvelle inscription : afficher" onPress={refresh} />
          ) : undefined
        }
        ListEmptyComponent={
          firstPage ? (
            <Text style={styles.empty}>Aucun compte ici pour le moment.</Text>
          ) : error ? undefined : (
            <ActivityIndicator color={colors.black} />
          )
        }
        ListFooterComponent={isLoadingMore ? <ActivityIndicator color={colors.black} /> : undefined}
      />
    </View>
  );
}

function RepairerCard({ repairer }: { repairer: ManagedRepairer }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/admin/comptes/[id]', params: { id: repairer.id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Text style={styles.name}>
        {repairer.firstName} {repairer.lastName}
      </Text>
      <Text style={styles.text}>{repairer.shopName}</Text>
      <Text style={styles.text}>
        {repairer.boutique.name} · {repairer.whatsapp}
      </Text>
      {(repairer.debt > 0 || repairer.creditLimit > 0) && (
        <Text style={styles.text}>
          Dette {formatMoney(repairer.debt)} · Plafond {formatMoney(repairer.creditLimit)}
        </Text>
      )}
      {isPro(repairer) && <Text style={styles.pro}>Version Pro</Text>}
      {!repairer.hasPatente && <Text style={styles.missing}>Patente manquante</Text>}
      <Text style={styles.date}>Inscription le {formatDateTime(repairer.createdAt)}</Text>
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
  name: { fontSize: 17, fontWeight: '800', color: colors.text },
  text: { fontSize: 14, color: colors.textMuted },
  pro: { fontSize: 13, fontWeight: '800', color: '#6B5200' },
  missing: { fontSize: 13, fontWeight: '800', color: '#A34700' },
  date: { fontSize: 12, color: colors.textMuted },
});
