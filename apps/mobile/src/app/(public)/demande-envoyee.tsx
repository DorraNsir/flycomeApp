import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { colors } from '@/lib/theme';

export default function RequestSentScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.message}>
        <View style={styles.icon}>
          <Ionicons name="checkmark" size={44} color={colors.black} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          Demande envoyée
        </Text>
        <Text style={styles.text}>
          Flycom vérifie votre demande. Vos identifiants arriveront par WhatsApp et par e-mail dès
          que votre compte sera validé.
        </Text>
      </View>
      <Button title="Retour à l'accueil" onPress={() => router.dismissTo('/')} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 24, backgroundColor: colors.black },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  icon: {
    width: 84,
    height: 84,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.yellow,
  },
  title: { fontSize: 27, fontWeight: '900', color: colors.white },
  text: { fontSize: 16, lineHeight: 24, textAlign: 'center', color: colors.textOnDark },
});
