import { createStore } from 'zustand';
import {
  type AppSettings,
  clampVolume,
  DEFAULT_SETTINGS,
  normalizeSettings,
  SETTINGS_STORAGE_KEY,
} from './settings';

// expo-sqlite/kv-store の同期 API と同じ形。テストではインメモリ実装を渡す。
export interface SyncKeyValueStorage {
  getItemSync(key: string): string | null;
  setItemSync(key: string, value: string): void;
  removeItemSync(key: string): boolean;
}

export interface SettingsState extends AppSettings {
  setVoiceVolume: (value: number) => void;
  setSeVolume: (value: number) => void;
  setSubtitleMode: (value: AppSettings['subtitleMode']) => void;
  setTextSize: (value: AppSettings['textSize']) => void;
  setSilentChoiceMode: (value: boolean) => void;
}

function pickSettings(state: AppSettings): AppSettings {
  return {
    voiceVolume: state.voiceVolume,
    seVolume: state.seVolume,
    subtitleMode: state.subtitleMode,
    textSize: state.textSize,
    silentChoiceMode: state.silentChoiceMode,
  };
}

// kv-store は同期読込のため、ストア生成時に永続化済み設定が即時反映される（ちらつきなし）。
export function createSettingsStore(storage: SyncKeyValueStorage) {
  const persisted = storage.getItemSync(SETTINGS_STORAGE_KEY);
  let initial = DEFAULT_SETTINGS;
  if (persisted !== null) {
    try {
      initial = normalizeSettings(JSON.parse(persisted));
    } catch {
      initial = DEFAULT_SETTINGS;
    }
  }

  const persist = (state: AppSettings) => {
    storage.setItemSync(SETTINGS_STORAGE_KEY, JSON.stringify(pickSettings(state)));
  };

  return createStore<SettingsState>()((set) => {
    const update = (patch: Partial<AppSettings>) => {
      set((state) => {
        const next = { ...state, ...patch };
        persist(next);
        return next;
      });
    };
    return {
      ...initial,
      setVoiceVolume: (value) => update({ voiceVolume: clampVolume(value) }),
      setSeVolume: (value) => update({ seVolume: clampVolume(value, DEFAULT_SETTINGS.seVolume) }),
      setSubtitleMode: (value) => update({ subtitleMode: value }),
      setTextSize: (value) => update({ textSize: value }),
      setSilentChoiceMode: (value) => update({ silentChoiceMode: value }),
    };
  });
}
