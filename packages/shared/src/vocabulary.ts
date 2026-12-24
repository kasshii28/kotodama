/**
 * 実用語彙率の判定（app-specs/01 2章 原則2）
 *
 * 実用語 = 現代の日常・旅行・仕事の会話でそのまま使える英単語。
 * 架空語・呪文・固有名詞・古語と、ゲーム世界の題材としてしか使わない語は含めない。
 * 台本に新しい語を足したら、この基準に合うものだけを PRACTICAL_WORDS に追加する。
 */
import type { Episode, ModelPhrase } from './scenario';

/** これを下回る話は不採用（目標は 0.9） */
export const MIN_PRACTICAL_WORD_RATE = 0.8;

// 'wolf' は敵の名前として出る世界観の語なので、実用語に数えない
export const PRACTICAL_WORDS: ReadonlySet<string> = new Set(
  `across an are attack back before bridge can cart could cross deliver does emergency far from
  get go have here hit how i is it it's jumps keep long may medicine moving need now out pass
  people protect should sick side stay take tell the there this through to us village watch way
  we which you`.split(/\s+/),
);

/** 学習対象英文: お手本2択・戦闘の別解・磨き直し表現（NPC のセリフは含めない） */
const learningPhrases = (episode: Episode): ModelPhrase[] => [
  episode.polishPhrase,
  ...episode.nodes.flatMap((node) => [
    ...node.modelPhrases,
    ...(node.kind === 'battle' ? node.actions.flatMap((action) => action.phrases) : []),
  ]),
];

/** 小文字化した異なり語。短縮形（it's）は1語 */
export const distinctWords = (episode: Episode): string[] => {
  const text = learningPhrases(episode)
    .map((phrase) => phrase.en)
    .join(' ')
    .toLowerCase()
    .replaceAll('’', "'");
  return [...new Set(text.match(/[a-z]+(?:'[a-z]+)*/g) ?? [])];
};

export const practicalWordRate = (episode: Episode): number => {
  const words = distinctWords(episode);
  if (words.length === 0) return 0;
  return words.filter((word) => PRACTICAL_WORDS.has(word)).length / words.length;
};
