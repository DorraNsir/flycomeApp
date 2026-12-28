import { type Ref, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from 'react-native';

import { colors, radius } from '@/lib/theme';

interface TextFieldProps extends TextInputProps {
  ref?: Ref<TextInputInstance>;
  label: string;
  error?: string;
  prefix?: string;
}

export function TextField({ label, error, prefix, style, ...input }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focused && styles.focused, error != null && styles.invalid]}>
        {prefix && <Text style={styles.prefix}>{prefix}</Text>}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textOnDarkMuted}
          {...input}
          style={[styles.input, style]}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
      <FieldError message={error} />
    </View>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Text style={styles.error} accessibilityLiveRegion="polite">
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.small,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
  },
  focused: { borderColor: colors.black },
  invalid: { borderColor: colors.error },
  prefix: { fontSize: 16, fontWeight: '700', color: colors.textMuted, marginRight: 8 },
  input: { flex: 1, minHeight: 50, paddingVertical: 12, fontSize: 16, color: colors.text },
  error: { fontSize: 13, color: colors.error },
});
