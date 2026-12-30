import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Blink } from '@/components/blink';
import { useAdminSummary } from '@/lib/admin-summary';
import { colors } from '@/lib/theme';

// Without it, the router does not open the first tab after login.
export const unstable_settings = { anchor: 'clients' };

interface IconProps {
  focused: boolean;
  size: number;
}

const iconColor = (focused: boolean) => (focused ? colors.yellow : colors.textOnDarkMuted);

/** The badge blinks until the new sign-ups are opened, and stays until they are decided. */
function ClientsIcon({ focused, size }: IconProps) {
  const { summary, unseen } = useAdminSummary();
  return (
    <View>
      <Ionicons name="people" color={iconColor(focused)} size={size} />
      {summary && summary.pending > 0 && (
        <Blink active={unseen > 0} style={styles.badge}>
          <Text style={styles.count}>{summary.pending > 99 ? '99+' : summary.pending}</Text>
        </Blink>
      )}
    </View>
  );
}

export default function AdminTabsLayout() {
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
        name="clients"
        options={{ title: 'Clients', tabBarIcon: (props) => <ClientsIcon {...props} /> }}
      />
      <Tabs.Screen
        name="compte"
        options={{
          title: 'Compte',
          tabBarIcon: ({ focused, size }: IconProps) => (
            <Ionicons name="person-circle" color={iconColor(focused)} size={size} />
          ),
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
