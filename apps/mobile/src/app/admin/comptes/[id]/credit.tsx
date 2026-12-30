import {
  CREDIT_ENTRY_LABELS,
  type CreditEntry,
  type CreditEntryKind,
  type CreditEntryRequest,
  formatMoney,
  type ManagedRepairerDetail,
  parseMoney,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type PaymentMethod,
} from '@flycome/shared';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chips } from '@/components/chips';
import { CreditRows } from '@/components/credit-rows';
import { FormError } from '@/components/form-error';
import { LoadError } from '@/components/load-error';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { useAdminSummary } from '@/lib/admin-summary';
import { formatDateTime, moneyInput } from '@/lib/format';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { errorMessage, useFocusQuery } from '@/lib/use-focus-query';

const METHOD_OPTIONS = PAYMENT_METHODS.map((method) => ({
  value: method,
  label: PAYMENT_METHOD_LABELS[method],
}));

/** Sends a change, then shows the account it returns. Gives the error message, or null. */
type Save = (send: () => Promise<ManagedRepairerDetail>) => Promise<string | null>;

interface SectionProps {
  repairer: ManagedRepairerDetail;
  save: Save;
}

/** Credit limit, payments and history of a repairer (SA-06). */
export default function AdminCreditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { client } = useSession();
  const { refresh: refreshSummary } = useAdminSummary();
  const load = useCallback(
    () => client.get<ManagedRepairerDetail>(`/admin/repairers/${id}`),
    [client, id],
  );
  const { data: repairer, error, refresh, replace } = useFocusQuery(load);

  const save: Save = async (send) => {
    try {
      replace(await send());
      void refreshSummary();
      return null;
    } catch (failure) {
      // The figures on the screen may be the problem.
      void refresh();
      return errorMessage(failure);
    }
  };

  return (
    <Screen
      title="Crédit"
      subtitle={repairer ? `${repairer.firstName} ${repairer.lastName}` : undefined}
      canGoBack
      padBottom
    >
      {error && <LoadError message={error} onRetry={refresh} />}
      {repairer ? (
        <>
          <Card>
            <CreditRows credit={repairer} />
          </Card>
          {repairer.debt > 0 && <EntryForm kind="PAYMENT" repairer={repairer} save={save} />}
          <LimitForm repairer={repairer} save={save} />
          <EntryForm kind="OPENING" repairer={repairer} save={save} />
          <History repairer={repairer} save={save} />
        </>
      ) : (
        !error && <ActivityIndicator color={colors.black} />
      )}
    </Screen>
  );
}

function LimitForm({ repairer, save }: SectionProps) {
  const { client } = useSession();
  const [typed, setTyped] = useState(() => moneyInput(repairer.creditLimit || null));
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function submit() {
    const creditLimit = parseMoney(typed);
    if (creditLimit === null || Number.isNaN(creditLimit)) {
      setError('Saisissez un montant en dinars');
      return;
    }
    setLoading(true);
    const failure = await save(() =>
      client.put(`/admin/repairers/${repairer.id}/credit-limit`, { creditLimit }),
    );
    setLoading(false);
    setError(failure ?? undefined);
    if (failure) return;
    setTyped(moneyInput(creditLimit));
    Alert.alert('Plafond enregistré', formatMoney(creditLimit));
  }

  return (
    <Card title="Plafond de crédit">
      <TextField
        label="Montant maximum à crédit"
        prefix="DT"
        keyboardType="decimal-pad"
        value={typed}
        error={error}
        onChangeText={(value) => {
          setTyped(value);
          setError(undefined);
        }}
      />
      <Button title="Enregistrer le plafond" variant="light" onPress={submit} loading={loading} />
    </Card>
  );
}

/** An order is the only entry not made here. */
type TypedKind = Exclude<CreditEntryKind, 'ORDER'>;

const FORMS: Record<TypedKind, { title: string; label: string; button: string }> = {
  PAYMENT: { title: 'Enregistrer un paiement', label: 'Montant reçu', button: 'Encaisser' },
  OPENING: {
    title: CREDIT_ENTRY_LABELS.OPENING,
    label: 'Montant déjà dû à Flycom',
    button: 'Ajouter à la dette',
  },
};

