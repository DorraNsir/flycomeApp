import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/components/load-error';
import { ModelSearch } from '@/components/model-search';
import { Screen } from '@/components/screen';
import { useRepairer } from '@/lib/session';
import { colors, radius } from '@/lib/theme';
import { useCatalogModels } from '@/lib/use-catalog-models';

const TILES: {
  title: string;
  note: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  href: Href;
}[] = [
  {
    title: 'Écrans LCD',
    note: 'Par marque et modèle',
    icon: 'phone-portrait',
    href: '/catalogue/marques',
  },
  {
    title: 'Accessoires',
    note: 'Câbles, chargeurs, écouteurs…',
    icon: 'headset',
    href: '/catalogue/accessoires',
  },
  {
    title: 'Compatibilités',
    note: 'Même écran, même batterie',
    icon: 'git-compare',
    href: '/catalogue/compatibilites',
  },
];

export default function FlycomScreen() {
  const router = useRouter();
  const account = useRepairer();
  const { data: models, error, refresh } = useCatalogModels();
  return (
    <Screen title="Flycom" subtitle={account ? `Boutique de ${account.boutique.name}` : undefined}>
      {error && <LoadError message={error} onRetry={refresh} />}
      <ModelSearch
        label="Chercher une pièce par modèle"
        models={models}
        onSelect={({ id }) => router.push({ pathname: '/catalogue/modeles/[id]', params: { id } })}
      />
      <View style={styles.grid}>
        {TILES.map(({ title, note, icon, href }) => (
          <Pressable
            key={title}
            accessibilityRole="button"
            onPress={() => router.push(href)}
            style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
          >
            <Ionicons name={icon} size={26} color={colors.black} />
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.note}>{note}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
    minHeight: 120,
    gap: 4,
    padding: 16,
    borderRadius: radius.large,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  pressed: { opacity: 0.7 },
  title: { marginTop: 6, fontSize: 16, fontWeight: '800', color: colors.text },
  note: { fontSize: 13, color: colors.textMuted },
});
