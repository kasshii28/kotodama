import type { TurnJudgeProvider } from '@kotodama/shared';

const NEGATION = /\b(don['’]?t|not|never|no)\b|n['’]t\b/i;
const KEYWORDS = /\b(emergency|medicine|sick)\b/i;

/** 開発・テスト用の固定判定。実際の言語理解は行わない。 */
export const stubJudgeProvider: TurnJudgeProvider = {
  providerName: 'stub',
  async judgeUtterance({ transcript, expectedIntents, requiredConditions }) {
    const matched = KEYWORDS.test(transcript) && !NEGATION.test(transcript);
    return {
      intent: matched ? (expectedIntents[0] ?? 'unknown') : 'unknown',
      fulfilled_conditions: matched ? [...requiredConditions] : [],
      optional_conditions: [],
      naturalness_tier: matched ? 2 : 1,
      reply_id: matched ? 'gate_open' : 'gate_retry',
      better_phrase_en: "It's an emergency. We have medicine.",
      tip_ja: matched ? '理由が伝わりました。' : '緊急であることや薬のことを伝えましょう。',
    };
  },
};
