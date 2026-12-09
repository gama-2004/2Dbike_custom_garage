/*
 * 疑似3D表示の回転の計算。
 * 回転の角度(theta)は 90度ごとに次の向き(右側面 → 背面 → 左側面 → 正面)に切り替わる。
 * 向きの絵を傾けて見せる角度(local)は -45〜45度。指を離すと 90度の倍数(真正面の向き)に戻す。
 */
import type { View } from '../render/views';

/** 向き1つ分の角度 */
export const VIEW_STEP = 90;

/** ドラッグ 1px あたりに回る角度(度) */
const DEG_PER_PX = 0.4;

/** ドラッグを始めたときの角度と、横に動かした距離(px)から、いまの角度を出す */
export const turnFromDrag = (start: number, dx: number) => Math.round(start + dx * DEG_PER_PX) || 0;

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** いまの角度で見える向きと、その絵を傾ける角度 */
export function viewAt(theta: number, views: readonly View[]): { view: View; local: number } {
  const i = Math.round(theta / VIEW_STEP);
  return { view: views[mod(i, views.length)], local: theta - i * VIEW_STEP || 0 };
}

/** いちばん近い真正面の向きの角度 */
export const snapTheta = (theta: number) => Math.round(theta / VIEW_STEP) * VIEW_STEP || 0;

/** ボタンで向きを選んだとき、いまの角度からいちばん近い、その向きの角度 */
export function thetaFor(target: View, theta: number, views: readonly View[]): number {
  const k = views.indexOf(target);
  if (k < 0) return snapTheta(theta);
  const n = views.length, i = Math.round(theta / VIEW_STEP);
  const d = mod(k - i, n);
  const step = d > n / 2 ? d - n : d;
  return (i + step) * VIEW_STEP;
}

/**
 * 厚みを出すために奥へ重ねる図(px は図の手前からの距離)。奥ほど暗くして、側面の影のように見せる。
 * 間を狭くすると厚みがなめらかに見えるが、図の枚数が増えて重くなる
 */
export const TILT_THICKNESS = 36;
export const TILT_LAYERS: readonly { depth: number; brightness: number }[] = [6, 12, 18, 24, 30, 36].map((depth) => ({
  depth,
  brightness: Math.round((0.62 - (depth / TILT_THICKNESS) * 0.22) * 100) / 100,
}));

/** 傾けたときの明るさ(斜めになるほど少し暗くして、光の当たり方が変わって見えるようにする) */
export const tiltBrightness = (deg: number) => Math.round((1 - Math.abs(deg) / 300) * 1000) / 1000;
