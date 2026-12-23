import { describe, expect, it } from 'vitest';
import {
  calcIntegerScale,
  JudgeTurnRequestSchema,
  TRANSCRIPT_MAX_LENGTH,
  TurnJudgmentSchema,
} from '../index';

const judgment = {
  intent: 'explain_emergency',
  fulfilled_conditions: ['mentions_emergency_or_medicine'],
  optional_conditions: [],
  naturalness_tier: 2,
  reply_id: 'gate_open',
  better_phrase_en: "It's an emergency. We have medicine.",
  tip_ja: '短く理由を伝えられています。',
};

const request = {
  nodeId: 'ep01-negotiation-1',
  transcript: ' We have medicine. ',
  attemptId: 'a1',
};

describe('TurnJudgmentSchema', () => {
  it('正常な判定結果を受け付ける', () => {
    expect(TurnJudgmentSchema.parse(judgment)).toEqual(judgment);
  });

  it('余剰キーを拒否する', () => {
    expect(TurnJudgmentSchema.safeParse({ ...judgment, damage: 3 }).success).toBe(false);
  });

  it.each([0, 4, 1.5])('naturalness_tier=%s を拒否する', (tier) => {
    expect(TurnJudgmentSchema.safeParse({ ...judgment, naturalness_tier: tier }).success).toBe(
      false,
    );
  });
});

describe('JudgeTurnRequestSchema', () => {
  it('transcript の前後の空白を除去する', () => {
    expect(JudgeTurnRequestSchema.parse(request).transcript).toBe('We have medicine.');
  });

  it.each(['', '   ', 'a'.repeat(TRANSCRIPT_MAX_LENGTH + 1)])(
    '不正な長さの transcript を拒否する',
    (transcript) => {
      expect(JudgeTurnRequestSchema.safeParse({ ...request, transcript }).success).toBe(false);
    },
  );

  it('余剰キーを拒否する', () => {
    expect(JudgeTurnRequestSchema.safeParse({ ...request, gold: 100 }).success).toBe(false);
  });
});

describe('calcIntegerScale', () => {
  it('幅と高さの小さい方で整数倍率を切り捨てる', () => {
    expect(calcIntegerScale(1170, 720)).toBe(7);
    expect(calcIntegerScale(1600, 300)).toBe(3);
    expect(calcIntegerScale(160, 96)).toBe(1);
  });

  it('収まらない場合や不正な入力では 0 を返す', () => {
    expect(calcIntegerScale(159, 96)).toBe(0);
    expect(calcIntegerScale(-160, 96)).toBe(0);
    expect(calcIntegerScale(Number.NaN, 96)).toBe(0);
  });
});
