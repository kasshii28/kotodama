import {
  EPISODE_01,
  JudgeTurnRequestSchema,
  type JudgeTurnResponse,
  type NegotiationNode,
  type TurnJudgeProvider,
} from '@kotodama/shared';
import { Hono } from 'hono';
import { resolveJudgment } from './judge';
import { stubJudgeProvider } from './stubProvider';

const nodes = new Map<string, NegotiationNode>(
  // 戦闘ノードの判定は後続の API 実装（#6）で扱う
  EPISODE_01.nodes.filter((node) => node.kind === 'negotiation').map((node) => [node.nodeId, node]),
);

export function createApp(judgeProvider: TurnJudgeProvider = stubJudgeProvider) {
  const app = new Hono();

  app.get('/health', (c) => c.json({ ok: true, service: 'kotodama-api' }));

  app.post('/turns/judge', async (c) => {
    const body: unknown = await c.req.json().catch(() => undefined);
    const request = JudgeTurnRequestSchema.safeParse(body);
    if (!request.success) {
      return c.json({ error: 'invalid_request' }, 400);
    }

    const { nodeId, transcript, attemptId } = request.data;
    const node = nodes.get(nodeId);
    if (!node) {
      return c.json({ error: 'unknown_node' }, 404);
    }

    const { matched, judgment } = await resolveJudgment(judgeProvider, node, transcript);
    const response: JudgeTurnResponse = {
      attemptId,
      nodeId,
      matched,
      trustDelta: matched ? 1 : 0,
      judgment,
    };
    return c.json(response);
  });

  return app;
}