function EntryForm({ kind, repairer, save }: SectionProps & { kind: TypedKind }) {
  const { client } = useSession();
  const [typed, setTyped] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const { title, label, button } = FORMS[kind];

  async function send(amount: number) {
    setLoading(true);
    const common = { amount, expectedDebt: repairer.debt };
    const entry: CreditEntryRequest =
      kind === 'PAYMENT' ? { kind, method, ...common } : { kind, ...common };
    const failure = await save(() =>
      client.post(`/admin/repairers/${repairer.id}/credit-entries`, entry),
    );
    setLoading(false);
    setError(failure ?? undefined);
    if (!failure) setTyped('');
  }

  function submit() {
    const amount = parseMoney(typed);
    if (!amount) {
      setError('Saisissez un montant en dinars');
      return;
    }
    if (kind === 'PAYMENT' && amount > repairer.debt) {
      setError(`La dette est de ${formatMoney(repairer.debt)}`);
      return;
    }
    Alert.alert(title, formatMoney(amount), [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Confirmer', onPress: () => void send(amount) },
    ]);
  }

  return (
    <Card title={title}>
      <TextField
        label={label}
        prefix="DT"
        keyboardType="decimal-pad"
        value={typed}
        error={error}
        onChangeText={(value) => {
          setTyped(value);
          setError(undefined);
        }}
      />
      {kind === 'PAYMENT' && (
        <Chips options={METHOD_OPTIONS} selected={[method]} onPress={setMethod} />
      )}
      <Button
        title={button}
        variant={kind === 'PAYMENT' ? 'primary' : 'light'}
        onPress={submit}
        loading={loading}
      />
    </Card>
  );
}

function History({ repairer, save }: SectionProps) {
  const { client } = useSession();
  const [error, setError] = useState<string | null>(null);

  const cancel = (entry: CreditEntry) =>
    Alert.alert(
      'Annuler cette opération ?',
      `${CREDIT_ENTRY_LABELS[entry.kind]} : ${formatMoney(entry.amount)}. La ligne reste visible, barrée.`,
      [
        { text: 'Retour', style: 'cancel' },
        {
          text: "Annuler l'opération",
          style: 'destructive',
          onPress: async () => {
            const path = `/admin/repairers/${repairer.id}/credit-entries/${entry.id}/cancel`;
            setError(await save(() => client.post(path)));
          },
        },
      ],
    );

  return (
    <Card title="Historique">
      <FormError message={error} />
      {repairer.creditEntries.length === 0 && (
        <Text style={styles.note}>Aucune opération pour le moment.</Text>
      )}
      {repairer.creditEntries.map((entry) => {
        const isCancelled = entry.cancelledAt !== null;
        const struck = isCancelled && styles.cancelled;
        return (
          <View key={entry.id} style={styles.entry}>
            <View style={styles.line}>
              <Text style={[styles.kind, struck]}>
                {CREDIT_ENTRY_LABELS[entry.kind]}
                {entry.orderReference && ` ${entry.orderReference}`}
              </Text>
              <Text style={[styles.kind, struck]}>
                {entry.kind === 'PAYMENT' ? '-' : '+'}
                {formatMoney(entry.amount)}
              </Text>
            </View>
            <View style={styles.line}>
              <Text style={styles.note}>
                {formatDateTime(entry.createdAt)}
                {entry.method && ` · ${PAYMENT_METHOD_LABELS[entry.method]}`}
              </Text>
              {isCancelled ? (
                <Text style={styles.note}>Annulé</Text>
              ) : entry.kind === 'ORDER' ? null : (
                <Pressable accessibilityRole="button" hitSlop={12} onPress={() => cancel(entry)}>
                  <Text style={styles.cancel}>Annuler</Text>
                </Pressable>
              )}
            </View>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  entry: { gap: 4, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  kind: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  cancelled: { textDecorationLine: 'line-through', color: colors.textMuted },
  note: { fontSize: 13, color: colors.textMuted },
  cancel: { fontSize: 13, fontWeight: '800', color: colors.error },
});
