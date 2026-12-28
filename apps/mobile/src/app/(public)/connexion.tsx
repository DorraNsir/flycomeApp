import { type FieldErrors, loginSchema, toFieldErrors } from '@flycome/shared';
import { useRef, useState } from 'react';
import { StyleSheet, Text, type TextInputInstance } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { FormError } from '@/components/form-error';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';

export default function LoginScreen() {
  const { signIn } = useSession();
  const passwordInput = useRef<TextInputInstance>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (loading) return;
    setFormError(null);
    const result = loginSchema.safeParse({ identifier, password });
    setErrors(result.success ? {} : toFieldErrors(result.error));
    if (!result.success) return;

    setLoading(true);
    try {
      // The root layout then replaces this screen with the tabs.
      await signIn(result.data);
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Connexion impossible. Réessayez.');
      setLoading(false);
    }
  }

  return (
    <Screen title="Connexion" subtitle="Accédez à votre espace réparateur" canGoBack padBottom>
      <Card>
        <TextField
          label="Identifiant"
          placeholder="REP-0001"
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordInput.current?.focus()}
          value={identifier}
          onChangeText={setIdentifier}
          error={errors.identifier}
        />
        <TextField
          ref={passwordInput}
          label="Mot de passe"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          returnKeyType="go"
          onSubmitEditing={submit}
          value={password}
          onChangeText={setPassword}
          error={errors.password}
        />
        <FormError message={formError} />
        <Button title="Se connecter" onPress={submit} loading={loading} />
      </Card>
      <Text style={styles.help}>
        Vos identifiants vous sont envoyés par WhatsApp et e-mail après la validation de votre
        compte par Flycom.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  help: {
    paddingHorizontal: 8,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.textMuted,
  },
});
