import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Button, Card, Screen, textStyles } from '../../components/ui';

export default function Result() {
  const router = useRouter();

  return (
    <Screen>
      <Text style={textStyles.title}>クエスト達成！</Text>
      <Card dashed>
        <Text style={textStyles.body}>磨き直しボーナス（任意）はここに実装します。</Text>
      </Card>
      <Card dashed>
        <Text style={textStyles.body}>クリア報酬と習得フレーズはここに実装します。</Text>
      </Card>
      <Button label="ギルドへ戻る" variant="fill" onPress={() => router.dismissTo('/(tabs)')} />
    </Screen>
  );
}
