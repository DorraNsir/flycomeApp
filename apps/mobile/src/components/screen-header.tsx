import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from './logo';
import { colors } from '@/lib/theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Shows a back arrow instead of the logo. */
  canGoBack?: boolean;
  logoLabel?: string;
}

export function ScreenHeader({ title, subtitle, canGoBack, logoLabel }: ScreenHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
      {canGoBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retour"
          hitSlop={12}
          onPress={() => router.back()}
          style={styles.back}
        >
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </Pressable>
      ) : (
        <Logo label={logoLabel} />
      )}
      <View>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 18, gap: 16, backgroundColor: colors.black },
  back: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blackSoft,
  },
  title: { fontSize: 24, fontWeight: '900', color: colors.white },
  subtitle: { marginTop: 2, fontSize: 14, color: colors.textOnDark },
});
