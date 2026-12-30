import { formatMoney } from '@flycome/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListRow } from '@/components/list-row';
import { LoadError } from '@/components/load-error';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/lib/theme';
import { useCatalogModels } from '@/lib/use-catalog-models';

/** The models of a brand, with the number of screens and the lowest price (REP-26). */
export default function BrandModelsScreen() {
  const { brand } = useLocalSearchParams<{ brand: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: models, error, isRefreshing, refresh } = useCatalogModels();
  return (
    <View style={styles.page}>
      <ScreenHeader title={brand} subtitle="Écrans LCD" canGoBack />
      <FlatList
        style={styles.list}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        data={models?.filter((model) => model.brand === brand && model.screens > 0)}
        keyExtractor={(model) => model.id}
        renderItem={({ item: { id, name, screens, screensFrom } }) => (
          <ListRow
            title={name}
            note={`${screens === 1 ? '1 offre' : `${screens} offres`} · à partir de ${formatMoney(screensFrom ?? 0)}`}
            onPress={() => router.push({ pathname: '/catalogue/modeles/[id]', params: { id } })}
          />
        )}
        refreshing={isRefreshing}
        onRefresh={refresh}
        ListHeaderComponent={error ? <LoadError message={error} onRetry={refresh} /> : undefined}
        ListEmptyComponent={
          !models && !error ? <ActivityIndicator color={colors.black} /> : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.black },
  list: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 10 },
});
