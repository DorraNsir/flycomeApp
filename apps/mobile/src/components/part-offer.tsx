import { formatMoney, type PartOffer } from '@flycome/shared';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from './button';
import { StockLabel } from './stock-label';
import { colors } from '@/lib/theme';

/** One offer for a model: quality, frame, color, price, stock and other models (REP-27). */
export function PartOfferRow({ offer }: { offer: PartOffer }) {
  const router = useRouter();
  const details = [
    offer.hasFrame === null ? null : offer.hasFrame ? 'Avec châssis' : 'Sans châssis',
    offer.color,
    offer.reference,
  ].filter((detail) => detail !== null);
  return (
    <View style={styles.offer}>
      <View style={styles.line}>
        <Text style={styles.quality}>{offer.quality ?? 'Standard'}</Text>
        <Text style={styles.price}>{formatMoney(offer.price)}</Text>
      </View>
      <Text style={styles.text}>{details.join(' · ')}</Text>
      <StockLabel inStock={offer.inStock} />
      {offer.compatible.length > 0 && (
        <Text style={styles.text}>
          Compatible aussi : {offer.compatible.map(({ name }) => name).join(', ')}
        </Text>
      )}
      <Button
        title="Ajouter au panier"
        variant="light"
        onPress={() => router.push({ pathname: '/panier/piece', params: { productId: offer.id } })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  offer: { gap: 4, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  quality: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.text },
  price: { fontSize: 16, fontWeight: '900', color: colors.text },
  text: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
});
