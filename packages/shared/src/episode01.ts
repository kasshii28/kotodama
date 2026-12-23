export interface RealLifeExample {
  en: string;
  scene: string;
  ja: string;
}

export interface ModelPhrase {
  en: string;
  ja: string;
  realLifeExample: RealLifeExample;
}

export interface NegotiationNode {
  nodeId: string;
  kind: 'negotiation';
  npcName: string;
  npcLine: string;
  missionJa: string;
  wordHints: readonly string[];
  allowedIntents: readonly string[];
  requiredConditions: readonly string[];
  optionalConditions: readonly string[];
  replies: Readonly<Record<string, string>>;
  successReplyId: string;
  retryReplyId: string;
  modelPhrases: readonly [ModelPhrase, ModelPhrase];
}

export interface EpisodeSample {
  episodeId: string;
  title: string;
  nodes: readonly [NegotiationNode, ...NegotiationNode[]];
}

export const EPISODE_01_SAMPLE: EpisodeSample = {
  episodeId: 'ep01',
  title: '霧の橋と最後の薬便',
  nodes: [
    {
      nodeId: 'ep01-negotiation-1',
      kind: 'negotiation',
      npcName: '門番',
      npcLine: 'Why are you here?',
      missionJa: '薬を届けると伝えよう',
      wordHints: ['emergency', 'medicine', 'village'],
      allowedIntents: ['explain_emergency'],
      requiredConditions: ['mentions_emergency_or_medicine'],
      optionalConditions: [],
      replies: {
        gate_open:
          "Medicine for the village? All right, I'll open the gate. Be careful in the mist!",
        gate_retry: 'Say that again?',
      },
      successReplyId: 'gate_open',
      retryReplyId: 'gate_retry',
      modelPhrases: [
        {
          en: "It's an emergency. We have medicine.",
          ja: '緊急なんです。薬を持っています。',
          realLifeExample: {
            en: "It's an emergency. I need a doctor.",
            scene: '病院・受付',
            ja: '緊急です。医者が必要です。',
          },
        },
        {
          en: 'People are sick. We need to deliver this medicine.',
          ja: '病人がいます。この薬を届ける必要があります。',
          realLifeExample: {
            en: "I'm not feeling well. I need some rest.",
            scene: '職場・旅行先',
            ja: '体調が悪いです。少し休む必要があります。',
          },
        },
      ],
    },
  ],
};
