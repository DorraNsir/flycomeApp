import {
  availableCredit,
  type Cart,
  type CreateOrderRequest,
  DELIVERY_MODE_LABELS,
  DELIVERY_MODES,
  type DeliveryMode,
  formatMoney,
  type OrderDetail,
  type OrderPaymentMode,
  PAYMENT_MODE_LABELS,
  PAYMENT_MODES,
  type RepairerCredit,
  splitIntoTickets,
} from '@flycome/shared';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chips } from '@/components/chips';
import { DataRow } from '@/components/data-row';
import { FormError } from '@/components/form-error';
import { LoadError } from '@/components/load-error';
import { Screen } from '@/components/screen';
import { useRepairer, useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { errorMessage, useFocusQuery } from '@/lib/use-focus-query';

const PAYMENT_OPTIONS = PAYMENT_MODES.map((value) => ({
  value,
  label: PAYMENT_MODE_LABELS[value],
}));
const DELIVERY_OPTIONS = DELIVERY_MODES.map((value) => ({
  value,
  label: DELIVERY_MODE_LABELS[value],
}));

/** Payment, delivery and confirmation of the parts that are available (REP-33, REP-34, REP-37). */
export default function CheckoutScreen() {
  const router = useRouter();
  const { client } = useSession();
  const address = useRepairer()?.address ?? '';
  const load = useCallback(async () => {
    const [cart, credit] = await Promise.all([
      client.get<Cart>('/cart'),
      client.get<RepairerCredit>('/credit'),
    ]);
    return { items: cart.items.filter((item) => item.status === 'AVAILABLE'), credit };
  }, [client]);
  const { data, error: loadError, refresh } = useFocusQuery(load);

  const [paymentMode, setPaymentMode] = useState<OrderPaymentMode>('CASH');
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('COURIER');
  const [wantsTickets, setWantsTickets] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!data) {
    return (
      <Screen title="Commander" canGoBack padBottom>
        {loadError ? (
          <LoadError message={loadError} onRetry={refresh} />
        ) : (
          <ActivityIndicator color={colors.black} />
        )}
      </Screen>
    );
  }

  const { items, credit } = data;
  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const available = availableCredit(credit);
  const isOverCredit = paymentMode === 'CREDIT' && total > available;
  const tickets = splitIntoTickets(
    items.map(({ id, product, quantity }) => ({ id, price: product.price, quantity })),
  );

  async function submit() {
    setError(null);
    setLoading(true);
    const request: CreateOrderRequest = {
      itemIds: items.map((item) => item.id),
      expectedTotal: total,
      paymentMode,
      deliveryMode,
      splitTickets: wantsTickets && tickets !== null,
    };
    try {
      const { id } = await client.post<OrderDetail>('/orders', request);
      // Back to the Flycom tab, then the order: the cart no longer has these lines.
      router.dismissAll();
      router.replace({ pathname: '/commandes/[id]', params: { id } });
    } catch (failure) {
      setError(errorMessage(failure));
      setLoading(false);
      void refresh();
    }
  }

  return (
    <Screen title="Commander" canGoBack padBottom>
      <Card title="Articles disponibles">
        {items.length === 0 && (
          <Text style={styles.text}>Plus aucune pièce disponible. Revenez au panier.</Text>
        )}
        {items.map(({ id, product, quantity }) => (
          <DataRow
            key={id}
            label={`${quantity} × ${product.label}`}
            value={formatMoney(product.price * quantity)}
          />
        ))}
        <DataRow label="Total" value={formatMoney(total)} strong />
      </Card>
      <Card title="Paiement">
        <Chips options={PAYMENT_OPTIONS} selected={[paymentMode]} onPress={setPaymentMode} />
        {paymentMode === 'CREDIT' && (
          <DataRow label="Crédit disponible" value={formatMoney(available)} />
        )}
        {isOverCredit && <FormError message="Cette commande dépasse votre crédit disponible." />}
      </Card>
      <Card title="Livraison">
        <Chips options={DELIVERY_OPTIONS} selected={[deliveryMode]} onPress={setDeliveryMode} />
        <DataRow label="Adresse" value={address} />
      </Card>
      {tickets && (
        <Card title="Tickets">
          <Chips
            options={[
              { value: 'one', label: 'Un seul ticket' },
              { value: 'many', label: `${tickets.length} tickets` },
            ]}
            selected={[wantsTickets ? 'many' : 'one']}
            onPress={(value) => setWantsTickets(value === 'many')}
          />
          <Text style={styles.text}>
            La commande dépasse 1 000 DT. Chaque ticket peut rester en dessous.
          </Text>
        </Card>
      )}
      <FormError message={error} />
      {items.length > 0 && !isOverCredit && (
        <Button title="Confirmer la commande" onPress={submit} loading={loading} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 14, lineHeight: 19, color: colors.textMuted },
});
