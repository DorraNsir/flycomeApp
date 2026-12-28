import {
  computeQuote,
  FAULT_LABELS,
  faultLabel,
  type FieldErrors,
  formatMoney,
  parseMoney,
  PART_SOURCE_LABELS,
  PART_SOURCES,
  type PartSource,
  type RepairDetail,
  toFieldErrors,
  updateQuoteSchema,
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
import { ApiError } from '@/lib/api';
import { knownAmount, moneyInput } from '@/lib/format';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { errorMessage, useFocusQuery } from '@/lib/use-focus-query';

const PART_OPTIONS = Object.entries(FAULT_LABELS.HARD).map(([value, label]) => ({ value, label }));
const SOURCE_OPTIONS = PART_SOURCES.map((source) => ({
  value: source,
  label: PART_SOURCE_LABELS[source],
}));

export default function EditQuoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { client } = useSession();
  const load = useCallback(() => client.get<RepairDetail>(`/repairs/${id}`), [client, id]);
  const { data: repair, error, refresh } = useFocusQuery(load);

  return (
    <Screen title="Modifier le devis" subtitle={repair?.reference} canGoBack padBottom>
      {repair ? (
        <QuoteForm repair={repair} />
      ) : error ? (
        <LoadError message={error} onRetry={refresh} />
      ) : (
        <ActivityIndicator color={colors.black} />
      )}
    </Screen>
  );
}

/** What is typed for one part. Prices stay text until the form is read. */
interface PartForm {
  fault: string;
  price: string;
  source: PartSource | null;
  supplierName: string;
  purchasePrice: string;
}

function QuoteForm({ repair }: { repair: RepairDetail }) {
  const router = useRouter();
  const { client } = useSession();
  const [labor, setLabor] = useState(moneyInput(repair.laborPrice));
  const [parts, setParts] = useState<PartForm[]>(
    repair.parts.map(({ fault, price, source, supplierName, purchasePrice }) => ({
      fault,
      price: moneyInput(price),
      source,
      supplierName,
      purchasePrice: moneyInput(purchasePrice),
    })),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function clearErrors() {
    setErrors({});
    setFormError(null);
  }

  function togglePart(fault: string) {
    clearErrors();
    setParts((current) =>
      current.some((part) => part.fault === fault)
        ? current.filter((part) => part.fault !== fault)
        : [...current, { fault, price: '', source: null, supplierName: '', purchasePrice: '' }],
    );
  }

  function updatePart(fault: string, changes: Partial<PartForm>) {
    clearErrors();
    setParts((current) =>
      current.map((part) => (part.fault === fault ? { ...part, ...changes } : part)),
    );
  }

  const request = {
    laborPrice: parseMoney(labor),
    parts: parts.map((part) => {
      const isBought = part.source === 'SUPPLIER';
      return {
        fault: part.fault,
        price: parseMoney(part.price),
        source: part.source,
        supplierName: isBought ? part.supplierName : '',
        purchasePrice: isBought ? parseMoney(part.purchasePrice) : null,
      };
    }),
  };
  const quote = computeQuote({
    laborPrice: knownAmount(request.laborPrice),
    parts: request.parts.map((part) => ({ price: knownAmount(part.price) })),
  });

  async function submit() {
    clearErrors();
    const result = updateQuoteSchema.safeParse(request);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      setFormError('Vérifiez les champs signalés');
      return;
    }
    setLoading(true);
    try {
      await client.put(`/repairs/${repair.id}/quote`, result.data);
      router.back();
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fieldErrors);
      setFormError(errorMessage(error));
      setLoading(false);
    }
  }

  return (
    <>
      <Card title="Pièces">
        <Text style={styles.help}>Cochez les pièces nécessaires, décochez les autres.</Text>
        <Chips
          options={PART_OPTIONS}
          selected={parts.map((part) => part.fault)}
          onPress={togglePart}
          multiple
        />
      </Card>
      {parts.map((part, index) => (
        <Card key={part.fault} title={faultLabel('HARD', part.fault)}>
          <TextField
            label="Prix pour le client"
            prefix="DT"
            placeholder="À définir"
            keyboardType="decimal-pad"
            value={part.price}
            onChangeText={(price) => updatePart(part.fault, { price })}
            error={errors[`parts.${index}.price`]}
          />
          <Text style={styles.label}>Provenance</Text>
          <Chips
            options={SOURCE_OPTIONS}
            selected={part.source ? [part.source] : []}
            onPress={(source) => updatePart(part.fault, { source })}
          />
          {part.source === 'SUPPLIER' && (
            <>
              <TextField
                label="Nom du fournisseur (facultatif)"
                value={part.supplierName}
                onChangeText={(supplierName) => updatePart(part.fault, { supplierName })}
                error={errors[`parts.${index}.supplierName`]}
              />
              <TextField
                label="Prix d'achat (facultatif)"
                prefix="DT"
                keyboardType="decimal-pad"
                value={part.purchasePrice}
                onChangeText={(purchasePrice) => updatePart(part.fault, { purchasePrice })}
                error={errors[`parts.${index}.purchasePrice`]}
              />
            </>
          )}
        </Card>
      ))}
      <Card title="Total">
        <TextField
          label="Main-d'œuvre"
          prefix="DT"
          placeholder="À définir"
          keyboardType="decimal-pad"
          value={labor}
          onChangeText={(value) => {
            clearErrors();
            setLabor(value);
          }}
          error={errors.laborPrice}
        />
        <DataRow
          label={quote.isComplete ? 'Total' : 'Total provisoire'}
          value={formatMoney(quote.total)}
          strong
        />
        {repair.paid > 0 && <DataRow label="Déjà payé" value={formatMoney(repair.paid)} />}
      </Card>
      <FormError message={formError} />
      <Button title="Enregistrer le devis" onPress={submit} loading={loading} />
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  help: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
