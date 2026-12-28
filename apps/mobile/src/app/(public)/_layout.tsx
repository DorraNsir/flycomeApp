import { Stack } from 'expo-router';

import { colors } from '@/lib/theme';

export default function PublicLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.black } }}>
      {/* The request is sent: going back to the filled form would make no sense. */}
      <Stack.Screen name="demande-envoyee" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
