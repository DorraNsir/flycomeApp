import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/lib/theme';

interface DataRowProps {
  label: string;
  value: string;
  /** For totals. */
  strong?: boolean;
}

export function DataRow({ label, value, strong }: DataRowProps) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, strong && styles.strong]}>{label}</Text>
      <Text style={[styles.value, strong && styles.strong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  label: { flexShrink: 1, fontSize: 14, color: colors.textMuted },
  value: { flex: 1, fontSize: 14, fontWeight: '700', textAlign: 'right', color: colors.text },
  strong: { fontSize: 17, fontWeight: '900', color: colors.text },
});
