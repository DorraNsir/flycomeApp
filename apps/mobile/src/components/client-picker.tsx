import type { Client } from '@flycome/shared';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from './button';
import { FieldError, TextField } from './text-field';
import { useSession } from '@/lib/session';
import { colors, radius } from '@/lib/theme';
import { errorMessage } from '@/lib/use-focus-query';

const SEARCH_DELAY_MS = 300;

interface ClientPickerProps {
  value: Client | null;
  onChange: (client: Client | null) => void;
  error?: string;
}

/** Finds a client already saved by the repairer. */
export function ClientPicker({ value, onChange, error }: ClientPickerProps) {
  const { client: api } = useSession();
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Client[] | null>(null);
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const found = await api.get<Client[]>(`/clients?search=${encodeURIComponent(search)}`);
        if (!active) return;
        setResults(found);
        setProblem(undefined);
      } catch (failure) {
        if (active) setProblem(errorMessage(failure));
      }
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [api, search]);

  if (value) {
    return (
      <View style={styles.group}>
        <View style={[styles.client, styles.selected]}>
          <Text style={styles.name}>
            {value.firstName} {value.lastName}
          </Text>
          <Text style={styles.phone}>+216 {value.phone}</Text>
        </View>
        <Button title="Changer de client" variant="light" onPress={() => onChange(null)} />
      </View>
    );
  }

  return (
    <View style={styles.group}>
      <TextField
        label="Rechercher"
        placeholder="Nom ou téléphone"
        autoCorrect={false}
        value={search}
        onChangeText={setSearch}
        error={problem ?? error}
      />
      {results === null && !problem && <ActivityIndicator color={colors.black} />}
      {results?.length === 0 && <Text style={styles.phone}>Aucun client trouvé.</Text>}
      {results?.map((client) => (
        <Pressable
          key={client.id}
          accessibilityRole="button"
          onPress={() => onChange(client)}
          style={({ pressed }) => [styles.client, pressed && styles.selected]}
        >
          <Text style={styles.name}>
            {client.firstName} {client.lastName}
          </Text>
          <Text style={styles.phone}>+216 {client.phone}</Text>
        </Pressable>
      ))}
      {problem && <FieldError message="Modifiez la recherche pour réessayer." />}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  client: {
    padding: 12,
    borderRadius: radius.small,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  selected: { borderColor: colors.black },
  name: { fontSize: 15, fontWeight: '800', color: colors.text },
  phone: { fontSize: 14, color: colors.textMuted },
});
