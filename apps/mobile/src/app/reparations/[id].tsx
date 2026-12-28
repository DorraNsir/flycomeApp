import {
  faultLabel,
  formatMoney,
  PAYMENT_METHOD_LABELS,
  REPAIR_STATUS_LABELS,
  type RepairDetail,
} from '@flycome/shared';
import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, RefreshControl } from 'react-native';

import { Card } from '@/components/card';
import { DataRow } from '@/components/data-row';
import { LoadError } from '@/components/load-error';
import { Screen } from '@/components/screen';
import { StatusBadge } from '@/components/status-badge';
import { formatDateTime } from '@/lib/format';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { useFocusQuery } from '@/lib/use-focus-query';

const priceText = (price: number | null) => (price === null ? 'À définir' : formatMoney(price));

export default function RepairScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { client } = useSession();
  const load = useCallback(() => client.get<RepairDetail>(`/repairs/${id}`), [client, id]);
  const { data: repair, error, isRefreshing, refresh } = useFocusQuery(load);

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
        <RepairCards repair={repair} />
      ) : (
        !error && <ActivityIndicator color={colors.black} />
      )}
    </Screen>
  );
}

function RepairCards({ repair }: { repair: RepairDetail }) {
  const { quote, client } = repair;
  return (
    <>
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
          <DataRow
            key={part.id}
            label={`Pièce · ${faultLabel('HARD', part.fault)}`}
            value={priceText(part.price)}
          />
        ))}
        <DataRow label="Main-d'œuvre" value={priceText(repair.laborPrice)} />
        <DataRow
          label={quote.isComplete ? 'Total' : 'Total provisoire'}
          value={formatMoney(quote.total)}
          strong
        />
        {repair.payments.map((payment) => (
          <DataRow
            key={payment.id}
            label={`Payé · ${PAYMENT_METHOD_LABELS[payment.method]}`}
            value={formatMoney(payment.amount)}
          />
        ))}
        <DataRow
          label="Reste à payer"
          value={formatMoney(Math.max(0, quote.total - repair.paid))}
          strong
        />
      </Card>
      <Card title="Historique">
        {repair.events.map((event) => (
          <DataRow
            key={event.id}
            label={REPAIR_STATUS_LABELS[event.status]}
            value={formatDateTime(event.createdAt)}
          />
        ))}
      </Card>
    </>
  );
}
