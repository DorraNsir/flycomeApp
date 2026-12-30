import {
  formatMoney,
  ORDER_STATUS_LABELS,
  type OrderSummary,
  PAYMENT_MODE_LABELS,
} from '@flycome/shared';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ORDER_TONES, Tag } from './tag';
import { formatDateTime } from '@/lib/format';
import { colors, radius } from '@/lib/theme';

interface OrderCardProps {
  order: OrderSummary;
  /** Who ordered, for the shop. */
  customer?: string;
  onPress: () => void;
}

export function OrderCard({ order, customer, onPress }: OrderCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.line}>
        <Text style={styles.reference}>{order.reference}</Text>
        <Text style={styles.reference}>{formatMoney(order.total)}</Text>
      </View>
      {customer && <Text style={styles.text}>{customer}</Text>}
      <Text style={styles.text}>
        {order.pieces === 1 ? '1 pièce' : `${order.pieces} pièces`} ·{' '}
        {PAYMENT_MODE_LABELS[order.paymentMode]}
      </Text>
      <View style={styles.line}>
        <Tag label={ORDER_STATUS_LABELS[order.status]} tone={ORDER_TONES[order.status]} />
        <Text style={styles.date}>{formatDateTime(order.createdAt)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    gap: 6,
    borderRadius: radius.large,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  pressed: { opacity: 0.7 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  reference: { fontSize: 17, fontWeight: '900', color: colors.text },
  text: { fontSize: 14, color: colors.textMuted },
  date: { fontSize: 12, color: colors.textMuted },
});
