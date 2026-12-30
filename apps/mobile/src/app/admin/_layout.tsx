import { Stack } from 'expo-router';

import { AdminSummaryProvider } from '@/lib/admin-summary';
import { colors } from '@/lib/theme';

export const unstable_settings = { anchor: '(tabs)' };

export default function AdminLayout() {
  return (
    <AdminSummaryProvider>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.black } }}
      />
    </AdminSummaryProvider>
  );
}
