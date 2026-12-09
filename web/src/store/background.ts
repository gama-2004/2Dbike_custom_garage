import { create } from 'zustand';
import { loadJSON, storeJSON } from '../logic/storage';

/** 2D表示の背景。見た目は styles.css の .stage[data-bg="…"] で描く(画像は使わない) */
export const BACKGROUNDS = [
  { id: 'grid', label: '方眼' },
  { id: 'plain', label: '無地' },
  { id: 'garage', label: 'ガレージ' },
  { id: 'street', label: '街の道路' },
  { id: 'circuit', label: 'サーキット' },
  { id: 'sunset', label: '夕焼け' },
  { id: 'night', label: '夜' },
  { id: 'studio', label: 'スタジオ' },
] as const;

export type BackgroundId = (typeof BACKGROUNDS)[number]['id'];

export const KEY_BACKGROUND = 'garage-stage-bg';
const isBackground = (v: unknown): v is BackgroundId => BACKGROUNDS.some((b) => b.id === v);

interface BackgroundState {
  bg: BackgroundId;
  setBg(bg: BackgroundId): void;
}

/** 選んだ背景はこのブラウザに覚えておく(仕様の保存とは別) */
export const useBackground = create<BackgroundState>()((set) => {
  const saved = loadJSON<unknown>(KEY_BACKGROUND);
  return {
    bg: isBackground(saved) ? saved : 'grid',
    setBg: (bg) => {
      if (!isBackground(bg)) return;
      storeJSON(KEY_BACKGROUND, bg);
      set({ bg });
    },
  };
});
