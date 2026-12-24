import Storage from 'expo-sqlite/kv-store';
import { useStore } from 'zustand';
import { createSettingsStore } from './settingsStore';

const store = createSettingsStore(Storage);

export function useSettings() {
  return useStore(store);
}
