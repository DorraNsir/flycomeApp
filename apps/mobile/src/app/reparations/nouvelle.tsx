import {
  type Client,
  computeQuote,
  createRepairSchema,
  DEVICE_BRANDS,
  FAULT_LABELS,
  faultLabel,
  type FaultType,
  type FieldErrors,
  formatMoney,
  parseMoney,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type PaymentMethod,
  type RepairDetail,
  suggestModels,
  toFieldErrors,
} from '@flycome/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chips } from '@/components/chips';
import { ClientPicker } from '@/components/client-picker';
import { DataRow } from '@/components/data-row';
import { FormError } from '@/components/form-error';
import { Screen } from '@/components/screen';
import { FieldError, TextField } from '@/components/text-field';
import { ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';
import { errorMessage } from '@/lib/use-focus-query';

const OTHER_BRAND = 'Autre';

const CLIENT_KINDS: { value: 'new' | 'existing'; label: string }[] = [
  { value: 'new', label: 'Nouveau client' },
  { value: 'existing', label: 'Client existant' },
];
const FAULT_TYPE_OPTIONS: { value: FaultType; label: string }[] = [
  { value: 'HARD', label: 'Hard (matériel)' },
  { value: 'SOFT', label: 'Soft (logiciel)' },
];
const BRAND_OPTIONS = [...DEVICE_BRANDS, OTHER_BRAND].map((brand) => ({
  value: brand,
  label: brand,
}));
const METHOD_OPTIONS = PAYMENT_METHODS.map((method) => ({
  value: method,
  label: PAYMENT_METHOD_LABELS[method],
}));

/** What is typed. Prices stay text until the form is read. */
const EMPTY = {
  clientKind: 'new' as 'new' | 'existing',
  client: null as Client | null,
  lastName: '',
  firstName: '',
  phone: '',
  brand: '',
  otherBrand: '',
  model: '',
  faultType: 'HARD' as FaultType,
  faults: [] as string[],
  note: '',
  partPrices: {} as Record<string, string>,
  labor: '',
  deposit: '',
  method: 'CASH' as PaymentMethod,
};
type Form = typeof EMPTY;

function toRequest(form: Form) {
  const deposit = parseMoney(form.deposit);
  return {
    client:
      form.clientKind === 'existing'
        ? { kind: 'existing', id: form.client?.id ?? '' }
        : {
            kind: 'new',
            lastName: form.lastName,
            firstName: form.firstName,
            phone: form.phone,
          },
    brand: form.brand === OTHER_BRAND ? form.otherBrand : form.brand,
    model: form.model,
    faultType: form.faultType,
    faults: form.faults,
    note: form.note,
    parts:
      form.faultType === 'HARD'
        ? form.faults.map((fault) => ({ fault, price: parseMoney(form.partPrices[fault] ?? '') }))
        : [],
    laborPrice: parseMoney(form.labor),
    deposit: deposit === null || deposit === 0 ? null : { amount: deposit, method: form.method },
  };
}

/** Amounts that are not valid yet count as unknown in the live total. */
const known = (amount: number | null) => (Number.isNaN(amount) ? null : amount);

export default function NewRepairScreen() {
  const router = useRouter();
  const { client: api } = useSession();
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  /** Changes the form and clears the errors of the given fields. */
  function update(changes: Partial<Form>, ...fields: string[]) {
    setForm((current) => ({ ...current, ...changes }));
    setFormError(null);
    setErrors((current) =>
      Object.fromEntries(Object.entries(current).filter(([field]) => !fields.includes(field))),
    );
  }

  function toggleFault(fault: string) {
    const faults = form.faults.includes(fault)
      ? form.faults.filter((other) => other !== fault)
      : [...form.faults, fault];
    // The errors of the parts are numbered, so they no longer match.
    const partErrors = Object.keys(errors).filter((field) => field.startsWith('parts'));
    update({ faults }, 'faults', 'deposit.amount', ...partErrors);
  }

  async function submit() {
    setFormError(null);
    const result = createRepairSchema.safeParse(toRequest(form));
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      setFormError('Vérifiez les champs signalés');
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const repair = await api.post<RepairDetail>('/repairs', result.data);
      router.replace({ pathname: '/reparations/[id]', params: { id: repair.id } });
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fieldErrors);
      setFormError(errorMessage(error));
      setLoading(false);
    }
  }

  const request = toRequest(form);
  const quote = computeQuote({
    laborPrice: known(request.laborPrice),
    parts: request.parts.map((part) => ({ price: known(part.price) })),
  });
  const deposit = known(request.deposit?.amount ?? null) ?? 0;
  const suggestions = suggestModels(form.brand, form.model).filter((model) => model !== form.model);
  const faultOptions = Object.entries(FAULT_LABELS[form.faultType]).map(([value, label]) => ({
    value,
    label,
  }));

  return (
    <Screen title="Nouvelle réparation" canGoBack padBottom>
      <Card title="Client">
        <Chips
          options={CLIENT_KINDS}
          selected={[form.clientKind]}
          onPress={(clientKind) => update({ clientKind })}
        />
        {form.clientKind === 'existing' ? (
          <ClientPicker
            value={form.client}
            onChange={(client) => update({ client }, 'client.id')}
            error={errors['client.id']}
          />
        ) : (
          <>
            <TextField
              label="Nom"
              value={form.lastName}
              onChangeText={(lastName) => update({ lastName }, 'client.lastName')}
              error={errors['client.lastName']}
            />
            <TextField
              label="Prénom"
              value={form.firstName}
              onChangeText={(firstName) => update({ firstName }, 'client.firstName')}
              error={errors['client.firstName']}
            />
            <TextField
              label="Téléphone"
              prefix="+216"
              placeholder="22 333 444"
              keyboardType="number-pad"
              maxLength={11}
              value={form.phone}
              onChangeText={(phone) => update({ phone }, 'client.phone')}
              error={errors['client.phone']}
            />
          </>
        )}
      </Card>

      <Card title="Appareil">
        <Chips
          options={BRAND_OPTIONS}
          selected={[form.brand]}
          onPress={(brand) => brand !== form.brand && update({ brand, model: '' }, 'brand')}
        />
        {form.brand === OTHER_BRAND ? (
          <TextField
            label="Marque"
            value={form.otherBrand}
            onChangeText={(otherBrand) => update({ otherBrand }, 'brand')}
            error={errors.brand}
          />
        ) : (
          <FieldError message={errors.brand} />
        )}
        {/* Above the field: below it, the keyboard would hide them. */}
        {suggestions.length > 0 && (
          <ScrollView horizontal keyboardShouldPersistTaps="handled">
            <Chips
              options={suggestions.map((model) => ({ value: model, label: model }))}
              selected={[]}
              onPress={(model) => update({ model }, 'model')}
            />
          </ScrollView>
        )}
        <TextField
          label="Modèle"
          autoCorrect={false}
          value={form.model}
          onChangeText={(model) => update({ model }, 'model')}
          error={errors.model}
        />
      </Card>

      <Card title="Panne">
        <Chips
          options={FAULT_TYPE_OPTIONS}
          selected={[form.faultType]}
          onPress={(faultType) =>
            faultType !== form.faultType && update({ faultType, faults: [] }, 'faults')
          }
        />
        <Text style={styles.label}>Cochez une ou plusieurs pannes</Text>
        <Chips options={faultOptions} selected={form.faults} onPress={toggleFault} multiple />
        <FieldError message={errors.faults} />
        <TextField
          label="Précision (facultatif)"
          multiline
          maxLength={500}
          value={form.note}
          onChangeText={(note) => update({ note }, 'note')}
          error={errors.note}
        />
      </Card>

      <Card title="Devis">
        <Text style={styles.help}>Laissez un prix vide s&apos;il est encore à définir.</Text>
        {request.parts.map(({ fault }, index) => (
          <TextField
            key={fault}
            label={`Pièce · ${faultLabel('HARD', fault)}`}
            prefix="DT"
            placeholder="À définir"
            keyboardType="decimal-pad"
            value={form.partPrices[fault] ?? ''}
            onChangeText={(price) =>
              update(
                { partPrices: { ...form.partPrices, [fault]: price } },
                `parts.${index}.price`,
                'deposit.amount',
              )
            }
            error={errors[`parts.${index}.price`]}
          />
        ))}
        <TextField
          label="Main-d'œuvre"
          prefix="DT"
          placeholder="À définir"
          keyboardType="decimal-pad"
          value={form.labor}
          onChangeText={(labor) => update({ labor }, 'laborPrice', 'deposit.amount')}
          error={errors.laborPrice}
        />
        <TextField
          label="Acompte (facultatif)"
          prefix="DT"
          placeholder="0"
          keyboardType="decimal-pad"
          value={form.deposit}
          onChangeText={(value) => update({ deposit: value }, 'deposit.amount')}
          error={errors['deposit.amount']}
        />
        {request.deposit && (
          <>
            <Text style={styles.label}>Mode de paiement</Text>
            <Chips
              options={METHOD_OPTIONS}
              selected={[form.method]}
              onPress={(method) => update({ method })}
            />
          </>
        )}
        <DataRow
          label={quote.isComplete ? 'Total' : 'Total provisoire'}
          value={formatMoney(quote.total)}
          strong
        />
        <DataRow
          label="Reste à payer"
          value={formatMoney(Math.max(0, quote.total - deposit))}
          strong
        />
      </Card>

      <FormError message={formError} />
      <Button title="Enregistrer la réparation" onPress={submit} loading={loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  help: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
