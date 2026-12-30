import { type CatalogModel, searchModels } from '@flycome/shared';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from './card';
import { TextField } from './text-field';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';

const MAX_RESULTS = 12;
const MIN_LENGTH = 2;
/** From this length, a search without result is reported once the repairer stops typing. */
const MIN_REPORTED = 3;
const REPORT_DELAY_MS = 1500;

interface ModelSearchProps {
  label: string;
  /** Null while loading. */
  models: CatalogModel[] | null;
  onSelect: (model: CatalogModel) => void;
}

/** Finds a model from the usual abbreviations (REP-25) and reports unknown ones (REP-30). */
export function ModelSearch({ label, models, onSelect }: ModelSearchProps) {
  const { client } = useSession();
  const [typed, setTyped] = useState('');
  const [reported, setReported] = useState<string | null>(null);
  const results = useMemo(() => searchModels(models ?? [], typed), [models, typed]);

  const query = typed.trim();
  const isSearching = query.length >= MIN_LENGTH;
  const missing = models && results.length === 0 && query.length >= MIN_REPORTED ? query : null;

  useEffect(() => {
    if (!missing) return;
    const timer = setTimeout(() => {
      client.post('/catalog/missing-models', { query: missing.slice(0, 60) }).then(
        () => setReported(missing),
        // Not worth an error: the next search reports it again.
        () => undefined,
      );
    }, REPORT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [client, missing]);

  return (
    <Card>
      <TextField
        label={label}
        placeholder="opa17, saa12, red9, iph 8+…"
        autoCapitalize="none"
        autoCorrect={false}
        value={typed}
        onChangeText={setTyped}
      />
      {isSearching && !models && <ActivityIndicator color={colors.black} />}
      {isSearching && models && (
        <View>
          {results.slice(0, MAX_RESULTS).map((model) => (
            <Pressable
              key={model.id}
              accessibilityRole="button"
              onPress={() => onSelect(model)}
              style={({ pressed }) => [styles.result, pressed && styles.pressed]}
            >
              <Text style={styles.name}>
                {model.brand} {model.name}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
          {results.length > MAX_RESULTS && (
            <Text style={styles.note}>
              {results.length - MAX_RESULTS} autres modèles. Précisez votre recherche.
            </Text>
          )}
          {results.length === 0 && (
            <Text style={styles.note} accessibilityLiveRegion="polite">
              {missing !== null && missing === reported
                ? 'Modèle introuvable. Il a été signalé à Flycom.'
                : 'Aucun modèle trouvé.'}
            </Text>
          )}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  result: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pressed: { opacity: 0.6 },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  note: { paddingVertical: 10, fontSize: 14, color: colors.textMuted },
});
