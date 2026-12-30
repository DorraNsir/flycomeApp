import {
  type CatalogModel,
  type CatalogModelDetail,
  compareModels,
  type DeviceModel,
  type PartCategory,
} from '@flycome/shared';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { LoadError } from '@/components/load-error';
import { ModelSearch } from '@/components/model-search';
import { Screen } from '@/components/screen';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { useCatalogModels } from '@/lib/use-catalog-models';
import { useFocusQuery } from '@/lib/use-focus-query';

/** Which models share the same screen or battery (REP-28). */
export default function CompatibilityScreen() {
  const { data: models, error, refresh } = useCatalogModels();
  const [selected, setSelected] = useState<CatalogModel | null>(null);
  return (
    <Screen title="Compatibilités" subtitle="Écran et batterie" canGoBack padBottom>
      {error && <LoadError message={error} onRetry={refresh} />}
      {/* The key empties the search once a model is chosen. */}
      <ModelSearch
        key={`search-${selected?.id}`}
        label="Modèle à vérifier"
        models={models}
        onSelect={setSelected}
      />
      {selected && <Compatibility key={selected.id} model={selected} />}
    </Screen>
  );
}

function Compatibility({ model }: { model: CatalogModel }) {
  const router = useRouter();
  const { client } = useSession();
  const { id } = model;
  const load = useCallback(
    () => client.get<CatalogModelDetail>(`/catalog/models/${id}`),
    [client, id],
  );
  const { data: detail, error, refresh } = useFocusQuery(load);

  if (error) return <LoadError message={error} onRetry={refresh} />;
  if (!detail) return <ActivityIndicator color={colors.black} />;
  return (
    <>
      <Text style={styles.model}>
        {model.brand} {model.name}
      </Text>
      <Shared title="Même écran" category="SCREEN" detail={detail} />
      <Shared title="Même batterie" category="BATTERY" detail={detail} />
      <Button
        title="Voir les offres"
        onPress={() => router.push({ pathname: '/catalogue/modeles/[id]', params: { id } })}
      />
    </>
  );
}

interface SharedProps {
  title: string;
  category: PartCategory;
  detail: CatalogModelDetail;
}

function Shared({ title, category, detail }: SharedProps) {
  const offers = detail.offers.filter((offer) => offer.category === category);
  const models = new Map<string, DeviceModel>(
    offers.flatMap((offer) => offer.compatible).map((model) => [model.id, model]),
  );
  return (
    <Card title={title}>
      <Text style={styles.text}>
        {offers.length === 0
          ? 'Pas encore dans le catalogue Flycom.'
          : models.size === 0
            ? 'Aucun autre modèle dans le catalogue Flycom.'
            : [...models.values()]
                .sort(compareModels)
                .map(({ brand, name }) => `${brand} ${name}`)
                .join('\n')}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  model: { fontSize: 20, fontWeight: '900', color: colors.text },
  text: { fontSize: 15, lineHeight: 24, color: colors.text },
});
