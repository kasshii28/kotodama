import type { TurnJudgeProvider } from '@kotodama/shared';

const NEGATION = /\b(don['’]?t|not|never|no)\b|n['’]t\b/i;

const STUB_NODES = {
  ask_permission: {
    keywords: /\b(can|may|could)\b.*\b(cross|pass)\b/i,
    successReplyId: 'gate_ask_reason',
    phrase: 'Can I cross the bridge?',
    okJa: '通りたいことが伝わりました。',
    retryJa: '橋を渡ってもいいか尋ねてみましょう。',
  },
  explain_emergency: {
    keywords: /\b(emergency|medicine|sick)\b/i,
    successReplyId: 'gate_open',
    phrase: "It's an emergency. We have medicine.",
    okJa: '理由が伝わりました。',
    retryJa: '緊急であることや薬のことを伝えましょう。',
  },
};

/** 開発・テスト用の固定判定。実際の言語理解は行わない。 */
export const stubJudgeProvider: TurnJudgeProvider = {
  providerName: 'stub',
  async judgeUtterance({ transcript, expectedIntents, requiredConditions }) {
    const intent = expectedIntents[0] === 'ask_permission' ? 'ask_permission' : 'explain_emergency';
    const node = STUB_NODES[intent];
    const matched = node.keywords.test(transcript) && !NEGATION.test(transcript);
    return {
      intent: matched ? intent : 'unknown',
      fulfilled_conditions: matched ? [...requiredConditions] : [],
      optional_conditions: [],
      naturalness_tier: matched ? 2 : 1,
      reply_id: matched ? node.successReplyId : 'gate_retry',
      better_phrase_en: node.phrase,
      tip_ja: matched ? node.okJa : node.retryJa,
    };
  },
};
