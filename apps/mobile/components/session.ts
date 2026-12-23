import { useSyncExternalStore } from 'react';

// 永続化は後続 Issue で実装する。それまではアプリ起動中だけ保持する。
let onboarded = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useIsOnboarded() {
  return useSyncExternalStore(subscribe, () => onboarded);
}

export function completeOnboarding() {
  onboarded = true;
  for (const listener of listeners) {
    listener();
  }
}
