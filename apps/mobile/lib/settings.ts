export type SubtitleMode = 'en_ja' | 'en_only';
export type TextSize = 'normal' | 'large';

export interface AppSettings {
  voiceVolume: number;
  seVolume: number;
  subtitleMode: SubtitleMode;
  textSize: TextSize;
  silentChoiceMode: boolean;
}

export const SETTINGS_STORAGE_KEY = 'kotodama.settings.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  voiceVolume: 1,
  seVolume: 0.8,
  subtitleMode: 'en_ja',
  textSize: 'normal',
  silentChoiceMode: false,
};

export function clampVolume(value: unknown, fallback = DEFAULT_SETTINGS.voiceVolume): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return fallback;
  }
  return Math.min(1, Math.max(0, value));
}

function isSubtitleMode(value: unknown): value is SubtitleMode {
  return value === 'en_ja' || value === 'en_only';
}

function isTextSize(value: unknown): value is TextSize {
  return value === 'normal' || value === 'large';
}

// 保存済み JSON などの外部入力を AppSettings に正規化する。不正な値は既定値に戻す。
export function normalizeSettings(input: unknown): AppSettings {
  if (typeof input !== 'object' || input === null) {
    return { ...DEFAULT_SETTINGS };
  }
  const raw = input as Record<string, unknown>;
  return {
    voiceVolume: clampVolume(raw.voiceVolume, DEFAULT_SETTINGS.voiceVolume),
    seVolume: clampVolume(raw.seVolume, DEFAULT_SETTINGS.seVolume),
    subtitleMode: isSubtitleMode(raw.subtitleMode)
      ? raw.subtitleMode
      : DEFAULT_SETTINGS.subtitleMode,
    textSize: isTextSize(raw.textSize) ? raw.textSize : DEFAULT_SETTINGS.textSize,
    silentChoiceMode:
      typeof raw.silentChoiceMode === 'boolean'
        ? raw.silentChoiceMode
        : DEFAULT_SETTINGS.silentChoiceMode,
  };
}
