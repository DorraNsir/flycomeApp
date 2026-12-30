import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/components/load-error';
import { Screen } from '@/components/screen';
import { colors, radius } from '@/lib/theme';
import { useCatalogModels } from '@/lib/use-catalog-models';

/** Screens by brand (REP-26). */
export default function BrandsScreen() {
  const router = useRouter();
  const { data: models, error, refresh } = useCatalogModels();

  const counts = new Map<string, number>();
  for (const { brand, screens } of models ?? []) {
    if (screens > 0) counts.set(brand, (counts.get(brand) ?? 0) + 1);
  }
  return (
    <Screen title="Écrans LCD" subtitle="Choisissez la marque" canGoBack padBottom>
      {error && <LoadError message={error} onRetry={refresh} />}
      {!models && !error && <ActivityIndicator color={colors.black} />}
      <View style={styles.grid}>
        {[...counts].map(([brand, count]) => (
          <Pressable
            key={brand}
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: '/catalogue/marques/[brand]', params: { brand } })
            }
            style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
          >
            <Text style={styles.brand}>{brand}</Text>
            <Text style={styles.note}>{count === 1 ? '1 modèle' : `${count} modèles`}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
    minHeight: 92,
    justifyContent: 'center',
    padding: 16,
    borderRadius: radius.large,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  pressed: { opacity: 0.7 },
  brand: { fontSize: 18, fontWeight: '900', color: colors.text },
  note: { marginTop: 2, fontSize: 14, color: colors.textMuted },
});
