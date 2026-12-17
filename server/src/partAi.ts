/*
 * パーツの申請から、AI(Claude)でパーツ定義を作る。
 * - サーバーの .env に ANTHROPIC_API_KEY があるときだけ、サーバーから直接 AI を呼ぶ
 * - ないときも、同じ指示文(プロンプト)を管理画面でコピーして、claude.ai などに貼って使える
 */
import Anthropic from '@anthropic-ai/sdk';
import { RE, validatePartDefinition, type CatalogJson, type PartDefinition } from '../../web/src/catalog/definition';
import { buildVehicle } from '../../web/src/catalog/fromCatalog';
import type { Spec, Vehicle } from '../../web/src/catalog/types';

/** 申請の中身(AI に渡すもの) */
export interface RequestInput {
  title: string;
  description: string;
  slot_code: string | null;
  image?: { media_type: ImageType; data: string } | null;
}

/** 管理画面から渡す、今の図の画像(PNG)。前回の案のプレビューも渡せる */
export interface ViewImage {
  label: string;
  data: string;
}

export interface GenerateOptions {
  /** 管理者からの直してほしい点 */
  instruction?: string;
  /** 前回の案(作り直すとき) */
  previous?: PartDefinition;
  images?: ViewImage[];
}

export interface GenerateResult {
  definition: PartDefinition;
  /** 検証の結果(空なら登録できる) */
  errors: string[];
  memo: string;
  model: string;
}

export type ImageType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';

/** AI の答えの形(構造化出力で、この形どおりの JSON を返させる) */
const ANSWER_SCHEMA = {
  type: 'object',
  properties: {
    slot_code: { type: 'string', description: '追加先の部位コード。既存の部位か、新しい部位' },
    slot_name: { type: 'string', description: '部位名(新しい部位のとき使う)' },
    code: { type: 'string', description: 'パーツコード。英小文字で始まる英数字20文字以内' },
    name: { type: 'string', description: 'パーツ名(日本語)' },
    weight_diff_kg: { type: 'number', description: '標準パーツとの重量差(kg)' },
    price_yen: { type: 'integer', description: '参考価格(円)' },
    svg: { type: 'string', description: '右側面の描画データ(SVG の断片)' },
    svg_front: { type: 'string', description: '正面の描画データ。なしは空文字' },
    svg_rear: { type: 'string', description: '背面の描画データ。なしは空文字' },
    memo: { type: 'string', description: '管理者へのメモ(日本語)' },
  },
  required: ['slot_code', 'slot_name', 'code', 'name', 'weight_diff_kg', 'price_yen', 'svg', 'svg_front', 'svg_rear', 'memo'],
  additionalProperties: false,
} as const;

