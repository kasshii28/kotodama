import {
  type NegotiationNode,
  type TurnJudgeProvider,
  type TurnJudgment,
  TurnJudgmentSchema,
} from '@kotodama/shared';

export interface ResolvedJudgment {
  matched: boolean;
  judgment: TurnJudgment;
}

/** 不一致・進行なしの安全側の判定 */
export function fallbackJudgment(node: NegotiationNode): TurnJudgment {
  return {
    intent: 'unknown',
    fulfilled_conditions: [],
    optional_conditions: [],
    naturalness_tier: 1,
    reply_id: node.retryReplyId,
    better_phrase_en: node.modelPhrases[0].en,
    tip_ja: 'お手本を参考に、もう一度伝えてみましょう。',
  };
}

const isSubset = (values: readonly string[], allowed: readonly string[]) =>
  values.every((value) => allowed.includes(value));

/** プロバイダの出力をスキーマとノードのホワイトリストで検証し、進行可否を確定する */
export async function resolveJudgment(
  provider: TurnJudgeProvider,
  node: NegotiationNode,
  transcript: string,
): Promise<ResolvedJudgment> {
  const rejected: ResolvedJudgment = { matched: false, judgment: fallbackJudgment(node) };

  let output: unknown;
  try {
    output = await provider.judgeUtterance({
      nodeKind: node.kind,
      nodeId: node.nodeId,
      transcript,
      expectedIntents: node.allowedIntents,
      requiredConditions: node.requiredConditions,
      optionalConditions: node.optionalConditions,
    });
  } catch (error) {
    // 発話内容がログに残らないよう、エラー名のみを記録する
    console.error('judge_provider_failed', error instanceof Error ? error.name : 'unknown');
    return rejected;
  }

  const parsed = TurnJudgmentSchema.safeParse(output);
  if (!parsed.success) return rejected;
  const judgment = parsed.data;

  const intentAllowed =
    judgment.intent === 'unknown' || node.allowedIntents.includes(judgment.intent);
  if (
    !intentAllowed ||
    !isSubset(judgment.fulfilled_conditions, node.requiredConditions) ||
    !isSubset(judgment.optional_conditions, node.optionalConditions) ||
    !Object.hasOwn(node.replies, judgment.reply_id)
  ) {
    return rejected;
  }

  const matched =
    node.allowedIntents.includes(judgment.intent) &&
    isSubset(node.requiredConditions, judgment.fulfilled_conditions);

  // 進行可否と返答台本が矛盾する場合も安全側に倒す
  if (matched !== node.successReplyIds.includes(judgment.reply_id)) return rejected;

  return { matched, judgment };
}
