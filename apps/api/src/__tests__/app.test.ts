import type { TurnJudgeProvider, TurnJudgment } from '@kotodama/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import app, { createApp } from '../index';

const validBody = {
  nodeId: 'ep01-negotiation-2',
  transcript: "It's an emergency. We have medicine.",
  attemptId: 'attempt-1',
};

const validJudgment: TurnJudgment = {
  intent: 'explain_emergency',
  fulfilled_conditions: ['mentions_emergency_or_medicine'],
  optional_conditions: [],
  naturalness_tier: 2,
  reply_id: 'gate_open',
  better_phrase_en: "It's an emergency. We have medicine.",
  tip_ja: 'ok',
};

const post = (target: ReturnType<typeof createApp>, body: unknown) =>
  target.request('/turns/judge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const providerReturning = (output: unknown): TurnJudgeProvider => ({
  providerName: 'test',
  judgeUtterance: async () => output as TurnJudgment,
});

const rejected = {
  matched: false,
  trustDelta: 0,
  judgment: { intent: 'unknown', reply_id: 'gate_retry' },
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GET /health', () => {
  it('サービス名を返す', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, service: 'kotodama-api' });
  });
});

describe('POST /turns/judge', () => {
  it('意図が伝われば進行する', async () => {
    const res = await post(app, validBody);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      attemptId: 'attempt-1',
      matched: true,
      trustDelta: 1,
      judgment: { intent: 'explain_emergency', reply_id: 'gate_open' },
    });
  });

  it('通行許可のノードは許可を求めれば進行する', async () => {
    const res = await post(app, {
      ...validBody,
      nodeId: 'ep01-negotiation-1',
      transcript: 'Can I cross the bridge?',
    });
    expect(await res.json()).toMatchObject({
      matched: true,
      judgment: { intent: 'ask_permission', reply_id: 'gate_ask_reason' },
    });
  });

  it('戦闘ノードはまだ判定対象外で 404', async () => {
    expect((await post(app, { ...validBody, nodeId: 'ep01-battle-1' })).status).toBe(404);
  });

  it.each(['{', '', { ...validBody, transcript: '  ' }, { ...validBody, extra: true }])(
    '不正なリクエスト %j は 400',
    async (body) => {
      expect((await post(app, body)).status).toBe(400);
    },
  );

  it('未知の nodeId は 404', async () => {
    expect((await post(app, { ...validBody, nodeId: 'nope' })).status).toBe(404);
  });

  it.each([
    "We don't have medicine.",
    'We don’t have medicine.',
    'It is not an emergency.',
    "It isn't an emergency.",
  ])('否定文 %s は進行しない', async (transcript) => {
    const res = await post(app, { ...validBody, transcript });
    expect(await res.json()).toMatchObject(rejected);
  });

  it.each([
    ['未許可の reply_id', { ...validJudgment, reply_id: 'hacked' }],
    ['プロトタイプ由来の reply_id', { ...validJudgment, reply_id: 'toString' }],
    ['未許可の intent', { ...validJudgment, intent: 'open_gate_now' }],
    ['未許可の条件', { ...validJudgment, fulfilled_conditions: ['x'] }],
    ['未許可の任意条件', { ...validJudgment, optional_conditions: ['x'] }],
    ['必須条件不足と成功返答の矛盾', { ...validJudgment, fulfilled_conditions: [] }],
    ['余剰キー', { ...validJudgment, gold: 999 }],
  ])('%s は安全側に倒す', async (_label, output) => {
    const res = await post(createApp(providerReturning(output)), validBody);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject(rejected);
  });

  it('プロバイダが失敗しても進行させない', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const failing: TurnJudgeProvider = {
      providerName: 'test',
      judgeUtterance: async () => {
        throw new Error('timeout');
      },
    };
    const res = await post(createApp(failing), validBody);
    expect(await res.json()).toMatchObject(rejected);
  });
});
