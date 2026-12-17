import { describe, expect, test } from 'vitest';
import { extractJson, readAnswer, toDefinition, type AiAnswer } from './aiAnswer';
import { validatePartDefinition } from './definition';
import { builtinCatalog } from './fromCatalog';

const cat = builtinCatalog('supersport');
const answer: AiAnswer = {
  slot_code: 'exhaust', slot_name: '', code: 'slipon', name: '短いマフラー', weight_diff_kg: -1.26, price_yen: 88000,
  svg: '<rect x="280" y="300" width="90" height="24" fill="{{accent}}"/>', svg_front: '', svg_rear: '<ellipse cx="456" cy="318" rx="16" ry="14"/>', memo: 'メモ',
};

describe('AI の答えを読む', () => {
  test('claude.ai の答え(説明文やコードブロック付き)から JSON を取り出す', () => {
    const body = JSON.stringify(answer);
    expect(extractJson(body).data).toEqual(answer);
    expect(extractJson(`できました。\n\`\`\`json\n${body}\n\`\`\`\n確かめてください。`).data).toEqual(answer);
    expect(extractJson(`答えです: ${body} 以上`).data).toEqual(answer);
    expect(extractJson('JSON ではない').error).toBeTruthy();
    expect(extractJson('   ')).toEqual({});
  });

  test('答えの形をパーツ定義に直す。コードが重なると番号を付け、空の正面図は入れない', () => {
    const r = readAnswer(`\`\`\`json\n${JSON.stringify(answer)}\n\`\`\``, cat);
    expect(r.memo).toBe('メモ');
    const def = r.data as ReturnType<typeof toDefinition>;
    expect(def.slot).toEqual({ code: 'exhaust' });
    expect(def.part.code).toBe('slipon2');
    expect(def.part.weight_diff_kg).toBe(-1.3);
    expect(def.part.svg_front).toBeUndefined();
    expect(def.part.svg_rear).toContain('ellipse');
    expect(validatePartDefinition(def, cat)).toEqual([]);
    // 新しい部位
    expect(toDefinition(cat, { ...answer, slot_code: 'sidebag', slot_name: 'サイドバッグ' }).slot).toEqual({ code: 'sidebag', name: 'サイドバッグ' });
    // パーツ定義の形なら、そのまま
    expect(readAnswer(JSON.stringify(def), cat).data).toEqual(def);
  });
});
