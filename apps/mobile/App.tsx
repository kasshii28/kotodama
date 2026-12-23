import { calcIntegerScale, EPISODE_01_SAMPLE, PIXEL_ART_SPEC } from '@kotodama/shared';
import { StatusBar } from 'expo-status-bar';
import { PixelRatio, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

const PADDING = 16;
const GRID_STEP = PIXEL_ART_SPEC.icon.width;

export default function App() {
  const { width } = useWindowDimensions();
  const node = EPISODE_01_SAMPLE.nodes[0];
  const { width: baseWidth, height: baseHeight } = PIXEL_ART_SPEC.background;

  // 物理ピクセルで整数倍にし、ドットのにじみを防ぐ
  const ratio = PixelRatio.get();
  const available = (width - PADDING * 2) * ratio;
  const scale = Math.max(1, calcIntegerScale(available, (available * baseHeight) / baseWidth));
  const unit = scale / ratio;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>第1話『{EPISODE_01_SAMPLE.title}』</Text>

      <View style={[styles.stage, { width: baseWidth * unit, height: baseHeight * unit }]}>
        {Array.from({ length: baseWidth / GRID_STEP - 1 }, (_, i) => (
          <View
            // biome-ignore lint/suspicious/noArrayIndexKey: 固定本数の格子線で、並び替えや挿入がない
            key={`v${i}`}
            style={[
              styles.gridLine,
              { left: (i + 1) * GRID_STEP * unit, top: 0, bottom: 0, width: 1 },
            ]}
          />
        ))}
        {Array.from({ length: baseHeight / GRID_STEP - 1 }, (_, i) => (
          <View
            // biome-ignore lint/suspicious/noArrayIndexKey: 固定本数の格子線で、並び替えや挿入がない
            key={`h${i}`}
            style={[
              styles.gridLine,
              { top: (i + 1) * GRID_STEP * unit, left: 0, right: 0, height: 1 },
            ]}
          />
        ))}
        <Text style={styles.stageLabel}>
          {baseWidth}×{baseHeight}（×{scale}）
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>{node.npcName}</Text>
        <Text style={styles.npcLine}>“{node.npcLine}”</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>ミッション</Text>
        <Text style={styles.body}>{node.missionJa}</Text>
      </View>

      {node.modelPhrases.map((phrase, index) => (
        <View key={phrase.en} style={styles.card}>
          <Text style={styles.label}>お手本 {index === 0 ? 'A' : 'B'}</Text>
          <Text style={styles.body}>{phrase.en}</Text>
          <Text style={styles.sub}>{phrase.ja}</Text>
          <Text style={styles.label}>Real-life Example（{phrase.realLifeExample.scene}）</Text>
          <Text style={styles.body}>{phrase.realLifeExample.en}</Text>
          <Text style={styles.sub}>{phrase.realLifeExample.ja}</Text>
        </View>
      ))}

      <StatusBar style="light" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1b1f2a' },
  content: { padding: PADDING, paddingTop: 64, gap: 12 },
  title: { color: '#f4e9c1', fontSize: 20, fontWeight: 'bold' },
  stage: { alignSelf: 'center', backgroundColor: '#3a4466', justifyContent: 'flex-end' },
  gridLine: { position: 'absolute', backgroundColor: '#5a6988' },
  stageLabel: { color: '#ffffff', fontSize: 12, padding: 4 },
  card: { backgroundColor: '#262b44', padding: 12, gap: 4 },
  label: { color: '#8b9bb4', fontSize: 12 },
  npcLine: { color: '#ffffff', fontSize: 18 },
  body: { color: '#ffffff', fontSize: 16 },
  sub: { color: '#c0cbdc', fontSize: 14 },
});
