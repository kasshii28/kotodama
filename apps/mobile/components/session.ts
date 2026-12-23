// 永続化は後続 Issue で実装する。それまではアプリ起動中だけ保持する。
let onboarded = false;

export function isOnboarded() {
  return onboarded;
}

export function completeOnboarding() {
  onboarded = true;
}
