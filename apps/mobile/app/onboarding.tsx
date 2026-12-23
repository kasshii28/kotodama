import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { completeOnboarding } from '../components/session';
import { Button, Card, Screen, textStyles } from '../components/ui';

function Check({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={onToggle}>
      <Card>
        <Text style={textStyles.body}>
          {checked ? '☑' : '☐'} {label}
        </Text>
      </Card>
    </Pressable>
  );
}

export default function Onboarding() {
  const router = useRouter();
  const [isAdult, setIsAdult] = useState(false);
  const [agreesToAi, setAgreesToAi] = useState(false);
  const ready = isAdult && agreesToAi;

  const start = () => {
    completeOnboarding();
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Screen>
        <View style={styles.titleBox}>
          <Text style={textStyles.title}>Kotodama</Text>
        </View>
        <Text style={textStyles.label}>ご利用の前に確認してください</Text>
        <Check label="私は18歳以上です" checked={isAdult} onToggle={() => setIsAdult((v) => !v)} />
        <Check
          label="AI判定のための音声の外部送信に同意します（録音は保存されません）"
          checked={agreesToAi}
          onToggle={() => setAgreesToAi((v) => !v)}
        />
        <Text style={textStyles.label}>
          ゲストのデータは、アプリを削除したり端末を変えたりすると失われます。
        </Text>
        <Button label="ゲストではじめる" variant="fill" disabled={!ready} onPress={start} />
        <Button label="Appleでサインイン（仮）" disabled={!ready} onPress={start} />
      </Screen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fafafa' },
  titleBox: {
    height: 180,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#aaaaaa',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
