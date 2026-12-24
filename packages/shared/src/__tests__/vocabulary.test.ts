/// <reference types="node" />
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EPISODE_01, type Episode, TRAINING_DIRECTIONS, TRAINING_ESCORT } from '../index';
import { phrase } from '../phrase';
import {
  distinctWords,
  MIN_PRACTICAL_WORD_RATE,
  parseWordList,
  practicalWordRate,
  unlistedWords,
} from '../vocabulary';

const episodes: readonly Episode[] = [EPISODE_01, TRAINING_DIRECTIONS, TRAINING_ESCORT];

// NGSL 1.2 の公式配布ファイル。改行コードを LF にそろえた内容の SHA-256
const WORD_LIST_FILES = {
  'NGSL_12_lemmatized_for_teaching.csv':
    '1fca3ae71619cac8c173d7f1ed4eef288315e5d3041bc4b72a5d2406fae41b3b',
  'SUP_lemmatized.csv': 'bc67eb29721d6fa55385e78b19be6e2fdb10f92b0e573528e42b32390bfdb581',
};

const readList = (name: string): string =>
  readFileSync(new URL(`../../vocabulary/${name}`, import.meta.url), 'utf8').replaceAll(
    '\r\n',
    '\n',
  );

const wordList = parseWordList(Object.keys(WORD_LIST_FILES).map(readList).join('\n'));

const withPhrases = (en: string): Episode => {
  const line = phrase(en, '', '', '', '');
  const [node] = TRAINING_DIRECTIONS.nodes;
  return {
    ...TRAINING_DIRECTIONS,
    nodes: [{ ...node, modelPhrases: [line, line] }],
    polishPhrase: line,
  };
};

describe('実用語彙率', () => {
  it.each(Object.entries(WORD_LIST_FILES))(
    '%s は公式ファイルから変更されていない',
    (name, hash) => {
      expect(createHash('sha256').update(readList(name)).digest('hex')).toBe(hash);
    },
  );

  it.each(episodes)('$title は基準以上', (episode) => {
    expect(
      practicalWordRate(episode, wordList),
      `リスト外の語: ${unlistedWords(episode, wordList).join(', ')}`,
    ).toBeGreaterThanOrEqual(MIN_PRACTICAL_WORD_RATE);
  });

  it('小文字化した異なり語で数え、短縮形は分ける', () => {
    expect(distinctWords(withPhrases('It’s here. IT IS here!'))).toEqual(['it', 'is', 'here']);
  });

  it('架空語が多い台本は基準を下回る', () => {
    const episode = withPhrases('Cast fireball here');
    expect(unlistedWords(episode, wordList)).toContain('fireball');
    expect(practicalWordRate(episode, wordList)).toBeLessThan(MIN_PRACTICAL_WORD_RATE);
  });
});
