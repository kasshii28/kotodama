import type { ModelPhrase } from './scenario';

export const phrase = (
  en: string,
  ja: string,
  example: string,
  scene: string,
  exampleJa: string,
): ModelPhrase => ({ en, ja, realLifeExample: { en: example, scene, ja: exampleJa } });
