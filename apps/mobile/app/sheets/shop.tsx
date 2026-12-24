import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Button, Card, Screen, textStyles } from '../../components/ui';

export default function Shop() {
  const router = useRouter();

  return (
    <Screen>
      <Card dashed>
        <Text style={textStyles.body}>水の購入はここに実装します。</Text>
      </Card>
      <Button label="閉じる" onPress={() => router.back()} />
    </Screen>
  );
}
