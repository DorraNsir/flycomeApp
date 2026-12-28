import { REPAIR_STATUS_LABELS, type RepairStatus } from '@flycome/shared';
import { StyleSheet, Text } from 'react-native';

import { colors } from '@/lib/theme';

const TONES: Record<RepairStatus, { backgroundColor: string; color: string }> = {
  RECEIVED: { backgroundColor: '#ECECE6', color: colors.text },
  DIAGNOSIS: { backgroundColor: '#ECECE6', color: colors.text },
  QUOTE_ACCEPTED: { backgroundColor: '#FFF3BF', color: '#6B5200' },
  WAITING_PART: { backgroundColor: '#FFE3CC', color: '#8A3D00' },
  IN_REPAIR: { backgroundColor: '#FFF3BF', color: '#6B5200' },
  READY: { backgroundColor: colors.successBackground, color: '#12693A' },
  DELIVERED: { backgroundColor: colors.black, color: colors.yellow },
};

export function StatusBadge({ status }: { status: RepairStatus }) {
  return <Text style={[styles.badge, TONES[status]]}>{REPAIR_STATUS_LABELS[status]}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: '800',
  },
});