interface Answer {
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

export const SYSTEM_PROMPT = `あなたは、バイクの見た目を組み替える Web アプリ「2Dカスタムガレージ」のパーツ職人です。
利用者から届いた申請(文と参考画像)をもとに、バイクの図に重ねて描くパーツを1つ作ります。

# 図の決まり
- 座標は 800×440(viewBox="0 0 800 440")。右側面の図は、前輪が右、後輪が左です。
- 渡す「下地の図」(この部位のパーツを外した図)に重ねて描かれます。位置・大きさ・角度が下地に合うように、座標を下地の SVG から読み取って描いてください。
- 標準のパーツが描かれている場所(data-part が同じ部位のグループ)が、だいたいの取り付け位置の目安です。
- 使える要素: path, rect, circle, ellipse, line, polyline, polygon, g, defs, linearGradient, radialGradient, stop。属性は d, x, y, cx, cy, r, rx, ry, width, height, points, fill, stroke, stroke-width, stroke-linecap, stroke-linejoin, opacity, transform など。
- 使えないもの: script, style, image, use, a, foreignObject, text、href 属性、on で始まる属性、外部の URL。グラデーションの id は、ほかとぶつからない長めの名前にする。
- 色は固定色(#RRGGBB)か、塗装部位のトークン({{main}} など。一覧は下)で書きます。トークンは、利用者が選んだ色に置き換わります。
- 正面・背面の図がある車両では、svg_front(正面から見た図)と svg_rear(背面から見た図)も描きます。その向きから見えない部品は空文字にします。正面・背面の図がない車両では、どちらも空文字にします。

# デザインの決まり
- 実在するメーカーの名前・ロゴ・エンブレム、特定の製品そのままの形は使いません。参考画像が実在の製品でも、そのジャンルの特徴(形の傾向、色の使い方)を生かしたオリジナルのデザインにします。
- 文字やロゴは描きません。
- 申請がこのアプリのパーツとして描けないもの(バイクの部品でない、危ないものなど)のときは、いちばん近い無難なパーツを作り、memo にその理由を書きます。

# 項目の決まり
- slot_code: 希望の部位があればそれ。おまかせのときは、既存の部位から選ぶ(どれにも当てはまらないときだけ、新しい部位を作る。そのときは slot_name に部位名)。
- code: 英小文字で始まる英数字20文字以内。同じ部位の既存のパーツコードと重ならないもの。
- name: 日本語で20文字くらいまで。
- weight_diff_kg: 標準パーツとの重量差(kg、小数1けた)。price_yen: 日本の相場に近い参考価格(円)。同じ部位の既存パーツの値を目安にします。
- memo: どんなパーツにしたか、申請と変えたところ、管理者に確かめてほしいところを、日本語で2〜4文。`;

/** SVG の中から、data-part="slot" のグループを取り出す(入れ子の g も数える) */
export function partGroups(svg: string, slot: string): string {
  const out: string[] = [];
  const open = `<g data-part="${slot}"`;
  let from = 0;
  for (;;) {
    const start = svg.indexOf(open, from);
    if (start < 0) break;
    const re = /<g\b[^>]*?(\/?)>|<\/g>/g;
    re.lastIndex = start;
    let depth = 0;
    let end = svg.length;
    for (let m = re.exec(svg); m; m = re.exec(svg)) {
      if (m[0] === '</g>') depth--;
      else if (!m[1]) depth++;
      if (depth === 0) {
        end = m.index + m[0].length;
        break;
      }
    }
    out.push(svg.slice(start, end));
    from = end;
  }
  return out.join('\n');
}

const NONE = '__none__';

function viewsOf(v: Vehicle): { label: string; view: 'right' | 'front' | 'rear' }[] {
  return [{ label: '右側面', view: 'right' }, ...(v.drawView ? [{ label: '正面', view: 'front' as const }, { label: '背面', view: 'rear' as const }] : [])];
}

/** AI に渡す説明文(車両・部位・塗装・下地の図・申請の文) */
export function buildPrompt(catalog: CatalogJson, req: RequestInput, opts: GenerateOptions = {}): string {
  const v = buildVehicle(catalog);
  const spec: Spec = { ...v.defaults };
  const slot = req.slot_code && catalog.slots.some((s) => s.code === req.slot_code) ? req.slot_code : null;
  const lines: string[] = [];
  lines.push(`# 車両\n${catalog.vehicle.name}(${catalog.vehicle.code})。正面・背面の図: ${v.drawView ? 'あり' : 'なし'}`);
  lines.push('\n# 部位と既存のパーツ(コード: 名前 / 重量差kg / 参考価格円)');
  for (const s of catalog.slots) {
    const std = spec[s.code];
    lines.push(`- ${s.code}(${s.name})標準: ${std}`);
    for (const p of s.parts) lines.push(`  - ${p.code}: ${p.name} / ${p.weight_diff_kg} / ${p.price_yen ?? '-'}`);
  }
  lines.push('\n# 塗装部位のトークン(標準の色)');
  for (const p of catalog.paints) lines.push(`- {{${p.code}}}: ${p.name}(${String(spec[p.code])})`);

  const base: Spec = slot ? { ...spec, [slot]: NONE } : spec;
  for (const { label, view } of viewsOf(v)) {
    const svg = view === 'right' ? v.draw(base) : v.drawView!(base, view);
    lines.push(`\n# 下地の図(${label}${slot ? `、部位「${slot}」を外した図` : '、標準仕様'})\n<svg viewBox="0 0 800 440">${svg}</svg>`);
    if (slot) {
      const std = view === 'right' ? v.draw(spec) : v.drawView!(spec, view);
      const g = partGroups(std, slot);
      lines.push(`\n# 標準パーツ(${label}、${spec[slot]})の描画。取り付け位置の目安\n${g || '(この向きでは見えない)'}`);
    }
  }

  lines.push('\n# 利用者の申請');
  lines.push(`希望の部位: ${slot ? `${slot}(${catalog.slots.find((s) => s.code === slot)!.name})` : 'おまかせ'}`);
  lines.push(`ほしいパーツ: ${req.title}`);
  lines.push(`くわしく: ${req.description}`);
  lines.push(`参考画像: ${req.image ? 'あり(添付)' : 'なし'}`);
  if (opts.previous) {
    lines.push(`\n# 前回の案(これを直してください)\n${JSON.stringify(opts.previous)}`);
  }
  if (opts.instruction?.trim()) lines.push(`\n# 管理者からの指示\n${opts.instruction.trim()}`);
  if (opts.images?.length) lines.push(`\n添付の画像: ${opts.images.map((i) => i.label).join('、')}`);
  lines.push('\n上の決まりにしたがって、パーツを1つ作ってください。');
  return lines.join('\n');
}

/** AI の答えを、パーツ定義ファイルの形にする。パーツコードが重なるときは番号を付ける */
export function toDefinition(catalog: CatalogJson, a: Answer): PartDefinition {
  const slot = catalog.slots.find((s) => s.code === a.slot_code);
  const base = RE.code.test(a.code) ? a.code : `ai${Date.now().toString(36)}`.slice(0, 20);
  let code = base;
  for (let i = 2; slot?.parts.some((p) => p.code === code); i++) code = `${base.slice(0, 18)}${i}`;
  return {
    slot: slot ? { code: a.slot_code } : { code: a.slot_code, name: a.slot_name },
    part: {
      code,
      name: a.name.trim().slice(0, 50),
      weight_diff_kg: Math.round(a.weight_diff_kg * 10) / 10,
      price_yen: Number.isInteger(a.price_yen) && a.price_yen >= 0 ? a.price_yen : null,
      svg: a.svg,
      ...(a.svg_front.trim() ? { svg_front: a.svg_front } : {}),
      ...(a.svg_rear.trim() ? { svg_rear: a.svg_rear } : {}),
    },
  };
}

export class AiError extends Error {}

/** パーツを作る AI。テストでは差し替える */
export interface PartAi {
  readonly model: string;
  generate(catalog: CatalogJson, req: RequestInput, opts?: GenerateOptions): Promise<GenerateResult>;
}

const DATA_URL = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/;

export function parseDataUrl(s: string): { media_type: ImageType; data: string } | null {
  const m = DATA_URL.exec(s);
  return m ? { media_type: m[1] as ImageType, data: m[2] } : null;
}

/** Claude で作る。キーは環境変数 ANTHROPIC_API_KEY から読む */
export function claudePartAi(model = process.env.AI_MODEL || 'claude-opus-5-5'): PartAi {
  const client = new Anthropic();
  return {
    model,
    async generate(catalog, req, opts = {}) {
      const content: Anthropic.Beta.BetaContentBlockParam[] = [];
      if (req.image) {
        content.push({ type: 'text', text: '利用者の参考画像:' });
        content.push({ type: 'image', source: { type: 'base64', media_type: req.image.media_type, data: req.image.data } });
      }
      for (const img of opts.images ?? []) {
        const d = parseDataUrl(img.data);
        if (!d) continue;
        content.push({ type: 'text', text: `${img.label}:` });
        content.push({ type: 'image', source: { type: 'base64', media_type: d.media_type, data: d.data } });
      }
      content.push({ type: 'text', text: buildPrompt(catalog, req, opts) });

      let msg;
      try {
        msg = await client.beta.messages
          .stream({
            model,
            max_tokens: 64000,
            betas: ['server-side-fallback-2026-07-01'],
            // AI が断ったとき、サーバー側で別のモデルに自動で切り替える
            fallbacks: 'default',
            output_config: { effort: 'high', format: { type: 'json_schema', schema: ANSWER_SCHEMA } },
            system: SYSTEM_PROMPT,
            messages: [{ role: 'user', content }],
          })
          .finalMessage();
      } catch (e) {
        if (e instanceof Anthropic.AuthenticationError) throw new AiError('AI の API キーが正しくありません(server の .env の ANTHROPIC_API_KEY)');
        if (e instanceof Anthropic.RateLimitError) throw new AiError('AI が混み合っています。少し待ってからもう一度お試しください');
        if (e instanceof Anthropic.APIConnectionError) throw new AiError('AI に接続できません(インターネットにつながっているか確認してください)');
        if (e instanceof Anthropic.APIError) throw new AiError(`AI でエラーが起きました(${e.status ?? '不明'}): ${e.message}`);
        throw e;
      }
      if (msg.stop_reason === 'refusal') throw new AiError('AI がこの申請からパーツを作れませんでした。申請の内容を確かめて、見送るか、指示を変えてください');
      if (msg.stop_reason === 'max_tokens') throw new AiError('AI の答えが長すぎて途中で切れました。指示で「もっと簡単な形で」と伝えて作り直してください');
      const text = msg.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
      let answer: Answer;
      try {
        answer = JSON.parse(text) as Answer;
      } catch {
        throw new AiError('AI の答えを読み取れませんでした。もう一度お試しください');
      }
      const definition = toDefinition(catalog, answer);
      return { definition, errors: validatePartDefinition(definition, catalog), memo: answer.memo, model: msg.model };
    },
  };
}

/** 環境変数にキーがあれば AI を使う */
export const partAiFromEnv = (): PartAi | undefined => (process.env.ANTHROPIC_API_KEY ? claudePartAi() : undefined);
