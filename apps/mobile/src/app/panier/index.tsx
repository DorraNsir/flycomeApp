import {
  type Cart,
  CART_STATUS_LABELS,
  type CartItem,
  formatMoney,
  MAX_QUANTITY,
} from '@flycome/shared';
import { useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DataRow } from '@/components/data-row';
import { FormError } from '@/components/form-error';
import { LoadError } from '@/components/load-error';
import { Screen } from '@/components/screen';
import { Stepper } from '@/components/stepper';
import { CART_TONES, Tag } from '@/components/tag';
import { formatTime } from '@/lib/format';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { errorMessage, useFocusQuery } from '@/lib/use-focus-query';

const POLL_MS = 10_000;

/** The cart, with the answers of the shop (REP-31). */
export default function CartScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { client } = useSession();
  const load = useCallback(() => client.get<Cart>('/cart'), [client]);
  const { data: cart, error: loadError, isRefreshing, refresh, replace } = useFocusQuery(load);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  // Changes made on this screen. An answer that started before one of them is out of date.
  const changes = useRef(0);

  // The answers of the shop appear without pulling the list.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!navigation.isFocused() || AppState.currentState !== 'active') return;
      const started = changes.current;
      load().then(
        (next) => {
          if (started === changes.current) replace(next);
        },
        // The next one tries again.
        () => undefined,
      );
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [load, navigation, replace]);

  async function change(send: () => Promise<Cart>) {
    if (isBusy) return;
    changes.current++;
    setIsBusy(true);
    setError(null);
    try {
      replace(await send());
    } catch (failure) {
      setError(errorMessage(failure));
      void refresh();
    }
    changes.current++;
    setIsBusy(false);
  }

  const available = cart?.items.filter((item) => item.status === 'AVAILABLE') ?? [];
  const total = available.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <Screen
      title="Panier"
      canGoBack
      padBottom
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
    >
      {loadError && <LoadError message={loadError} onRetry={refresh} />}
      {!cart && !loadError && <ActivityIndicator color={colors.black} />}
      <FormError message={error} />
      {cart?.items.length === 0 && <Text style={styles.empty}>Votre panier est vide.</Text>}
      {cart?.items.map((item) => (
        <CartLine
          key={item.id}
          item={item}
          disabled={isBusy}
          onQuantity={(quantity) =>
            change(() =>
              client.put(`/cart/items/${item.id}`, {
                quantity,
                repairId: item.repair?.id ?? null,
              }),
            )
          }
          onRemove={() => change(() => client.post(`/cart/items/${item.id}/remove`))}
          onAskAgain={() => change(() => client.post(`/cart/items/${item.id}/check`))}
        />
      ))}
      {cart && cart.items.length > 0 && (
        <Card>
          <DataRow
            label={
              available.length === 1
                ? '1 ligne disponible'
                : `${available.length} lignes disponibles`
            }
            value={formatMoney(total)}
            strong
          />
          {available.length === 0 ? (
            <Text style={styles.text}>
              Vous pourrez commander dès que votre boutique aura confirmé une pièce.
            </Text>
          ) : (
            <Button title="Commander" onPress={() => router.push('/panier/commander')} />
          )}
        </Card>
      )}
    </Screen>
  );
}

interface CartLineProps {
  item: CartItem;
  disabled: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
  onAskAgain: () => void;
}

function CartLine({ item, disabled, onQuantity, onRemove, onAskAgain }: CartLineProps) {
  const router = useRouter();
  const { product, quantity, status, repair, reservedUntil } = item;
  return (
    <Card>
      <View style={styles.line}>
        <Text style={styles.label}>{product.label}</Text>
        <Text style={styles.price}>{formatMoney(product.price * quantity)}</Text>
      </View>
      {product.models !== '' && <Text style={styles.text}>{product.models}</Text>}
      <View style={styles.status}>
        <Tag label={CART_STATUS_LABELS[status]} tone={CART_TONES[status]} />
        {reservedUntil && (
          <Text style={styles.text}>Réservée jusqu&apos;à {formatTime(reservedUntil)}</Text>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={() =>
          router.push({
            pathname: '/panier/piece',
            params: {
              productId: product.id,
              itemId: item.id,
              quantity: String(quantity),
              ...(repair && { repairId: repair.id }),
            },
          })
        }
      >
        <Text style={styles.text}>
          Pour : {repair ? `${repair.reference} · ${repair.client}` : 'mon stock'}{' '}
          <Text style={styles.link}>Changer</Text>
        </Text>
      </Pressable>
      <View style={styles.line}>
        <Stepper
          label={product.label}
          value={quantity}
          max={MAX_QUANTITY}
          disabled={disabled}
          onChange={onQuantity}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Retirer ${product.label}`}
          hitSlop={12}
          disabled={disabled}
          onPress={onRemove}
        >
          <Text style={styles.remove}>Retirer</Text>
        </Pressable>
      </View>
      {(status === 'UNAVAILABLE' || status === 'EXPIRED') && (
        <Button title="Redemander à la boutique" variant="light" onPress={onAskAgain} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  empty: { paddingVertical: 40, fontSize: 15, textAlign: 'center', color: colors.textMuted },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  status: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  label: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.text },
  price: { fontSize: 16, fontWeight: '900', color: colors.text },
  text: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  link: { fontWeight: '800', color: colors.text, textDecorationLine: 'underline' },
  remove: { fontSize: 14, fontWeight: '800', color: colors.error },
});
