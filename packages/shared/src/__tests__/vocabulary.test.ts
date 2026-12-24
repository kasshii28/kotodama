import { describe, expect, it } from 'vitest';
import { EPISODE_01, type Episode, TRAINING_DIRECTIONS, TRAINING_ESCORT } from '../index';
import { phrase } from '../phrase';
import { distinctWords, MIN_PRACTICAL_WORD_RATE, practicalWordRate } from '../vocabulary';

const episodes: readonly Episode[] = [EPISODE_01, TRAINING_DIRECTIONS, TRAINING_ESCORT];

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
  it.each(episodes)('$title は基準以上', (episode) => {
    expect(practicalWordRate(episode)).toBeGreaterThanOrEqual(MIN_PRACTICAL_WORD_RATE);
  });

  it('小文字化した異なり語で数え、短縮形は1語にする', () => {
    expect(distinctWords(withPhrases("It’s here. IT'S here!"))).toEqual(["it's", 'here']);
  });

  it('架空語が多い台本は基準を下回る', () => {
    expect(practicalWordRate(withPhrases('Cast fireball here'))).toBeLessThan(
      MIN_PRACTICAL_WORD_RATE,
    );
  });
});
