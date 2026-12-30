import Ionicons from '@expo/vector-icons/Ionicons';
import { REPAIR_STAGES, type RepairStage, type RepairSummary } from '@flycome/shared';
import { useRouter } from 'expo-router';
import { type ComponentProps, useCallback } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { FormError } from '@/components/form-error';
import { Screen } from '@/components/screen';
import { useRepairer, useSession } from '@/lib/session';
import { colors, radius } from '@/lib/theme';
import { useFocusQuery } from '@/lib/use-focus-query';

const TILES: { stage: RepairStage; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
  { stage: 'diagnosis', icon: 'search' },
  { stage: 'inProgress', icon: 'construct' },
  { stage: 'ready', icon: 'checkmark-circle' },
  { stage: 'delivered', icon: 'hand-left' },
];

function tileNote(stage: RepairStage, summary: RepairSummary): string | null {
  if (stage === 'inProgress' && summary.waitingPart > 0) {
    return `${summary.waitingPart} en attente de pièce`;
  }
  if (stage === 'delivered' && summary.deliveredUnpaid > 0) {
    return `${summary.deliveredUnpaid} avec un reste dû`;
  }
  return null;
}

export default function RepairsScreen() {
  const router = useRouter();
  const { client } = useSession();
  const account = useRepairer();
  const load = useCallback(() => client.get<RepairSummary>('/repairs/summary'), [client]);
  const { data: summary, error, isRefreshing, refresh } = useFocusQuery(load);

  return (
    <Screen
      title={`Bonjour ${account?.firstName ?? ''}`}
      subtitle={account?.shopName}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
    >
      <FormError message={error} />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/reparations/nouvelle')}
        style={({ pressed }) => [styles.create, pressed && styles.pressed]}
      >
        <Ionicons name="add-circle" size={34} color={colors.black} />
        <View style={styles.createText}>
          <Text style={styles.createTitle}>Nouvelle réparation</Text>
          <Text style={styles.createNote}>Client, appareil, panne et devis</Text>
        </View>
      </Pressable>
      <View style={styles.grid}>
        {TILES.map(({ stage, icon }) => {
          const note = summary && tileNote(stage, summary);
          return (
            <Pressable
              key={stage}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/reparations', params: { stage } })}
              style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
            >
              <Ionicons name={icon} size={24} color={colors.black} />
              <Text style={styles.count}>{summary ? summary[stage] : '–'}</Text>
              <Text style={styles.label}>{REPAIR_STAGES[stage].label}</Text>
              {note && <Text style={styles.note}>{note}</Text>}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  create: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: radius.large,
    backgroundColor: colors.yellow,
  },
  createText: { flex: 1 },
  createTitle: { fontSize: 18, fontWeight: '900', color: colors.black },
  createNote: { marginTop: 2, fontSize: 14, color: '#4D3F00' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
    minHeight: 148,
    padding: 16,
    borderRadius: radius.large,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  pressed: { opacity: 0.7 },
  count: { marginTop: 8, fontSize: 30, fontWeight: '900', color: colors.text },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  note: { marginTop: 4, fontSize: 13, fontWeight: '700', color: '#A34700' },
});
