import type { TurnJudgment } from './schema';

export interface SttInput {
  audio: ArrayBuffer;
  mimeType: string;
}

export interface SttProvider {
  readonly providerName: string;
  transcribe(input: SttInput): Promise<string>;
}

export interface TurnJudgeInput {
  nodeKind: 'negotiation' | 'battle' | 'puzzle';
  nodeId: string;
  transcript: string;
  expectedIntents: readonly string[];
  requiredConditions: readonly string[];
  optionalConditions: readonly string[];
  expectedSlots?: Readonly<Record<string, readonly string[]>>;
}

export interface TurnJudgeProvider {
  readonly providerName: string;
  /** 戻り値は信用せず、呼び出し側で TurnJudgmentSchema とホワイトリストを検証する */
  judgeUtterance(input: TurnJudgeInput): Promise<TurnJudgment>;
}
