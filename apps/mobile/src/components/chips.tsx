import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/lib/theme';

interface ChipsProps<Value extends string> {
  options: { value: Value; label: string }[];
  selected: Value[];
  onPress: (value: Value) => void;
  /** Several options can be selected. The parent decides what a press does. */
  multiple?: boolean;
}

export function Chips<Value extends string>(props: ChipsProps<Value>) {
  const { options, selected, onPress, multiple = false } = props;
  return (
    <View style={styles.options} accessibilityRole={multiple ? undefined : 'radiogroup'}>
      {options.map(({ value, label }) => {
        const checked = selected.includes(value);
        return (
          <Pressable
            key={value}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityState={{ checked }}
            onPress={() => onPress(value)}
            style={[styles.option, checked && styles.checked]}
          >
            <Text style={[styles.label, checked && styles.checkedLabel]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  checked: { borderColor: colors.black, backgroundColor: colors.black },
  label: { fontSize: 15, fontWeight: '700', color: colors.text },
  checkedLabel: { color: colors.yellow },
});
