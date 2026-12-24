import { describe, expect, it } from 'vitest';
import { EPISODE_01, type ModelPhrase, type ScenarioNode } from '../index';

const nodes: readonly ScenarioNode[] = EPISODE_01.nodes;
const phrases: ModelPhrase[] = nodes.flatMap((node) => [
  ...node.modelPhrases,
  ...(node.kind === 'battle' ? node.actions.flatMap((action) => action.phrases) : []),
]);

describe('EPISODE_01', () => {
  it('交渉2ターンと戦闘1ターンで構成される', () => {
    expect(nodes.map((node) => node.kind)).toEqual(['negotiation', 'negotiation', 'battle']);
    expect(new Set(nodes.map((node) => node.nodeId)).size).toBe(nodes.length);
  });

  it('返答の参照先がすべて replies にある', () => {
    for (const node of nodes) {
      if (node.kind !== 'negotiation') continue;
      for (const id of [...node.successReplyIds, node.retryReplyId]) {
        expect(node.replies).toHaveProperty(id);
      }
    }
  });

  it('全フレーズに Real-life Example がある', () => {
    for (const { realLifeExample } of [...phrases, EPISODE_01.polishPhrase]) {
      expect(realLifeExample.en).not.toBe('');
      expect(realLifeExample.scene).not.toBe('');
      expect(realLifeExample.ja).not.toBe('');
    }
  });

  it('会心攻撃は通常攻撃より強く、どの攻撃も霧狼を倒し切る', () => {
    const [attack] = EPISODE_01.nodes[2].actions;
    expect(attack.enemyDamage).toBeGreaterThanOrEqual(EPISODE_01.nodes[2].enemy.maxHp);
    expect(attack.critical?.enemyDamage).toBeGreaterThan(attack.enemyDamage);
  });
});
