import {
  amountDue,
  faultLabel,
  formatMoney,
  isPartMissing,
  PART_SOURCE_LABELS,
  PAYMENT_METHOD_LABELS,
  type RepairDetail,
  type RepairPart,
} from '@flycome/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DataRow } from '@/components/data-row';
import { LoadError } from '@/components/load-error';
import { RepairActions } from '@/components/repair-actions';
import { RepairTimeline } from '@/components/repair-timeline';
import { Screen } from '@/components/screen';
import { StatusBadge } from '@/components/status-badge';
import { formatDateTime } from '@/lib/format';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { useFocusQuery } from '@/lib/use-focus-query';

const priceText = (price: number | null) => (price === null ? 'À définir' : formatMoney(price));

function partOrigin(part: RepairPart): string {
  if (part.source === null) return part.isReceived ? 'Reçue' : 'Fournisseur à définir';
  if (part.source === 'STOCK') return PART_SOURCE_LABELS.STOCK;
  const supplier = part.supplierName || PART_SOURCE_LABELS.SUPPLIER;
  return `${supplier} · ${isPartMissing(part) ? 'pas encore reçue' : 'reçue'}`;
}

export default function RepairScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { client } = useSession();
  const load = useCallback(() => client.get<RepairDetail>(`/repairs/${id}`), [client, id]);
  const { data: repair, error, isRefreshing, refresh, replace } = useFocusQuery(load);

  return (
    <Screen
      title={repair ? `${repair.brand} ${repair.model}` : 'Réparation'}
      subtitle={repair?.reference}
      canGoBack
      padBottom
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
    >
      {error && <LoadError message={error} onRetry={refresh} />}
      {repair ? (
        <RepairCards repair={repair} onChange={replace} />
      ) : (
        !error && <ActivityIndicator color={colors.black} />
      )}
    </Screen>
  );
}

interface RepairCardsProps {
  repair: RepairDetail;
  onChange: (repair: RepairDetail) => void;
}

function RepairCards({ repair, onChange }: RepairCardsProps) {
  const router = useRouter();
  const { quote, client } = repair;
  const due = amountDue(repair);
  const isDelivered = repair.status === 'DELIVERED';
  const isSettled = isDelivered && due === 0;
  return (
    <>
      {!isSettled && <RepairActions repair={repair} onChange={onChange} />}
      <Card>
        <StatusBadge status={repair.status} />
        <DataRow label="Client" value={`${client.firstName} ${client.lastName}`} />
        <DataRow label="Téléphone" value={`+216 ${client.phone}`} />
        <DataRow
          label={repair.faultType === 'HARD' ? 'Panne matérielle' : 'Panne logicielle'}
          value={repair.faults.map((fault) => faultLabel(repair.faultType, fault)).join(', ')}
        />
        {repair.note !== '' && <DataRow label="Précision" value={repair.note} />}
      </Card>
      <Card title="Devis">
        {repair.parts.map((part) => (
          <View key={part.id}>
            <DataRow
              label={`Pièce · ${faultLabel('HARD', part.fault)}`}
              value={priceText(part.price)}
            />
            <Text style={styles.origin}>{partOrigin(part)}</Text>
          </View>
        ))}
        <DataRow label="Main-d'œuvre" value={priceText(repair.laborPrice)} />
        <DataRow
          label={quote.isComplete ? 'Total' : 'Total provisoire'}
          value={formatMoney(quote.total)}
          strong
        />
        {repair.payments.map((payment) => (
          <View key={payment.id}>
            <DataRow
              label={`Payé · ${PAYMENT_METHOD_LABELS[payment.method]}`}
              value={formatMoney(payment.amount)}
            />
            <Text style={styles.origin}>{formatDateTime(payment.createdAt)}</Text>
          </View>
        ))}
        <DataRow label="Reste à payer" value={isSettled ? 'Soldé' : formatMoney(due)} strong />
        {!isDelivered && (
          <Button
            title="Modifier le devis"
            variant="light"
            onPress={() =>
              router.push({ pathname: '/reparations/[id]/devis', params: { id: repair.id } })
            }
          />
        )}
      </Card>
      <Card title="Suivi">
        <RepairTimeline repair={repair} />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  origin: { marginTop: 2, fontSize: 13, color: colors.textMuted },
});
