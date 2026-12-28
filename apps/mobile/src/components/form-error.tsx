import { StyleSheet, Text } from 'react-native';

import { colors, radius } from '@/lib/theme';

/** Error about the whole form, shown next to the submit button. */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Text style={styles.error} accessibilityRole="alert">
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  error: {
    padding: 12,
    borderRadius: radius.small,
    backgroundColor: colors.errorBackground,
    color: colors.error,
    fontSize: 14,
    fontWeight: '600',
  },
});
