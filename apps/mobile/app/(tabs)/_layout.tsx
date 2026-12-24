import { Tabs } from 'expo-router/js-tabs';
import { Text } from 'react-native';

// ネイティブタブ（expo-router/native-tabs）ではなく JS タブを使う。仕様（app-specs）上の指定はない。
// 骨格の仮アイコン（絵文字の React 要素）をそのまま表示でき、見た目も自前で調整できるため。
export default function TabsLayout() {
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
