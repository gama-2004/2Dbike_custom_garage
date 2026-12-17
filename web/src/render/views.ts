/* 車両図の向き(右側面・背面・左側面・正面) */
import type { Spec, Vehicle } from '../catalog/types';

export type View = 'right' | 'front' | 'left' | 'rear';

/**
 * ドラッグで回すときの順番(右にドラッグすると、この順に回る)。
 * 右側面の図は前が右なので、右にドラッグすると前が奥へ回り込み、次に見えるのは背面になる
 */
export const VIEWS: readonly { id: View; label: string }[] = [
  { id: 'right', label: '右側面' },
  { id: 'rear', label: '背面' },
  { id: 'left', label: '左側面' },
  { id: 'front', label: '正面' },
];

/** その車両で見られる向きか(正面・背面は描画プログラムがある車両だけ) */
export const hasView = (v: Vehicle, view: View) => view === 'right' || view === 'left' || !!v.drawView;

/**
 * 向きを指定して図を描く。左側面は右側面の図を左右反転する。
 * 描画プログラムには spec.view = 'left' を渡すので、片側にしか付かない部品(マフラーなど)はそこで隠す。
 * 文字は styles.css の .view-left text で反転を戻す。
 */
export function drawView(v: Vehicle, s: Spec, view: View): string {
  if (view === 'left') return `<g transform="matrix(-1 0 0 1 800 0)">${v.draw({ ...s, view: 'left' })}</g>`;
  if ((view === 'front' || view === 'rear') && v.drawView) return v.drawView(s, view);
  return v.draw(s);
}
