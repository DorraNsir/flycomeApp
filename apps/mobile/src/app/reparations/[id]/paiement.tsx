import {
  amountDue,
  formatMoney,
  parseMoney,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type PaymentMethod,
  type RepairDetail,
} from '@flycome/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chips } from '@/components/chips';
import { DataRow } from '@/components/data-row';
import { FormError } from '@/components/form-error';
import { LoadError } from '@/components/load-error';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { knownAmount } from '@/lib/format';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { errorMessage, useFocusQuery } from '@/lib/use-focus-query';

type Choice = 'all' | 'part' | 'nothing';

const CHOICES: { value: Choice; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'part', label: 'Une partie' },
  { value: 'nothing', label: 'Rien (à crédit)' },
];
const METHOD_OPTIONS = PAYMENT_METHODS.map((method) => ({
  value: method,
  label: PAYMENT_METHOD_LABELS[method],
}));

/** Hands the device over (REP-21), or receives a later payment once it is done (REP-22). */
export default function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { client } = useSession();
  const load = useCallback(() => client.get<RepairDetail>(`/repairs/${id}`), [client, id]);
  const { data: repair, error, refresh } = useFocusQuery(load);

  const title = repair?.status === 'DELIVERED' ? 'Encaisser un versement' : "Remettre l'appareil";
  return (
    <Screen title={title} subtitle={repair?.reference} canGoBack padBottom>
      {repair ? (
        <PaymentForm repair={repair} />
      ) : error ? (
        <LoadError message={error} onRetry={refresh} />
      ) : (
        <ActivityIndicator color={colors.black} />
      )}
    </Screen>
  );
}

function PaymentForm({ repair }: { repair: RepairDetail }) {
  const router = useRouter();
  const { client } = useSession();
  const [choice, setChoice] = useState<Choice>('all');
  const [typed, setTyped] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const due = amountDue(repair);
  const isHandover = repair.status !== 'DELIVERED';
  // Null while the amount typed cannot be used.
  const partial = knownAmount(parseMoney(typed));
  const amount = choice === 'all' ? due : choice === 'nothing' ? 0 : partial;
  const received = Math.min(amount ?? 0, due);

  async function submit() {
    if (amount === null || (choice === 'part' && amount === 0)) {
      setError('Saisissez le montant reçu');
      return;
    }
    if (amount > due) {
      setError(`Le reste à payer est de ${formatMoney(due)}`);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await client.post(`/repairs/${repair.id}/${isHandover ? 'deliver' : 'payments'}`, {
        amount,
        method,
        expectedDue: due,
      });
      router.back();
    } catch (failure) {
      setError(errorMessage(failure));
      setLoading(false);
    }
  }

  return (
    <>
      {due > 0 && (
        <Card title="Le client paie">
          <Chips
            options={isHandover ? CHOICES : CHOICES.filter(({ value }) => value !== 'nothing')}
            selected={[choice]}
            onPress={(value) => {
              setChoice(value);
              setError(null);
            }}
          />
          {choice === 'part' && (
            <TextField
              label="Montant reçu"
              prefix="DT"
              keyboardType="decimal-pad"
              value={typed}
              onChangeText={(value) => {
                setTyped(value);
                setError(null);
              }}
            />
          )}
          {choice !== 'nothing' && (
            <>
              <Text style={styles.label}>Mode de paiement</Text>
              <Chips options={METHOD_OPTIONS} selected={[method]} onPress={setMethod} />
            </>
          )}
        </Card>
      )}
      <Card title="Aperçu">
        <DataRow label="Total" value={formatMoney(repair.quote.total)} />
        <DataRow label="Déjà payé" value={formatMoney(repair.paid)} />
        <DataRow label="Encaissé maintenant" value={formatMoney(received)} strong />
        <DataRow label="Reste dû par le client" value={formatMoney(due - received)} strong />
      </Card>
      <FormError message={error} />
      <Button
        title={isHandover ? "Confirmer la remise de l'appareil" : 'Encaisser'}
        onPress={submit}
        loading={loading}
      />
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
});
