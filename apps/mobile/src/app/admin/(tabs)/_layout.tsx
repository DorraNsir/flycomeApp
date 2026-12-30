import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Blink } from '@/components/blink';
import { useAdminSummary } from '@/lib/admin-summary';
import { useSession } from '@/lib/session';
import { useShop } from '@/lib/shop';
import { colors } from '@/lib/theme';

// Without it, the router does not open the first tab after login.
export const unstable_settings = { anchor: 'demandes' };

interface BadgeIconProps {
  name: ComponentProps<typeof Ionicons>['name'];
  focused: boolean;
  size: number;
  count?: number;
  blinks?: boolean;
}

function BadgeIcon({ name, focused, size, count = 0, blinks = false }: BadgeIconProps) {
  return (
    <View>
      <Ionicons name={name} color={focused ? colors.yellow : colors.textOnDarkMuted} size={size} />
      {count > 0 && (
        <Blink active={blinks} style={styles.badge}>
          <Text style={styles.count}>{count > 99 ? '99+' : count}</Text>
        </Blink>
      )}
    </View>
  );
}

export default function AdminTabsLayout() {
  const { account } = useSession();
  const { summary, unseen } = useAdminSummary();
  const { checks, orders } = useShop();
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
        name="demandes"
        options={{
          title: 'Demandes',
          tabBarIcon: (props) => (
            <BadgeIcon {...props} name="help-circle" count={checks} blinks={checks > 0} />
          ),
        }}
      />
      <Tabs.Screen
        name="commandes"
        options={{
          title: 'Commandes',
          tabBarIcon: (props) => <BadgeIcon {...props} name="receipt" count={orders} />,
        }}
      />
      {/* Approvals and credit are for the super admin only (BOU-13). */}
      <Tabs.Protected guard={account?.role === 'SUPER_ADMIN'}>
        <Tabs.Screen
          name="clients"
          options={{
            title: 'Clients',
            // Blinks until the new sign-ups are opened, and stays until they are decided.
            tabBarIcon: (props) => (
              <BadgeIcon {...props} name="people" count={summary?.pending} blinks={unseen > 0} />
            ),
          }}
        />
      </Tabs.Protected>
      <Tabs.Screen
        name="compte"
        options={{
          title: 'Compte',
          tabBarIcon: (props) => <BadgeIcon {...props} name="person-circle" />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -5,
    left: 16,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.error,
  },
  count: { fontSize: 11, fontWeight: '800', color: colors.white },
});
