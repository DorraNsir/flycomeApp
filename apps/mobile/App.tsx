import { HEALTH_PATH } from '@flycome/shared';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

const apiUrl = process.env.EXPO_PUBLIC_API_URL;

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Flycome</Text>
      <Text>The mobile application is running.</Text>
      <Text>
        API health: {apiUrl ? `${apiUrl}${HEALTH_PATH}` : 'EXPO_PUBLIC_API_URL is not set'}
      </Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});
