import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, type ScrollViewProps, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from './screen-header';
import { colors } from '@/lib/theme';

interface ScreenProps {
  title: string;
  subtitle?: string;
  /** Shows a back arrow instead of the logo. */
  canGoBack?: boolean;
  logoLabel?: string;
  /** Set on screens without a tab bar, to keep the content above the system buttons. */
  padBottom?: boolean;
  refreshControl?: ScrollViewProps['refreshControl'];
  children: ReactNode;
}

/** Black header on a light, scrollable page: the layout of every screen of the prototype. */
export function Screen({
  title,
  subtitle,
  canGoBack,
  logoLabel,
  padBottom,
  refreshControl,
  children,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.page} behavior="padding">
      <ScreenHeader title={title} subtitle={subtitle} canGoBack={canGoBack} logoLabel={logoLabel} />
      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 24 + (padBottom ? insets.bottom : 0) },
        ]}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.black },
  body: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 16 },
});
