import Ionicons from '@expo/vector-icons/Ionicons';
import {
  type BoutiqueRegistrations,
  REPAIRER_FILTER_LABELS,
  type RepairerFilter,
} from '@flycome/shared';
import { useRouter } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Blink } from '@/components/blink';
import { FormError } from '@/components/form-error';
import { Screen } from '@/components/screen';
import { useAdminSummary } from '@/lib/admin-summary';
import { colors, radius } from '@/lib/theme';

const TILES: { filter: RepairerFilter; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
  { filter: 'active', icon: 'checkmark-circle' },
  { filter: 'missingPatente', icon: 'document-text' },
  { filter: 'refused', icon: 'close-circle' },
];

export default function AdminClientsScreen() {
  const router = useRouter();
  const { summary, unseen, error, refresh } = useAdminSummary();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const arrivals = summary?.boutiques.filter((boutique) => boutique.unseen > 0) ?? [];
  const firstArrival = arrivals[0];

  async function pullToRefresh() {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  }

  const openBoutique = ({ id, name }: BoutiqueRegistrations) =>
    router.push({
      pathname: '/admin/comptes',
      params: { filter: 'pending', boutiqueId: id, boutiqueName: name },
    });

  return (
    <Screen
      title="Clients"
      subtitle="Comptes des réparateurs"
      logoLabel="ADMIN"
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={pullToRefresh} />}
    >
      <FormError message={error} />
      {firstArrival && (
        <Pressable
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
          onPress={() => openBoutique(firstArrival)}
          style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
        >
          <Ionicons name="notifications" size={26} color={colors.black} />
          <View style={styles.bannerText}>
            <Text style={styles.bannerTitle}>
              {unseen === 1 ? '1 nouvelle inscription' : `${unseen} nouvelles inscriptions`}
            </Text>
            <Text style={styles.bannerNote}>
              {arrivals.map((boutique) => `${boutique.name} (${boutique.unseen})`).join(', ')}
            </Text>
          </View>
        </Pressable>
      )}

      <Text style={styles.section}>À valider par boutique</Text>
      {!summary && !error && <ActivityIndicator color={colors.black} />}
      <View style={styles.grid}>
        {summary?.boutiques.map((boutique) => (
          <Pressable
            key={boutique.id}
            accessibilityRole="button"
            onPress={() => openBoutique(boutique)}
            style={({ pressed }) => [
              styles.tile,
              boutique.unseen > 0 && styles.newTile,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.tileTop}>
              <Ionicons name="storefront" size={22} color={colors.black} />
              {boutique.unseen > 0 && (
                <Blink active>
                  <Text style={styles.new}>NOUVEAU</Text>
                </Blink>
              )}
            </View>
            <Text style={styles.count}>{boutique.pending}</Text>
            <Text style={styles.label}>{boutique.name}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.section}>Tous les comptes</Text>
      <View style={styles.grid}>
        {TILES.map(({ filter, icon }) => (
          <Pressable
            key={filter}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/admin/comptes', params: { filter } })}
            style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
          >
            <Ionicons name={icon} size={22} color={colors.black} />
            <Text style={styles.count}>{summary ? summary[filter] : '–'}</Text>
            <Text style={styles.label}>{REPAIRER_FILTER_LABELS[filter]}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.large,
    backgroundColor: colors.yellow,
  },
  bannerText: { flex: 1 },
  bannerTitle: { fontSize: 17, fontWeight: '900', color: colors.black },
  bannerNote: { marginTop: 2, fontSize: 14, color: '#4D3F00' },
  section: { fontSize: 17, fontWeight: '800', color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
    padding: 16,
    borderRadius: radius.large,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  newTile: { borderColor: colors.yellow, backgroundColor: '#FFFBE6' },
  pressed: { opacity: 0.7 },
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  new: {
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    fontSize: 11,
    fontWeight: '900',
    color: colors.white,
    backgroundColor: colors.error,
  },
  count: { marginTop: 8, fontSize: 28, fontWeight: '900', color: colors.text },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
});
