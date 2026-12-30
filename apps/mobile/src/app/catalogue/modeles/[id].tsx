import { type CatalogModelDetail, PART_CATEGORIES, PART_LABELS } from '@flycome/shared';
import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Card } from '@/components/card';
import { LoadError } from '@/components/load-error';
import { PartOfferRow } from '@/components/part-offer';
import { Screen } from '@/components/screen';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { useFocusQuery } from '@/lib/use-focus-query';

/** Every part for a model, screens first (REP-27). */
export default function ModelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { client } = useSession();
  const load = useCallback(
    () => client.get<CatalogModelDetail>(`/catalog/models/${id}`),
    [client, id],
  );
  const { data: model, error, refresh } = useFocusQuery(load);
  return (
    <Screen title={model?.name ?? 'Modèle'} subtitle={model?.brand} canGoBack padBottom>
      {error && <LoadError message={error} onRetry={refresh} />}
      {!model && !error && <ActivityIndicator color={colors.black} />}
      {model && (
        <Text style={styles.note}>
          Le stock est indicatif : votre boutique confirme la disponibilité avant chaque commande.
        </Text>
      )}
      {PART_CATEGORIES.map((category) => {
        const offers = model?.offers.filter((offer) => offer.category === category) ?? [];
        if (offers.length === 0) return null;
        return (
          <Card key={category} title={PART_LABELS[category]}>
            {offers.map((offer) => (
              <PartOfferRow key={offer.id} offer={offer} />
            ))}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
});
