import type { OrderSummary } from '@flycome/shared';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OrderCard } from '@/components/order-card';
import { PagedList } from '@/components/paged-list';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/lib/theme';
import { usePages } from '@/lib/use-pages';

export default function OrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const pages = usePages<OrderSummary>('/orders?');
  return (
    <View style={styles.page}>
      <ScreenHeader title="Mes commandes" canGoBack />
      <PagedList
        pages={pages}
        empty="Aucune commande pour le moment."
        paddingBottom={insets.bottom}
        renderItem={(order) => (
          <OrderCard
            order={order}
            onPress={() => router.push({ pathname: '/commandes/[id]', params: { id: order.id } })}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: colors.black } });
