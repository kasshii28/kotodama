/** 第1話の素材を再利用する訓練依頼2件（app-specs/03 4章） */
import { EPISODE_01 } from './episode01';
import { phrase } from './phrase';
import type { BattleNode, Episode, NegotiationNode } from './scenario';

const whichWay = phrase(
  'Which way should we go?',
  'どちらの道を行けばいいですか？',
  'Which way should I go for the station?',
  '街角・道案内',
  '駅へはどちらの道を行けばいいですか？',
);
const tellUsTheWay = phrase(
  'Could you tell us the way to the village?',
  '村への道を教えていただけますか？',
  'Could you tell me the way to the museum?',
  '旅行先',
  '博物館への道を教えていただけますか？',
);
const isItFar = phrase(
  'Is it far from here?',
  'ここから遠いですか？',
  'Is the hotel far from here?',
  '旅行先',
  'ホテルはここから遠いですか？',
);
const howLong = phrase(
  'How long does it take to get there?',
  'そこまでどのくらいかかりますか？',
  'How long does it take to get to the airport?',
  '駅・バス停',
  '空港までどのくらいかかりますか？',
);

const directionNode: NegotiationNode = {
  nodeId: 'tr01-negotiation-1',
  kind: 'negotiation',
  npcName: '門番',
  npcLine: 'You look lost. Can I help you?',
  missionJa: '村へ行くには、どの道を行けばいいか尋ねてみよう。',
  wordHints: ['Which way', 'go', 'village'],
  allowedIntents: ['ask_direction'],
  requiredConditions: ['asks_the_way'],
  optionalConditions: [],
  replies: {
    gate_give_direction: 'To the village? Cross the bridge and take the left road.',
    gate_retry: 'Say that again?',
  },
  successReplyIds: ['gate_give_direction'],
  retryReplyId: 'gate_retry',
  modelPhrases: [whichWay, tellUsTheWay],
};

const distanceNode: NegotiationNode = {
  nodeId: 'tr01-negotiation-2',
  kind: 'negotiation',
  npcName: '門番',
  npcLine: directionNode.replies.gate_give_direction as string,
  missionJa: '村までの距離か、かかる時間を尋ねてみよう。',
  wordHints: ['far', 'How long', 'take'],
  allowedIntents: ['ask_distance'],
  requiredConditions: ['asks_distance_or_time'],
  optionalConditions: [],
  replies: {
    gate_give_distance: "It's about twenty minutes on foot. Look for the red roof.",
    gate_retry: 'Say that again?',
  },
  successReplyIds: ['gate_give_distance'],
  retryReplyId: 'gate_retry',
  modelPhrases: [isItFar, howLong],
};

export const TRAINING_DIRECTIONS = {
  episodeId: 'tr01',
  title: '霧の道案内',
  intro: {
    narrationJa: '村への届け物を頼まれた。霧で道が見えないので、検問所で道を確かめよう。',
    line: { speaker: '相棒', en: "Let's ask the guard.", ja: '門番に聞いてみよう。' },
  },
  nodes: [directionNode, distanceNode],
  clearLine: { speaker: '相棒', en: 'Great, now we know the way!', ja: 'よし、道が分かったぞ！' },
  polishPhrase: whichWay,
  baseReward: { exp: 15, gold: 10 },
} satisfies Episode;

const firstBattle = EPISODE_01.nodes[2];
const [attack, evade] = firstBattle.actions;

const escortBattleNode: BattleNode = {
  nodeId: 'tr02-battle-1',
  kind: 'battle',
  partnerLine: {
    speaker: '相棒',
    en: "The wolf is back! What's our plan?",
    ja: '狼がまた来た！どうする？',
  },
  missionJa: '相棒に「攻撃」か「回避」を英語で指示して、馬車を守り抜こう！',
  wordHints: ['Attack', 'Watch out!', 'side'],
  enemy: {
    name: firstBattle.enemy.name,
    maxHp: 5,
    telegraphs: [
      { ja: '次の行動後に突進 −1', damage: 1 },
      { ja: '次の行動後に強襲 −2', damage: 2 },
    ],
  },
  // 護衛・突破の別解は1ターンで終わるため置かない。敵HPを0にするまで続く
  actions: [
    { ...attack, endsBattle: false },
    { ...evade, endsBattle: false },
  ],
  retryLine: firstBattle.retryLine,
  modelPhrases: firstBattle.modelPhrases,
};

export const TRAINING_ESCORT = {
  episodeId: 'tr02',
  title: '霧の橋の夜間護衛',
  intro: {
    narrationJa: '夜の霧の橋を渡る馬車の護衛を引き受けた。霧狼は前よりも手ごわい。',
    line: escortBattleNode.partnerLine,
  },
  nodes: [escortBattleNode],
  clearLine: { speaker: '相棒', en: 'The cart is safe. Good job!', ja: '馬車は無事だ。お見事！' },
  polishPhrase: attack.phrases[3] ?? attack.phrases[0],
  baseReward: { exp: 20, gold: 10 },
} satisfies Episode;
