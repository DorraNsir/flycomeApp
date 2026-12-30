import {
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  type OrderStatus,
  type ShopOrderSummary,
} from '@flycome/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BoutiqueChips } from '@/components/boutique-chips';
import { Chips } from '@/components/chips';
import { OrderCard } from '@/components/order-card';
import { PagedList } from '@/components/paged-list';
import { ScreenHeader } from '@/components/screen-header';
import { useShop } from '@/lib/shop';
import { colors } from '@/lib/theme';
import { usePages } from '@/lib/use-pages';

const STATUS_OPTIONS = ORDER_STATUSES.map((value) => ({
  value,
  label: ORDER_STATUS_LABELS[value],
}));

/** Orders of the shop (BOU-04). */
export default function ShopOrdersScreen() {
  const router = useRouter();
  const { selected, boutiques } = useShop();
  const [status, setStatus] = useState<OrderStatus>('PENDING');
  const pages = usePages<ShopOrderSummary>(
    `/shop/orders?status=${status}` +
      (selected ? `&boutiqueId=${encodeURIComponent(selected.id)}` : ''),
  );
  const single = selected ?? (boutiques.length === 1 ? boutiques[0] : null);
  return (
    <View style={styles.page}>
      <ScreenHeader
        title="Commandes"
        subtitle={single ? `Boutique de ${single.name}` : 'Toutes les boutiques'}
        logoLabel="ADMIN"
      />
      <PagedList
        pages={pages}
        empty="Aucune commande ici."
        header={
          <>
            <BoutiqueChips />
            <Chips options={STATUS_OPTIONS} selected={[status]} onPress={setStatus} />
          </>
        }
        renderItem={(order) => (
          <OrderCard
            order={order}
            customer={`${order.customer.shopName} · ${order.customer.boutique.name}`}
            onPress={() =>
              router.push({ pathname: '/admin/commandes/[id]', params: { id: order.id } })
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: colors.black } });
