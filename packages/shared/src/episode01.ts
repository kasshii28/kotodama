import type { BattleNode, Episode, ModelPhrase, NegotiationNode } from './scenario';

const phrase = (
  en: string,
  ja: string,
  example: string,
  scene: string,
  exampleJa: string,
): ModelPhrase => ({ en, ja, realLifeExample: { en: example, scene, ja: exampleJa } });

const canICross = phrase(
  'Can I cross the bridge?',
  '橋を渡ってもいいですか？',
  'Can I use this ticket?',
  '駅・施設',
  'この切符は使えますか？',
);
const mayWePass = phrase(
  'May we pass through here?',
  'ここを通ってもよろしいでしょうか？',
  'May I sit here?',
  '電車・カフェ',
  'ここに座ってもよろしいですか？',
);
const emergencyMedicine = phrase(
  "It's an emergency. We have medicine.",
  '緊急なんです。薬を持っています。',
  "It's an emergency. I need a doctor.",
  '病院・受付',
  '緊急です。医者が必要です。',
);
const peopleAreSick = phrase(
  'People are sick. We need to deliver this medicine.',
  '病人がいます。この薬を届ける必要があります。',
  "I'm not feeling well. I need some rest.",
  '職場・旅行先',
  '体調が悪いです。少し休む必要があります。',
);
const attackNow = phrase(
  'Attack it now!',
  '今すぐ攻撃しろ！',
  'Do it now, please!',
  '仕事・急ぎの対応',
  '今すぐお願いします！',
);
const attackIt = phrase('Attack it!', '攻撃しろ！', 'Try it!', '買い物・食事', '試してみて！');
const hitTheWolf = phrase(
  'Hit the wolf!',
  '狼をたたけ！',
  'Hit the button.',
  '機械の操作',
  'ボタンを押して。',
);
const fromTheSide = phrase(
  'Attack it from the side!',
  '横から攻撃しろ！',
  'Please enter from the side.',
  '施設の入口',
  '横からお入りください。',
);
const beforeItJumps = phrase(
  'Hit it now before it jumps!',
  '飛びかかる前に今たたけ！',
  "Let's go now before it rains.",
  '外出',
  '雨が降る前に今行きましょう。',
);
const watchOut = phrase(
  'Watch out!',
  '危ない！',
  'Watch out! There is a bike coming!',
  '街角・通行中',
  '危ない！自転車が来るよ！',
);
const stayBack = phrase(
  'Stay back!',
  '下がって！',
  'Stay back! The floor is wet.',
  '店舗・安全注意',
  '下がって！床が濡れています。',
);
const watchOutStayBack = phrase(
  'Watch out! Stay back!',
  '危ない！下がって！',
  'Watch out! There is a bike coming!',
  '街角・通行中',
  '危ない！自転車が来るよ！',
);
const protectCart = phrase(
  'Protect the cart!',
  '馬車を守れ！',
  'Please watch my bag for a minute.',
  '空港・カフェ',
  '少しの間、私の荷物を見ていてください。',
);
const keepMoving = phrase(
  'Keep moving, get across!',
  '止まらず渡り切れ！',
  'Please keep moving.',
  '混雑した通路',
  '立ち止まらず進んでください。',
);

const permissionNode: NegotiationNode = {
  nodeId: 'ep01-negotiation-1',
  kind: 'negotiation',
  npcName: '門番',
  npcLine: 'Stop right there! The bridge is closed for today.',
  missionJa: '橋を渡ってもいいか、丁寧に尋ねてみよう。',
  wordHints: ['Can I', 'cross', 'bridge'],
  allowedIntents: ['ask_permission'],
  requiredConditions: ['asks_to_pass'],
  optionalConditions: ['mentions_emergency_without_medicine'],
  replies: {
    gate_ask_reason: 'Hmm... I have strict orders. Why are you in such a hurry?',
    gate_ask_what_emergency: 'An emergency? What exactly are you carrying?',
    gate_retry: 'Say that again?',
  },
  successReplyIds: ['gate_ask_reason', 'gate_ask_what_emergency'],
  retryReplyId: 'gate_retry',
  modelPhrases: [canICross, mayWePass],
};

const emergencyNode: NegotiationNode = {
  nodeId: 'ep01-negotiation-2',
  kind: 'negotiation',
  npcName: '門番',
  npcLine: permissionNode.replies.gate_ask_reason as string,
  missionJa: '緊急事態であること、薬を運んでいることを伝えよう。',
  wordHints: ['emergency', 'medicine', 'village'],
  allowedIntents: ['explain_emergency'],
  requiredConditions: ['mentions_emergency_or_medicine'],
  optionalConditions: [],
  replies: {
    gate_open: "Medicine for the village? All right, I'll open the gate. Be careful in the mist!",
    gate_retry: 'Say that again?',
  },
  successReplyIds: ['gate_open'],
  retryReplyId: 'gate_retry',
  modelPhrases: [emergencyMedicine, peopleAreSick],
};

const wolfBattleNode: BattleNode = {
  nodeId: 'ep01-battle-1',
  kind: 'battle',
  partnerLine: {
    speaker: '相棒',
    en: 'A wolf! Tell me what to do!',
    ja: '狼だ！どうすればいい、指示をくれ！',
  },
  missionJa: '相棒に「攻撃」「回避」「馬車の護衛」のいずれかを英語で指示しよう！',
  wordHints: ['Watch out!', 'Attack', 'Protect', 'cart'],
  enemy: {
    name: '霧狼',
    maxHp: 2,
    telegraph: { ja: '次の行動後に突進 −1', damage: 1 },
  },
  actions: [
    {
      intent: 'command_attack',
      effect: 'attack',
      enemyDamage: 2,
      critical: { condition: 'specifies_how_or_timing', enemyDamage: 3 },
      endsBattle: true,
      phrases: [attackNow, attackIt, hitTheWolf, fromTheSide, beforeItJumps],
    },
    {
      intent: 'command_evade',
      effect: 'evade',
      enemyDamage: 0,
      // 回避の直後に仲間の自動牽制で撃退する（追加の判定ターンなし）
      endsBattle: true,
      phrases: [watchOut, stayBack, watchOutStayBack],
    },
    {
      intent: 'command_protect_or_escape',
      effect: 'escape',
      enemyDamage: 0,
      endsBattle: true,
      phrases: [protectCart, keepMoving],
    },
  ],
  retryLine: { speaker: '相棒', en: 'Say that again?', ja: 'もう一度言ってくれ！' },
  modelPhrases: [attackNow, watchOutStayBack],
};

export const EPISODE_01 = {
  episodeId: 'ep01',
  title: '霧の橋と最後の薬便',
  intro: {
    narrationJa:
      '麓の村へ最後の薬を運ぶ馬車が、霧の橋で止められた。日が落ちれば道は完全に閉ざされる。',
    line: {
      speaker: '門番',
      en: permissionNode.npcLine,
      ja: 'そこまでだ！橋は本日封鎖されている。',
    },
  },
  nodes: [permissionNode, emergencyNode, wolfBattleNode],
  clearLine: {
    speaker: '相棒',
    en: 'We made it across! Nice call!',
    ja: '渡り切ったぞ！ナイス判断だ！',
  },
  polishPhrase: emergencyMedicine,
  baseReward: { exp: 30, gold: 20 },
} satisfies Episode;
