import type { AvailabilityCheck, ShopSummary } from '@flycome/shared';
import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { BoutiqueChips } from '@/components/boutique-chips';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DataRow } from '@/components/data-row';
import { FormError } from '@/components/form-error';
import { LoadError } from '@/components/load-error';
import { Screen } from '@/components/screen';
import { formatDateTime } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useShop } from '@/lib/shop';
import { colors } from '@/lib/theme';
import { errorMessage, useFocusQuery } from '@/lib/use-focus-query';

/** Parts to look for in the shop, then to confirm or refuse (BOU-03). */
export default function ChecksScreen() {
  const { client } = useSession();
  const { selected, boutiques, checks: waiting, refresh: refreshSummary, replace } = useShop();
  const query = selected ? `?boutiqueId=${encodeURIComponent(selected.id)}` : '';
  const load = useCallback(
    // The counter is part of the key: a new request loads the list again.
    async () => ({
      query,
      waiting,
      checks: await client.get<AvailabilityCheck[]>(`/shop/checks${query}`),
    }),
    [client, query, waiting],
  );
  const { data, error: loadError, isRefreshing, refresh } = useFocusQuery(load);
  const checks = data?.query === query ? data.checks : null;
  const [answering, setAnswering] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function answer({ id, quantity }: AvailabilityCheck, available: boolean) {
    if (answering) return;
    setAnswering(id);
    setError(null);
    try {
      replace(await client.post<ShopSummary>(`/shop/checks/${id}/answer`, { available, quantity }));
    } catch (failure) {
      setError(errorMessage(failure));
      void refreshSummary();
    }
    await refresh();
    setAnswering(null);
  }

  const single = selected ?? (boutiques.length === 1 ? boutiques[0] : null);
  return (
    <Screen
      title="Demandes"
      subtitle={single ? `Boutique de ${single.name}` : 'Toutes les boutiques'}
      logoLabel="ADMIN"
      refreshControl={
        <RefreshControl refreshing={isRefreshing && !answering} onRefresh={refresh} />
      }
    >
      <BoutiqueChips />
      <FormError message={error} />
      {loadError && <LoadError message={loadError} onRetry={refresh} />}
      {!checks && !loadError && <ActivityIndicator color={colors.black} />}
      {checks?.length === 0 && <Text style={styles.empty}>Aucune pièce à vérifier.</Text>}
      {checks?.map((check) => (
        <Card key={check.id}>
          <Text style={styles.label}>
            {check.quantity} × {check.product.label}
          </Text>
          {check.product.models !== '' && <Text style={styles.text}>{check.product.models}</Text>}
          <DataRow label="Référence" value={check.product.reference} />
          <DataRow
            label={`Stock connu à ${check.customer.boutique.name}`}
            value={
              check.reserved > 0
                ? `${check.stock}, dont ${check.reserved} réservé(s)`
                : String(check.stock)
            }
          />
          <DataRow label="Réparateur" value={check.customer.shopName} />
          <DataRow label="Demandé le" value={formatDateTime(check.requestedAt)} />
          <View style={styles.actions}>
            <View style={styles.action}>
              <Button
                title="Non disponible"
                variant="light"
                loading={answering === check.id}
                onPress={() => answer(check, false)}
              />
            </View>
            <View style={styles.action}>
              <Button
                title="Disponible"
                loading={answering === check.id}
                onPress={() => answer(check, true)}
              />
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { paddingVertical: 40, fontSize: 15, textAlign: 'center', color: colors.textMuted },
  label: { fontSize: 16, fontWeight: '800', color: colors.text },
  text: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1 },
});
