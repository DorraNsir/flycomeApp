import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import { colors } from '@/lib/theme';

// Without it, the router does not open the first tab after login.
export const unstable_settings = { anchor: 'reparation' };

function tabIcon(name: ComponentProps<typeof Ionicons>['name']) {
  return function TabIcon({ focused, size }: { focused: boolean; size: number }) {
    return (
      <Ionicons name={name} color={focused ? colors.yellow : colors.textOnDarkMuted} size={size} />
    );
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.yellow,
        tabBarInactiveTintColor: colors.textOnDarkMuted,
        tabBarStyle: { backgroundColor: colors.black, borderTopColor: colors.blackSoft },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="reparation"
        options={{ title: 'Réparation', tabBarIcon: tabIcon('construct') }}
      />
      <Tabs.Screen name="flycom" options={{ title: 'Flycom', tabBarIcon: tabIcon('cart') }} />
      <Tabs.Screen name="plus" options={{ title: 'Plus', tabBarIcon: tabIcon('grid') }} />
    </Tabs>
  );
}
