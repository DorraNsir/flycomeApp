import Ionicons from '@expo/vector-icons/Ionicons';
import { REPAIR_STATUS_LABELS, REPAIR_STATUSES, type RepairDetail } from '@flycome/shared';
import { StyleSheet, Text, View } from 'react-native';

import { formatDateTime } from '@/lib/format';
import { colors } from '@/lib/theme';

/** The steps of a repair (REP-15): done, current and to come. */
export function RepairTimeline({ repair }: { repair: RepairDetail }) {
  const current = REPAIR_STATUSES.indexOf(repair.status);
  return (
    <View>
      {REPAIR_STATUSES.map((status, index) => {
        const reached = index <= current;
        // The latest date: a repair can wait for a part more than once.
        const event = repair.events.findLast((other) => other.status === status);
        // Nothing to wait for when every part was already there.
        if (status === 'WAITING_PART' && index < current && !event) return null;
        const isLast = index === REPAIR_STATUSES.length - 1;
        return (
          <View key={status} style={styles.step}>
            <View style={styles.track}>
              <View
                style={[styles.dot, reached && styles.reached, index === current && styles.current]}
              >
                {reached && <Ionicons name="checkmark" size={14} color={colors.black} />}
              </View>
              {!isLast && <View style={[styles.line, index < current && styles.reached]} />}
            </View>
            <View style={styles.text}>
              <Text style={[styles.label, !reached && styles.upcoming]}>
                {REPAIR_STATUS_LABELS[status]}
              </Text>
              {reached && event && (
                <Text style={styles.date}>{formatDateTime(event.createdAt)}</Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', gap: 12 },
  track: { alignItems: 'center' },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.border,
  },
  reached: { backgroundColor: colors.yellow },
  current: { borderWidth: 2, borderColor: colors.black },
  line: { flex: 1, width: 3, minHeight: 16, backgroundColor: colors.border },
  text: { flex: 1, paddingTop: 2, paddingBottom: 16 },
  label: { fontSize: 15, fontWeight: '800', color: colors.text },
  upcoming: { fontWeight: '500', color: colors.textMuted },
  date: { marginTop: 1, fontSize: 13, color: colors.textMuted },
});
