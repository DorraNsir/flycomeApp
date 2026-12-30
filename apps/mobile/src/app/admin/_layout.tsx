import { Stack } from 'expo-router';

import { AdminSummaryProvider } from '@/lib/admin-summary';
import { ShopProvider } from '@/lib/shop';
import { colors } from '@/lib/theme';

export const unstable_settings = { anchor: '(tabs)' };

export default function AdminLayout() {
  return (
    <AdminSummaryProvider>
      <ShopProvider>
        <Stack
          screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.black } }}
        />
      </ShopProvider>
    </AdminSummaryProvider>
  );
}
