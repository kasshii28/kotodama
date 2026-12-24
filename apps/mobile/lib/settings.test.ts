import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, normalizeSettings, SETTINGS_STORAGE_KEY } from './settings';
import { createSettingsStore, type SyncKeyValueStorage } from './settingsStore';

function memoryStorage(): SyncKeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItemSync: (key) => data.get(key) ?? null,
    setItemSync: (key, value) => {
      data.set(key, value);
    },
    removeItemSync: (key) => data.delete(key),
  };
}

describe('normalizeSettings', () => {
  it('returns defaults for non-object input', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings('broken')).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings(42)).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps valid values and fills missing keys with defaults', () => {
    expect(normalizeSettings({ textSize: 'large' })).toEqual({
      ...DEFAULT_SETTINGS,
      textSize: 'large',
    });
  });

  it('clamps out-of-range volumes', () => {
    const result = normalizeSettings({ voiceVolume: 1.5, seVolume: -1 });
    expect(result.voiceVolume).toBe(1);
    expect(result.seVolume).toBe(0);
  });

  it('falls back to defaults for invalid enum values', () => {
    const result = normalizeSettings({ subtitleMode: 'ja', textSize: 'xl' });
    expect(result.subtitleMode).toBe(DEFAULT_SETTINGS.subtitleMode);
    expect(result.textSize).toBe(DEFAULT_SETTINGS.textSize);
  });
});

describe('createSettingsStore', () => {
  it('starts with defaults when storage is empty', () => {
    const store = createSettingsStore(memoryStorage());
    expect(store.getState().voiceVolume).toBe(DEFAULT_SETTINGS.voiceVolume);
    expect(store.getState().silentChoiceMode).toBe(false);
  });

  it('restores persisted settings synchronously', () => {
    const storage = memoryStorage();
    storage.setItemSync(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_SETTINGS, textSize: 'large', seVolume: 0.3 }),
    );
    const store = createSettingsStore(storage);
    expect(store.getState().textSize).toBe('large');
    expect(store.getState().seVolume).toBe(0.3);
  });

  it('falls back to defaults when persisted JSON is broken', () => {
    const storage = memoryStorage();
    storage.setItemSync(SETTINGS_STORAGE_KEY, '{not json');
    const store = createSettingsStore(storage);
    expect(store.getState()).toMatchObject(DEFAULT_SETTINGS);
  });

  it('persists updates to storage', () => {
    const storage = memoryStorage();
    const store = createSettingsStore(storage);
    store.getState().setSilentChoiceMode(true);
    store.getState().setVoiceVolume(0.5);

    const raw = storage.getItemSync(SETTINGS_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw as string)).toMatchObject({
      silentChoiceMode: true,
      voiceVolume: 0.5,
    });

    const reopened = createSettingsStore(storage);
    expect(reopened.getState().silentChoiceMode).toBe(true);
    expect(reopened.getState().voiceVolume).toBe(0.5);
  });

  it('clamps volume updates', () => {
    const store = createSettingsStore(memoryStorage());
    store.getState().setSeVolume(2);
    expect(store.getState().seVolume).toBe(1);
  });

  it('updates state even when persisting fails', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const store = createSettingsStore({
      ...memoryStorage(),
      setItemSync: () => {
        throw new Error('disk full');
      },
    });

    store.getState().setTextSize('large');

    expect(store.getState().textSize).toBe('large');
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
