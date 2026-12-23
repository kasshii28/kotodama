import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <Stack>
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'ギルド' }} />
        <Stack.Screen name="quest/[id]" options={{ title: 'クエスト' }} />
        <Stack.Screen
          name="sheets/shop"
          options={{ presentation: 'formSheet', title: 'ギルド売店' }}
        />
        <Stack.Screen
          name="sheets/settings"
          options={{ presentation: 'formSheet', title: '設定' }}
        />
        <Stack.Screen
          name="sheets/result"
          options={{ presentation: 'formSheet', title: 'クリア結果・磨き直し' }}
        />
      </Stack>
      <StatusBar style="dark" />
    </>
  );
}
