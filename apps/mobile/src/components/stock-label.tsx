import { StyleSheet, Text } from 'react-native';

import { useRepairer } from '@/lib/session';

/** Only an indication: the shop confirms by hand before any order (RG-01). */
export function StockLabel({ inStock }: { inStock: boolean }) {
  const shop = useRepairer()?.boutique.name;
  return (
    <Text style={[styles.label, inStock ? styles.available : styles.missing]}>
      {inStock ? `En stock à ${shop}` : `Épuisé à ${shop}`}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: { flexShrink: 1, fontSize: 13, fontWeight: '800' },
  available: { color: '#12693A' },
  missing: { color: '#A34700' },
});
