import { EPISODE_01_SAMPLE } from '@kotodama/shared';
import { useRouter } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { Button, Card, Screen, textStyles } from '../../components/ui';

const FUTURE_NODES = ['訓練①', '訓練②', '分岐（渡し船／森の小道）', '遺跡の謎解き（Phase 2）'];

export default function Guild() {
  const router = useRouter();

  return (
    <Screen>
      <Text style={textStyles.body}>Lv 1 ・ EXP 0/60 ・ 20 G ・ 水 1/2</Text>
      <Button label="設定" onPress={() => router.push('/sheets/settings')} />
      <Button label="ギルド売店" onPress={() => router.push('/sheets/shop')} />

      <Text style={textStyles.label}>クエスト地図</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/quest/${EPISODE_01_SAMPLE.episodeId}`)}
      >
        <Card>
          <Text style={textStyles.title}>第1話『{EPISODE_01_SAMPLE.title}』</Text>
          <Text style={textStyles.label}>選択可 ▶</Text>
        </Card>
      </Pressable>

      {FUTURE_NODES.map((name) => (
        <Card key={name} dashed>
          <Text style={textStyles.label}>🔒 {name}（準備中）</Text>
        </Card>
      ))}
    </Screen>
  );
}
