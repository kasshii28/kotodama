import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Button, Card, Screen, textStyles } from '../../components/ui';

export default function Settings() {
  const router = useRouter();

  return (
    <Screen>
      <Card dashed>
        <Text style={textStyles.body}>
          音量・字幕・文字サイズ・2択モードの設定はここに実装します。
        </Text>
      </Card>
      <Button label="閉じる" onPress={() => router.back()} />
    </Screen>
  );
}
