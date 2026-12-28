import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius } from '@/lib/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  /** `outline` is for dark backgrounds, `light` for light ones. */
  variant?: 'primary' | 'outline' | 'light';
  loading?: boolean;
}

export function Button({ title, onPress, variant = 'primary', loading = false }: ButtonProps) {
  const color = variant === 'outline' ? colors.white : colors.black;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        (pressed || loading) && styles.dimmed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={[styles.title, { color }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    borderRadius: radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primary: { backgroundColor: colors.yellow },
  outline: { borderWidth: 1, borderColor: colors.borderDark },
  light: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  dimmed: { opacity: 0.7 },
  title: { fontSize: 16, fontWeight: '800' },
});
