import type { CartItemStatus, OrderStatus } from '@flycome/shared';
import { StyleSheet, Text } from 'react-native';

import { colors } from '@/lib/theme';

const TONES = {
  neutral: { backgroundColor: '#ECECE6', color: colors.text },
  waiting: { backgroundColor: '#FFF3BF', color: '#6B5200' },
  good: { backgroundColor: colors.successBackground, color: '#12693A' },
  bad: { backgroundColor: colors.errorBackground, color: colors.error },
};

export const CART_TONES: Record<CartItemStatus, keyof typeof TONES> = {
  CHECKING: 'waiting',
  AVAILABLE: 'good',
  UNAVAILABLE: 'bad',
  EXPIRED: 'neutral',
};
export const ORDER_TONES: Record<OrderStatus, keyof typeof TONES> = {
  PENDING: 'waiting',
  VALIDATED: 'good',
};

export function Tag({ label, tone }: { label: string; tone: keyof typeof TONES }) {
  return <Text style={[styles.tag, TONES[tone]]}>{label}</Text>;
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: '800',
  },
});
