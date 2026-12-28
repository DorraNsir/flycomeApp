import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from './card';
import { colors } from '@/lib/theme';

interface ComingSoonProps {
  icon: ComponentProps<typeof Ionicons>['name'];
  text: string;
}

/** Placeholder of a space that is not built yet. */
export function ComingSoon({ icon, text }: ComingSoonProps) {
  return (
    <Card>
      <View style={styles.content}>
        <Ionicons name={icon} size={36} color={colors.black} />
        <Text style={styles.title}>Bientôt disponible</Text>
        <Text style={styles.text}>{text}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: 8, paddingVertical: 20 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  text: { fontSize: 14, lineHeight: 20, textAlign: 'center', color: colors.textMuted },
});
