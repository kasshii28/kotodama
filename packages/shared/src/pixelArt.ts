/** ドット絵アセットの基準解像度（app-specs/07 1.2） */
export const PIXEL_ART_SPEC = {
  background: { width: 160, height: 96 },
  character: { width: 48, height: 64 },
  monster: { width: 48, height: 32 },
  icon: { width: 16, height: 16 },
  maxPaletteColors: 32,
} as const;

/**
 * 背景を表示枠（物理ピクセル）に収める整数倍率を返す。
 * 等倍でも収まらない場合や不正な入力の場合は 0 を返す。
 */
export function calcIntegerScale(
  containerPhysicalWidth: number,
  containerPhysicalHeight: number,
): number {
  if (!Number.isFinite(containerPhysicalWidth) || !Number.isFinite(containerPhysicalHeight)) {
    return 0;
  }
  const { width, height } = PIXEL_ART_SPEC.background;
  return Math.max(
    0,
    Math.floor(Math.min(containerPhysicalWidth / width, containerPhysicalHeight / height)),
  );
}
