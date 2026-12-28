import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Logo } from '@/components/logo';
import { colors } from '@/lib/theme';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <View style={styles.intro}>
        <Logo />
        <Text style={styles.title} accessibilityRole="header">
          Toutes vos pièces.{'\n'}
          <Text style={styles.highlight}>Une seule app.</Text>
        </Text>
        <Text style={styles.text}>
          Commandez vos écrans, connecteurs et batteries, vérifiez la compatibilité, suivez vos
          livraisons et gérez votre boutique.
        </Text>
      </View>
      <View style={styles.actions}>
        <Button title="Créer un compte réparateur" onPress={() => router.push('/inscription')} />
        <Button
          title="J'ai déjà mes identifiants"
          variant="outline"
          onPress={() => router.push('/connexion')}
        />
        <Text style={styles.note}>Compte réservé aux professionnels · validation par Flycom</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.black },
  content: { flexGrow: 1, justifyContent: 'space-between', gap: 40, paddingHorizontal: 24 },
  intro: { gap: 20 },
  title: {
    marginTop: 12,
    fontSize: 33,
    lineHeight: 41,
    fontWeight: '900',
    color: colors.white,
  },
  highlight: { color: colors.yellow },
  text: { fontSize: 16, lineHeight: 24, color: colors.textOnDark },
  actions: { gap: 12 },
  note: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    color: colors.textOnDarkMuted,
  },
});
