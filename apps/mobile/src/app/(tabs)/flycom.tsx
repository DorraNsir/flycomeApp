import Ionicons from '@expo/vector-icons/Ionicons';
import type { Cart } from '@flycome/shared';
import { type Href, useRouter } from 'expo-router';
import { type ComponentProps, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/components/load-error';
import { ModelSearch } from '@/components/model-search';
import { Screen } from '@/components/screen';
import { useRepairer, useSession } from '@/lib/session';
import { colors, radius } from '@/lib/theme';
import { useCatalogModels } from '@/lib/use-catalog-models';
import { useFocusQuery } from '@/lib/use-focus-query';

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
  {
    title: 'Mes commandes',
    note: 'Suivi et détails',
    icon: 'receipt',
    href: '/commandes',
  },
];

export default function FlycomScreen() {
  const router = useRouter();
  const account = useRepairer();
  const { client } = useSession();
  const { data: models, error, refresh } = useCatalogModels();
  const loadCart = useCallback(() => client.get<Cart>('/cart'), [client]);
  const { data: cart } = useFocusQuery(loadCart);
  const available = cart?.items.filter((item) => item.status === 'AVAILABLE').length ?? 0;
  return (
    <Screen title="Flycom" subtitle={account ? `Boutique de ${account.boutique.name}` : undefined}>
      {error && <LoadError message={error} onRetry={refresh} />}
      <ModelSearch
        label="Chercher une pièce par modèle"
        models={models}
        onSelect={({ id }) => router.push({ pathname: '/catalogue/modeles/[id]', params: { id } })}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/panier')}
        style={({ pressed }) => [styles.cart, pressed && styles.pressed]}
      >
        <Ionicons name="cart" size={28} color={colors.black} />
        <View>
          <Text style={styles.cartTitle}>Panier</Text>
          <Text style={styles.cartNote}>
            {!cart
              ? ' '
              : cart.items.length === 0
                ? 'Vide'
                : `${cart.items.length} ligne${cart.items.length > 1 ? 's' : ''} · ${available} disponible${available > 1 ? 's' : ''}`}
          </Text>
        </View>
      </Pressable>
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
  cart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: radius.large,
    backgroundColor: colors.yellow,
  },
  cartTitle: { fontSize: 18, fontWeight: '900', color: colors.black },
  cartNote: { marginTop: 2, fontSize: 14, color: '#4D3F00' },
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
