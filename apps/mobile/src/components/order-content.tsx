import {
  DELIVERY_MODE_LABELS,
  formatMoney,
  ORDER_STATUS_LABELS,
  type OrderDetail,
  PAYMENT_MODE_LABELS,
} from '@flycome/shared';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from './card';
import { DataRow } from './data-row';
import { ORDER_TONES, Tag } from './tag';
import { formatDateTime } from '@/lib/format';
import { colors } from '@/lib/theme';

/** An order, as the repairer and the shop see it. */
export function OrderContent({ order }: { order: OrderDetail }) {
  const tickets = Array.from({ length: order.tickets }, (_, index) => index + 1);
  return (
    <>
      <Card>
        <Tag label={ORDER_STATUS_LABELS[order.status]} tone={ORDER_TONES[order.status]} />
        <DataRow label="Total" value={formatMoney(order.total)} strong />
        <DataRow label="Paiement" value={PAYMENT_MODE_LABELS[order.paymentMode]} />
        <DataRow label="Livraison" value={DELIVERY_MODE_LABELS[order.deliveryMode]} />
        <DataRow label="Adresse" value={order.address} />
        <DataRow label="Commandée le" value={formatDateTime(order.createdAt)} />
        {order.validatedAt && (
          <DataRow label="Validée le" value={formatDateTime(order.validatedAt)} />
        )}
      </Card>
      {tickets.map((ticket) => {
        const items = order.items.filter((item) => item.ticket === ticket);
        const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        return (
          <Card key={ticket} title={order.tickets === 1 ? 'Articles' : `Ticket ${ticket}`}>
            {items.map((item) => (
              <View key={item.id} style={styles.item}>
                <View style={styles.line}>
                  <Text style={styles.label}>
                    {item.quantity} × {item.label}
                  </Text>
                  <Text style={styles.price}>{formatMoney(item.unitPrice * item.quantity)}</Text>
                </View>
                {item.models !== '' && <Text style={styles.text}>{item.models}</Text>}
                <Text style={styles.text}>{item.reference}</Text>
                {item.repair && (
                  <Text style={styles.text}>
                    Pour {item.repair.reference} · {item.repair.client}
                  </Text>
                )}
              </View>
            ))}
            {order.tickets > 1 && <DataRow label="Total du ticket" value={formatMoney(total)} />}
          </Card>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  item: { gap: 3, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  label: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.text },
  price: { fontSize: 15, fontWeight: '800', color: colors.text },
  text: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
});
