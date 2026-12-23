import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Text } from 'react-native';
import { isOnboarded } from '../../components/session';

export default function TabsLayout() {
  if (!isOnboarded()) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'ギルド', tabBarIcon: () => <Text>🏰</Text> }} />
      <Tabs.Screen
        name="kotodama"
        options={{ title: '言霊帳', tabBarIcon: () => <Text>📖</Text> }}
      />
    </Tabs>
  );
}
