/*
 * AI が作ったパーツの「答え」を、パーツ定義ファイルの形にする。
 * サーバーから AI を呼んだときも、claude.ai などで作った答えを管理画面に貼ったときも、これを使う。
 */
import { RE, type CatalogJson, type PartDefinition } from './definition';

/** AI に返してもらう答えの形 */
export interface AiAnswer {
  slot_code: string;
  slot_name: string;
  code: string;
  name: string;
  weight_diff_kg: number;
  price_yen: number;
  svg: string;
  svg_front: string;
  svg_rear: string;
  memo: string;
}

export const ANSWER_KEYS = ['slot_code', 'slot_name', 'code', 'name', 'weight_diff_kg', 'price_yen', 'svg', 'svg_front', 'svg_rear', 'memo'] as const;

/** 答えの形をパーツ定義にする。パーツコードが重なるときは番号を付ける */
export function toDefinition(catalog: CatalogJson, a: AiAnswer): PartDefinition {
  const slot = catalog.slots.find((s) => s.code === a.slot_code);
  const base = typeof a.code === 'string' && RE.code.test(a.code) ? a.code : `ai${Date.now().toString(36)}`.slice(0, 20);
  let code = base;
  for (let i = 2; slot?.parts.some((p) => p.code === code); i++) code = `${base.slice(0, 18)}${i}`;
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  return {
    slot: slot ? { code: a.slot_code } : { code: a.slot_code, name: text(a.slot_name) || a.slot_code },
    part: {
      code,
      name: text(a.name).trim().slice(0, 50),
      weight_diff_kg: typeof a.weight_diff_kg === 'number' ? Math.round(a.weight_diff_kg * 10) / 10 : 0,
      price_yen: Number.isInteger(a.price_yen) && a.price_yen >= 0 ? a.price_yen : null,
      svg: text(a.svg),
      ...(text(a.svg_front).trim() ? { svg_front: a.svg_front } : {}),
      ...(text(a.svg_rear).trim() ? { svg_rear: a.svg_rear } : {}),
    },
  };
}

/**
 * 貼り付けられた文から JSON を取り出す。
 * claude.ai の答えは ```json … ``` で囲まれていたり、前後に説明が付いていたりするので、最初の { から最後の } までを読む
 */
export function extractJson(text: string): { data?: unknown; error?: string } {
  const t = text.trim();
  if (!t) return {};
  try {
    return { data: JSON.parse(t) };
  } catch {
    /* 下で、まわりの文を除いて読み直す */
  }
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(t)?.[1];
  for (const s of [fenced, t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)]) {
    if (!s || !s.trim()) continue;
    try {
      return { data: JSON.parse(s) };
    } catch {
      /* 次の候補へ */
    }
  }
  return { error: 'JSON として読めません。AI の答えの { から } までを、そのまま貼ってください' };
}

/**
 * 貼り付け・AI の答えを読む。答えの形(slot_code など)ならパーツ定義に直し、メモも取り出す。
 * パーツ定義の形({ slot, part })なら、そのまま返す
 */
export function readAnswer(text: string, catalog: CatalogJson | undefined): { data?: unknown; memo?: string; error?: string } {
  const r = extractJson(text);
  if (r.data === undefined || !catalog) return r;
  const d = r.data as Record<string, unknown>;
  if (typeof d === 'object' && d && !('part' in d) && typeof d.slot_code === 'string') {
    return { data: toDefinition(catalog, d as unknown as AiAnswer), memo: typeof d.memo === 'string' ? d.memo : undefined };
  }
  return r;
}
