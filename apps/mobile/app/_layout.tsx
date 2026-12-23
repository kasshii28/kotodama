import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useIsOnboarded } from '../components/session';

export default function RootLayout() {
  const onboarded = useIsOnboarded();

  return (
    <>
      <Stack>
        <Stack.Protected guard={!onboarded} redirectTo="(tabs)">
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
        {/* ディープリンクでも同意前に入れないよう、画面を追加するときはこの中に置く。 */}
        <Stack.Protected guard={onboarded} redirectTo="onboarding">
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
        </Stack.Protected>
      </Stack>
      <StatusBar style="dark" />
    </>
  );
}
