import Slider from '@react-native-community/slider';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen, textStyles } from '../../components/ui';
import { useSettings } from '../../lib/useSettings';

function VolumeRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  // ドラッグ中は表示だけを追従させ、保存（onChange）は指を離したときに行う。
  const [draft, setDraft] = useState<number | null>(null);
  const sliding = useRef(false);
  const commit = (next: number) => {
    setDraft(null);
    onChange(next);
  };

  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={1}
        step={0.05}
        value={value}
        onSlidingStart={() => {
          sliding.current = true;
        }}
        onValueChange={(next) => {
          // VoiceOver の増減操作は完了イベントが来ないため、その場で保存する。
          if (sliding.current) {
            setDraft(next);
          } else {
            commit(next);
          }
        }}
        onSlidingComplete={(next) => {
          sliding.current = false;
          commit(next);
        }}
        accessibilityLabel={label}
      />
      <Text style={styles.value}>{Math.round((draft ?? value) * 100)}%</Text>
    </View>
  );
}

function ChoiceRow<T extends string>({
  label,
  options,
  value,
  onSelect,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.block}>
      <Text style={textStyles.label}>{label}</Text>
      <View style={styles.choices}>
        {options.map((option) => (
          <View key={option.value} style={styles.choice}>
            <Button
              label={option.label}
              variant={value === option.value ? 'fill' : 'outline'}
              onPress={() => onSelect(option.value)}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

export default function Settings() {
  const router = useRouter();
  const settings = useSettings();

  return (
    <Screen>
      <Card>
        <Text style={textStyles.label}>サウンド設定（個別）</Text>
        <VolumeRow
          label="ボイス音量"
          value={settings.voiceVolume}
          onChange={settings.setVoiceVolume}
        />
        <VolumeRow label="効果音音量" value={settings.seVolume} onChange={settings.setSeVolume} />
      </Card>

      <Card>
        <ChoiceRow
          label="字幕表示"
          value={settings.subtitleMode}
          onSelect={settings.setSubtitleMode}
          options={[
            { value: 'en_ja', label: '英語＋日本語' },
            { value: 'en_only', label: '英語のみ' },
          ]}
        />
        <ChoiceRow
          label="文字サイズ"
          value={settings.textSize}
          onSelect={settings.setTextSize}
          options={[
            { value: 'normal', label: '標準' },
            { value: 'large', label: '拡大' },
          ]}
        />
        <View style={styles.block}>
          <Button
            label={`聞き取り＆2択進行モード：${settings.silentChoiceMode ? 'ON' : 'OFF'}`}
            variant={settings.silentChoiceMode ? 'fill' : 'outline'}
            onPress={() => settings.setSilentChoiceMode(!settings.silentChoiceMode)}
          />
          <Text style={textStyles.label}>声を出せない場所向け。耳と目と2択で進めます</Text>
        </View>
      </Card>

      <Button label="閉じる" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowLabel: { color: '#222222', fontSize: 14, width: 88 },
  slider: { flex: 1 },
  value: { color: '#222222', fontSize: 13, width: 40, textAlign: 'right' },
  choices: { flexDirection: 'row', gap: 8 },
  choice: { flex: 1 },
});
