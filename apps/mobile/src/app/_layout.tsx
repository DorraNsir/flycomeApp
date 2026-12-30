import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SessionProvider, useSession } from '@/lib/session';
import { colors } from '@/lib/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="light" />
      <RootNavigator />
    </SessionProvider>
  );
}

function RootNavigator() {
  const { isLoading, account } = useSession();

  useEffect(() => {
    if (!isLoading) SplashScreen.hide();
  }, [isLoading]);

  if (isLoading) return null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.black } }}>
      <Stack.Protected guard={account?.role === 'REPAIRER'}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="reparations" />
        <Stack.Screen name="catalogue" />
        <Stack.Screen name="panier" />
        <Stack.Screen name="commandes" />
      </Stack.Protected>
      <Stack.Protected guard={account !== null && account.role !== 'REPAIRER'}>
        <Stack.Screen name="admin" />
      </Stack.Protected>
      <Stack.Protected guard={account === null}>
        <Stack.Screen name="(public)" />
      </Stack.Protected>
    </Stack>
  );
}
