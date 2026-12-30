import type { OrderDetail } from '@flycome/shared';
import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, RefreshControl } from 'react-native';

import { LoadError } from '@/components/load-error';
import { OrderContent } from '@/components/order-content';
import { Screen } from '@/components/screen';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { useFocusQuery } from '@/lib/use-focus-query';

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { client } = useSession();
  const load = useCallback(() => client.get<OrderDetail>(`/orders/${id}`), [client, id]);
  const { data: order, error, isRefreshing, refresh } = useFocusQuery(load);
  return (
    <Screen
      title={order ? `Commande ${order.reference}` : 'Commande'}
      canGoBack
      padBottom
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
    >
      {error && <LoadError message={error} onRetry={refresh} />}
      {order ? (
        <OrderContent order={order} />
      ) : (
        !error && <ActivityIndicator color={colors.black} />
      )}
    </Screen>
  );
}
