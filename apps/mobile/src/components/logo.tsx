import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/lib/theme';

export function Logo({ label = 'PRO' }: { label?: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`Flycom ${label}`}>
      <View style={styles.mark}>
        <Text style={styles.letter}>F</Text>
      </View>
      <View>
        <Text style={styles.name}>Flycom</Text>
        <Text style={styles.label}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-5deg' }],
  },
  letter: { fontSize: 20, fontWeight: '900', color: colors.black },
  name: { fontSize: 22, lineHeight: 25, fontWeight: '900', color: colors.white },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: colors.yellow },
});
