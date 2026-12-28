import {
  type FieldErrors,
  PATENTE_FIELD,
  type Registration,
  registrationSchema,
  toFieldErrors,
} from '@flycome/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { BoutiquePicker } from '@/components/boutique-picker';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { FormError } from '@/components/form-error';
import { PatentePicker } from '@/components/patente-picker';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ApiError, register } from '@/lib/api';

const EMPTY: Registration = {
  lastName: '',
  firstName: '',
  shopName: '',
  email: '',
  whatsapp: '',
  address: '',
  boutiqueId: '',
};

export default function RegistrationScreen() {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [patenteUri, setPatenteUri] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function clearError(field: string) {
    setFormError(null);
    setErrors(({ [field]: _cleared, ...others }) => others);
  }

  /** Value, change handler and error of one field. */
  function bind(field: keyof Registration) {
    return {
      value: form[field],
      onChangeText: (value: string) => {
        setForm((current) => ({ ...current, [field]: value }));
        clearError(field);
      },
      error: errors[field],
    };
  }

  async function submit() {
    setFormError(null);
    const result = registrationSchema.safeParse(form);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      setFormError('Vérifiez les champs signalés');
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      await register(result.data, patenteUri);
      router.replace('/demande-envoyee');
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fieldErrors);
      setFormError(error instanceof ApiError ? error.message : 'Envoi impossible. Réessayez.');
      setLoading(false);
    }
  }

  const boutique = bind('boutiqueId');

  return (
    <Screen
      title="Créer un compte"
      subtitle="Réservé aux professionnels de la réparation"
      canGoBack
      padBottom
    >
      <Card title="Vos informations">
        <TextField label="Nom" autoComplete="family-name" {...bind('lastName')} />
        <TextField label="Prénom" autoComplete="given-name" {...bind('firstName')} />
        <TextField
          label="E-mail"
          placeholder="nom@exemple.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          {...bind('email')}
        />
        <TextField
          label="Numéro WhatsApp"
          prefix="+216"
          placeholder="22 333 444"
          keyboardType="number-pad"
          maxLength={11}
          {...bind('whatsapp')}
        />
      </Card>
      <Card title="Votre boutique">
        <TextField label="Nom de la boutique" {...bind('shopName')} />
        <TextField
          label="Adresse de la boutique"
          placeholder="Rue, ville, code postal"
          multiline
          {...bind('address')}
        />
        <BoutiquePicker
          value={boutique.value}
          onChange={boutique.onChangeText}
          error={boutique.error}
        />
        <PatentePicker
          uri={patenteUri}
          onChange={(uri) => {
            setPatenteUri(uri);
            clearError(PATENTE_FIELD);
          }}
          error={errors[PATENTE_FIELD]}
        />
      </Card>
      <FormError message={formError} />
      <Button title="Envoyer ma demande" onPress={submit} loading={loading} />
    </Screen>
  );
}
