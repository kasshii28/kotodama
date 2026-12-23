import { EPISODE_01_SAMPLE } from '@kotodama/shared';
import { Text } from 'react-native';
import { Card, Screen, textStyles } from '../../components/ui';

export default function KotodamaBook() {
  const phrase = EPISODE_01_SAMPLE.nodes[0].modelPhrases[0];

  return (
    <Screen>
      <Text style={textStyles.label}>装備スロット</Text>
      {['スロット1', 'スロット2'].map((slot) => (
        <Card key={slot} dashed>
          <Text style={textStyles.label}>{slot}（空き）</Text>
        </Card>
      ))}

      <Text style={textStyles.label}>言霊</Text>
      <Card>
        <Text style={textStyles.body}>{phrase.en}</Text>
        <Text style={textStyles.label}>{phrase.ja}</Text>
      </Card>

      <Card dashed>
        <Text style={textStyles.label}>Real-life Example（{phrase.realLifeExample.scene}）</Text>
        <Text style={textStyles.body}>{phrase.realLifeExample.en}</Text>
        <Text style={textStyles.label}>{phrase.realLifeExample.ja}</Text>
      </Card>
    </Screen>
  );
}
