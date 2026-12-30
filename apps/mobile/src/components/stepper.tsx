import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '@/lib/theme';

interface StepperProps {
  /** What is counted, for screen readers. */
  label: string;
  value: number;
  min?: number;
  max: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export function Stepper({ label, value, min = 1, max, disabled = false, onChange }: StepperProps) {
  const button = (
    name: string,
    icon: ComponentProps<typeof Ionicons>['name'],
    next: number,
    isBlocked: boolean,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} ${label}`}
      accessibilityState={{ disabled: isBlocked }}
      disabled={isBlocked}
      hitSlop={6}
      onPress={() => onChange(next)}
      style={[styles.button, isBlocked && styles.blocked]}
    >
      <Ionicons name={icon} size={20} color={colors.black} />
    </Pressable>
  );
  return (
    <View style={styles.row}>
      {button('Moins', 'remove', value - 1, disabled || value <= min)}
      <Text style={styles.value} accessibilityLabel={`Quantité ${value}`}>
        {value}
      </Text>
      {button('Plus', 'add', value + 1, disabled || value >= max)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  button: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.small,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  blocked: { opacity: 0.35 },
  value: { minWidth: 32, fontSize: 17, fontWeight: '900', textAlign: 'center', color: colors.text },
});
