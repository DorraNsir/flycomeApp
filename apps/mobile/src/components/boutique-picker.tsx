import type { Boutique } from '@flycome/shared';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button } from './button';
import { Chips } from './chips';
import { FieldError } from './text-field';
import { fetchBoutiques } from '@/lib/api';
import { colors } from '@/lib/theme';

interface BoutiquePickerProps {
  value: string;
  onChange: (boutiqueId: string) => void;
  error?: string;
}

export function BoutiquePicker({ value, onChange, error }: BoutiquePickerProps) {
  const [boutiques, setBoutiques] = useState<Boutique[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    fetchBoutiques().then(setBoutiques, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  function retry() {
    setFailed(false);
    load();
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>Boutique Flycom la plus proche</Text>
      {boutiques ? (
        <Chips
          options={boutiques.map(({ id, name }) => ({ value: id, label: name }))}
          selected={[value]}
          onPress={onChange}
        />
      ) : failed ? (
        <>
          <FieldError message="Impossible de charger les boutiques" />
          <Button title="Réessayer" variant="light" onPress={retry} />
        </>
      ) : (
        <ActivityIndicator color={colors.black} />
      )}
      <FieldError message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
});
