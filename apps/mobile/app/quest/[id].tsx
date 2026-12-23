import { calcIntegerScale, EPISODE_01_SAMPLE, PIXEL_ART_SPEC } from '@kotodama/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PixelRatio, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Button, Card, Screen, textStyles } from '../../components/ui';

const PADDING = 16;

export default function Quest() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();

  if (id !== EPISODE_01_SAMPLE.episodeId) {
    return (
      <Screen>
        <Text style={textStyles.body}>このクエストはまだ収録されていません。</Text>
      </Screen>
    );
  }

  const node = EPISODE_01_SAMPLE.nodes[0];
  const { width: baseWidth, height: baseHeight } = PIXEL_ART_SPEC.background;

  // 物理ピクセルで整数倍にし、ドットのにじみを防ぐ
  const ratio = PixelRatio.get();
  const available = (width - PADDING * 2) * ratio;
  const scale = Math.max(1, calcIntegerScale(available, (available * baseHeight) / baseWidth));
  const unit = scale / ratio;

  return (
    <Screen>
      <Text style={textStyles.title}>第1話『{EPISODE_01_SAMPLE.title}』</Text>

      <View style={[styles.stage, { width: baseWidth * unit, height: baseHeight * unit }]}>
        <Text style={textStyles.label}>
          舞台 {baseWidth}×{baseHeight}（×{scale}）
        </Text>
      </View>

      <Card>
        <Text style={textStyles.label}>{node.npcName}</Text>
        <Text style={textStyles.body}>“{node.npcLine}”</Text>
      </Card>
      <Card>
        <Text style={textStyles.label}>ミッション</Text>
        <Text style={textStyles.body}>{node.missionJa}</Text>
      </Card>

      <Button
        label="クリアして結果シートへ（仮）"
        variant="fill"
        onPress={() => router.push('/sheets/result')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eeeeee',
  },
});
