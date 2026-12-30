import type { ShopOrderDetail } from '@flycome/shared';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DataRow } from '@/components/data-row';
import { FormError } from '@/components/form-error';
import { LoadError } from '@/components/load-error';
import { OrderContent } from '@/components/order-content';
import { Screen } from '@/components/screen';
import { useSession } from '@/lib/session';
import { useShop } from '@/lib/shop';
import { colors } from '@/lib/theme';
import { errorMessage, useFocusQuery } from '@/lib/use-focus-query';

export default function ShopOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { client } = useSession();
  const { refresh: refreshSummary } = useShop();
  const load = useCallback(() => client.get<ShopOrderDetail>(`/shop/orders/${id}`), [client, id]);
  const { data: order, error: loadError, refresh, replace } = useFocusQuery(load);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function validate() {
    setError(null);
    setLoading(true);
    try {
      replace(await client.post<ShopOrderDetail>(`/shop/orders/${id}/validate`));
    } catch (failure) {
      setError(errorMessage(failure));
      void refresh();
    }
    void refreshSummary();
    setLoading(false);
  }

  return (
    <Screen title={order ? `Commande ${order.reference}` : 'Commande'} canGoBack padBottom>
      {loadError && <LoadError message={loadError} onRetry={refresh} />}
      {!order && !loadError && <ActivityIndicator color={colors.black} />}
      {order && (
        <>
          <Card title={order.customer.shopName}>
            <DataRow label="Réparateur" value={order.customer.name} />
            <DataRow label="WhatsApp" value={`+216 ${order.customer.whatsapp}`} />
            <DataRow label="Boutique Flycom" value={order.customer.boutique.name} />
          </Card>
          <OrderContent order={order} />
          <FormError message={error} />
          {order.status === 'PENDING' && (
            <Button title="Valider la commande" onPress={validate} loading={loading} />
          )}
        </>
      )}
    </Screen>
  );
}
