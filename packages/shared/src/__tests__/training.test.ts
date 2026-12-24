import { describe, expect, it } from 'vitest';
import {
  EPISODE_01,
  type Episode,
  type ModelPhrase,
  TRAINING_DIRECTIONS,
  TRAINING_ESCORT,
} from '../index';

const trainings: readonly Episode[] = [TRAINING_DIRECTIONS, TRAINING_ESCORT];
const [battle] = TRAINING_ESCORT.nodes;

describe('訓練依頼', () => {
  it('道案内は交渉2ターン、護衛戦は霧狼HP 5・予告 −1→−2', () => {
    expect(TRAINING_DIRECTIONS.nodes.map((node) => node.kind)).toEqual([
      'negotiation',
      'negotiation',
    ]);
    expect(TRAINING_DIRECTIONS.baseReward).toEqual({ exp: 15, gold: 10 });
    expect(battle.enemy.maxHp).toBe(5);
    expect(battle.enemy.telegraphs.map((telegraph) => telegraph.damage)).toEqual([1, 2]);
    expect(TRAINING_ESCORT.baseReward).toEqual({ exp: 20, gold: 10 });
  });

  it('nodeId が全話で重複せず、返答の参照先が replies にある', () => {
    const nodes = [EPISODE_01, ...trainings].flatMap((episode: Episode) => episode.nodes);
    expect(new Set(nodes.map((node) => node.nodeId)).size).toBe(nodes.length);
    for (const node of nodes) {
      if (node.kind !== 'negotiation') continue;
      for (const id of [...node.successReplyIds, node.retryReplyId]) {
        expect(node.replies).toHaveProperty(id);
      }
    }
  });

  it('全フレーズに Real-life Example がある', () => {
    const phrases: ModelPhrase[] = trainings.flatMap((episode) => [
      episode.polishPhrase,
      ...episode.nodes.flatMap((node) => [
        ...node.modelPhrases,
        ...(node.kind === 'battle' ? node.actions.flatMap((action) => action.phrases) : []),
      ]),
    ]);
    for (const { realLifeExample } of phrases) {
      expect(realLifeExample.en).not.toBe('');
      expect(realLifeExample.scene).not.toBe('');
      expect(realLifeExample.ja).not.toBe('');
    }
  });

  it('基本報酬の累計が Lv2 の 60 EXP を超える', () => {
    const total = [EPISODE_01, ...trainings].reduce(
      (sum, episode) => sum + episode.baseReward.exp,
      0,
    );
    expect(total).toBeGreaterThan(60);
  });

  it('攻撃では1ターンで決着せず被弾し、水回復の機会が生まれる', () => {
    for (const action of battle.actions) {
      expect(action.endsBattle).toBe(false);
      expect(action.critical?.enemyDamage ?? action.enemyDamage).toBeLessThan(battle.enemy.maxHp);
    }
    expect(battle.enemy.telegraphs[0].damage).toBeGreaterThan(0);
  });
});
