/**
 * 実用語彙率の判定（app-specs/01 2章 原則2）
 *
 * 実用語 = NGSL 1.2 に載っている語（活用形を含む）。
 * リストは `packages/shared/vocabulary/` の公式ファイルを使い、手で語を足さない。
 */
import type { Episode, ModelPhrase } from './scenario';

/** これを下回る話は不採用（目標は 0.9） */
export const MIN_PRACTICAL_WORD_RATE = 0.8;

/** NGSL の CSV（1行 = 見出し語と活用形）を語の集合にする。`#` で始まる行は説明 */
export const parseWordList = (csv: string): Set<string> =>
  new Set(
    csv
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter((line) => !line.startsWith('#'))
      .flatMap((line) => line.split(','))
      .map((word) => word.trim().toLowerCase())
      .filter((word) => word !== ''),
  );

/** 短縮形を分けて数える（it's → it, is） */
const expandContractions = (text: string): string =>
  text
    .replace(/\bcan't\b/g, 'can not')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\blet's\b/g, 'let us')
    .replace(/n't\b/g, ' not')
    .replace(/'re\b/g, ' are')
    .replace(/'m\b/g, ' am')
    .replace(/'ve\b/g, ' have')
    .replace(/'ll\b/g, ' will')
    .replace(/'s\b/g, ' is');

/** 学習対象英文: お手本2択・戦闘の別解・磨き直し表現（NPC のセリフは含めない） */
const learningPhrases = (episode: Episode): ModelPhrase[] => [
  episode.polishPhrase,
  ...episode.nodes.flatMap((node) => [
    ...node.modelPhrases,
    ...(node.kind === 'battle' ? node.actions.flatMap((action) => action.phrases) : []),
  ]),
];

/** 小文字化した異なり語 */
export const distinctWords = (episode: Episode): string[] => {
  const text = learningPhrases(episode)
    .map((phrase) => phrase.en)
    .join(' ')
    .toLowerCase()
    .replaceAll('’', "'");
  return [...new Set(expandContractions(text).match(/[a-z]+/g) ?? [])];
};

export const unlistedWords = (episode: Episode, wordList: ReadonlySet<string>): string[] =>
  distinctWords(episode).filter((word) => !wordList.has(word));

export const practicalWordRate = (episode: Episode, wordList: ReadonlySet<string>): number => {
  const total = distinctWords(episode).length;
  if (total === 0) return 0;
  return (total - unlistedWords(episode, wordList).length) / total;
};
