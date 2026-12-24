/** シナリオ台本の型（app-specs/02 2、app-specs/03） */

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

export interface Line {
  speaker: string;
  en: string;
  ja: string;
}

interface NodeBase {
  nodeId: string;
  missionJa: string;
  wordHints: readonly string[];
  /** 画面下部に出すお手本2択 */
  modelPhrases: readonly [ModelPhrase, ModelPhrase];
}

export interface NegotiationNode extends NodeBase {
  kind: 'negotiation';
  npcName: string;
  npcLine: string;
  allowedIntents: readonly string[];
  requiredConditions: readonly string[];
  optionalConditions: readonly string[];
  /** reply_id → 返答の英文 */
  replies: Readonly<Record<string, string>>;
  /** 進行成功として扱う reply_id。先頭が通常の返答 */
  successReplyIds: readonly [string, ...string[]];
  retryReplyId: string;
}

export interface BattleAction {
  intent: string;
  /** attack: 敵HPを減らす / evade: 予告攻撃を無効化 / escape: 護衛・突破で決着 */
  effect: 'attack' | 'evade' | 'escape';
  enemyDamage: number;
  critical?: { condition: string; enemyDamage: number };
  /** 敵HPが残っていても、この行動で戦闘が終わるか（敵HPが0なら常に終わる） */
  endsBattle: boolean;
  phrases: readonly [ModelPhrase, ...ModelPhrase[]];
}

export interface Telegraph {
  ja: string;
  damage: number;
}

export interface BattleNode extends NodeBase {
  kind: 'battle';
  partnerLine: Line;
  enemy: {
    name: string;
    maxHp: number;
    /** ターン順の予告攻撃。末尾まで進んだら先頭に戻る */
    telegraphs: readonly [Telegraph, ...Telegraph[]];
  };
  actions: readonly [BattleAction, ...BattleAction[]];
  /** 沈黙・意図不明のときの促し。被弾しない */
  retryLine: Line;
}

export type ScenarioNode = NegotiationNode | BattleNode;

export interface Episode {
  episodeId: string;
  title: string;
  intro: { narrationJa: string; line: Line };
  nodes: readonly [ScenarioNode, ...ScenarioNode[]];
  clearLine: Line;
  /** 任意1回の磨き直しで発話するベスト表現 */
  polishPhrase: ModelPhrase;
  baseReward: { exp: number; gold: number };
}
