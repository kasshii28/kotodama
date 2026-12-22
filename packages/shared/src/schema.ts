import { z } from 'zod';

export const TRANSCRIPT_MAX_LENGTH = 300;
export const ID_MAX_LENGTH = 64;

/** AI 判定結果（app-specs/04 3）。勝敗や数値の増減は含めず、言語理解のみを表す。 */
export const TurnJudgmentSchema = z
  .object({
    intent: z.string(),
    fulfilled_conditions: z.array(z.string()),
    optional_conditions: z.array(z.string()),
    extracted_slots: z.record(z.string(), z.string()).optional(),
    naturalness_tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    reply_id: z.string(),
    better_phrase_en: z.string(),
    tip_ja: z.string(),
  })
  .strict();

export type TurnJudgment = z.infer<typeof TurnJudgmentSchema>;

export const JudgeTurnRequestSchema = z
  .object({
    nodeId: z.string().min(1).max(ID_MAX_LENGTH),
    transcript: z.string().trim().min(1).max(TRANSCRIPT_MAX_LENGTH),
    attemptId: z.string().min(1).max(ID_MAX_LENGTH),
  })
  .strict();

export type JudgeTurnRequest = z.infer<typeof JudgeTurnRequestSchema>;

/** サーバーが確定して返す判定レスポンス */
export interface JudgeTurnResponse {
  attemptId: string;
  nodeId: string;
  matched: boolean;
  trustDelta: 0 | 1;
  judgment: TurnJudgment;
}
