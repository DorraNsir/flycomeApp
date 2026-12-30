import { type Cart, type CartOptions, formatMoney, MAX_QUANTITY } from '@flycome/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { FormError } from '@/components/form-error';
import { LoadError } from '@/components/load-error';
import { Screen } from '@/components/screen';
import { Stepper } from '@/components/stepper';
import { useSession } from '@/lib/session';
import { colors, radius } from '@/lib/theme';
import { errorMessage, useFocusQuery } from '@/lib/use-focus-query';

/** Quantity of a part and the repair it is for (REP-31, REP-32). With `itemId`, edits a line. */
export default function CartPartScreen() {
  const params = useLocalSearchParams<{
    productId: string;
    itemId?: string;
    quantity?: string;
    repairId?: string;
  }>();
  const { productId, itemId } = params;
  const router = useRouter();
  const { client } = useSession();
  const load = useCallback(
    () => client.get<CartOptions>(`/cart/options/${productId}`),
    [client, productId],
  );
  const { data: options, error: loadError, refresh } = useFocusQuery(load);

  const [quantity, setQuantity] = useState(() => Number(params.quantity) || 1);
  const [repairId, setRepairId] = useState<string | null>(params.repairId ?? null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError(null);
    setLoading(true);
    try {
      if (itemId) {
        await client.put<Cart>(`/cart/items/${itemId}`, { quantity, repairId });
        router.back();
      } else {
        await client.post<Cart>('/cart/items', { items: [{ productId, quantity, repairId }] });
        router.replace('/panier');
      }
    } catch (failure) {
      setError(errorMessage(failure));
      setLoading(false);
    }
  }

  return (
    <Screen title={itemId ? 'Modifier la ligne' : 'Ajouter au panier'} canGoBack padBottom>
      {loadError && <LoadError message={loadError} onRetry={refresh} />}
      {!options && !loadError && <ActivityIndicator color={colors.black} />}
      {options && (
        <>
          <Card title={options.product.label}>
            {options.product.models !== '' && (
              <Text style={styles.text}>{options.product.models}</Text>
            )}
            <View style={styles.line}>
              <Text style={styles.price}>{formatMoney(options.product.price * quantity)}</Text>
              <Stepper
                label={options.product.label}
                value={quantity}
                max={MAX_QUANTITY}
                onChange={setQuantity}
              />
            </View>
          </Card>
          <Card title="Cette pièce est pour">
            <View accessibilityRole="radiogroup" style={styles.choices}>
              <Choice
                title="Mon stock"
                checked={repairId === null}
                onPress={() => setRepairId(null)}
              />
              {options.repairs.map((repair) => (
                <Choice
                  key={repair.id}
                  title={`${repair.reference} · ${repair.device}`}
                  note={repair.matches ? `${repair.client} · Même modèle` : repair.client}
                  checked={repairId === repair.id}
                  onPress={() => setRepairId(repair.id)}
                />
              ))}
            </View>
          </Card>
          <Text style={styles.text}>
            Votre boutique vérifie la disponibilité avant que vous puissiez commander.
          </Text>
          <FormError message={error} />
          <Button
            title={itemId ? 'Enregistrer' : 'Ajouter au panier'}
            onPress={submit}
            loading={loading}
          />
        </>
      )}
    </Screen>
  );
}

interface ChoiceProps {
  title: string;
  note?: string;
  checked: boolean;
  onPress: () => void;
}

function Choice({ title, note, checked, onPress }: ChoiceProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      onPress={onPress}
      style={[styles.choice, checked && styles.checked]}
    >
      <Text style={styles.title}>{title}</Text>
      {note && <Text style={styles.text}>{note}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontSize: 20, fontWeight: '900', color: colors.text },
  text: { fontSize: 14, lineHeight: 19, color: colors.textMuted },
  choices: { gap: 8 },
  choice: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.small,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  checked: { borderColor: colors.black, backgroundColor: '#FFFBE6' },
  title: { fontSize: 15, fontWeight: '800', color: colors.text },
});
