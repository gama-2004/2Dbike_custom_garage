/*
 * スーパースポーツの正面図・背面図(viewBox 0 0 800 440)。
 * 車体の中心は x=400、タイヤの接地は y=400。縮尺は側面図と同じ(およそ 1mm = 0.27px)。
 * 車体の右側(マフラーの付く側)は、正面図では見る人の左、背面図では見る人の右に来る。
 * 左右対称の部品は左半分だけを描いて mirror() で右に写す。
 */
import type { Spec } from '../catalog/types';
import { CHROME, CHROME_HI, DARK, TIRE, line } from './svg';

interface SS {
  cowl: string; screen: string; light: string; livery: string; bar: string; mirror: string;
  exhaust: string; tail: string; seat: string; wheel: string;
  main: string; sub: string; accent: string; frameColor: string; seatColor: string;
  rimColor: string; forkColor: string; caliperColor: string;
  rimStripe: boolean; zekken: boolean; number: number; lower: number;
}

const CX = 400;
const CARBON = 'url(#ssCarbon)';
const DEFS = `<pattern id="ssCarbon" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#26272b"/><path d="M0 0h3v3H0zM3 3h3v3H3z" fill="#4d5057"/></pattern>
 <linearGradient id="ssBurnt" x1="0" x2="1"><stop offset="0" stop-color="#c9a24a"/><stop offset=".45" stop-color="#7a4fa8"/><stop offset="1" stop-color="#2f62b5"/></linearGradient>`;
const LENS = '#eaf4ff';
const GLASS = 'rgba(38,46,58,.62)';
const SHADE = 'rgba(0,0,0,.42)';

/** 左半分の図を、中心線 x=400 で右に写して両側にする */
const mirror = (s: string) => `${s}<g transform="matrix(-1 0 0 1 800 0)">${s}</g>`;

const groundShadow = `<g class="ground"><ellipse cx="${CX}" cy="400" rx="130" ry="7" style="fill:var(--shadow)"/></g>`;

/* ---------- 外装の形 ---------- */
const UPPER: Record<string, string> = {
  std: 'M362 120 L438 120 C468 132 496 164 504 198 L494 232 L306 232 L296 198 C304 164 332 132 362 120 Z',
  rocket: 'M400 110 C454 110 502 150 506 196 L494 234 L306 234 L294 196 C298 150 346 110 400 110 Z',
  tourer: 'M354 116 L446 116 C486 128 518 166 522 208 L506 250 L294 250 L278 208 C282 166 314 128 354 116 Z',
};
const UPPER_TOP: Record<string, number> = { std: 120, rocket: 110, tourer: 116 };
const LOWER_L = 'M306 232 L372 232 L376 330 C360 340 338 338 324 326 Z';
const LOWER = `${LOWER_L} M494 232 L428 232 L424 330 C440 340 462 338 476 326 Z`;
const BELLY = 'M344 322 L456 322 L446 348 L354 348 Z';
const TANK = 'M334 200 C334 170 364 148 400 148 C436 148 466 170 466 200 Z';
const SHROUD = 'M326 204 L352 198 L356 252 L332 256 Z M474 204 L448 198 L444 252 L468 256 Z';
const BIKINI = 'M362 146 C372 134 428 134 438 146 L446 198 L354 198 Z';
const NAKED_FACE = 'M372 150 L428 150 L436 198 L364 198 Z';
const TAIL = 'M356 230 L444 230 L432 156 L368 156 Z';
const HUMP = 'M370 160 C370 138 430 138 430 160 Z';

/** カウルの組み立て(側面図の COWL と同じコード) */
const COWL: Record<string, { naked?: boolean; upper?: keyof typeof UPPER; lower?: boolean; carbonLower?: boolean; wing?: boolean; duct?: boolean; belly?: boolean; bikini?: boolean }> = {
  full: { upper: 'std', lower: true },
  half: { upper: 'std' },
  naked: { naked: true },
  winglet: { upper: 'std', lower: true, wing: true },
  carbon: { upper: 'std', lower: true, carbonLower: true },
  rocket: { upper: 'rocket' },
  tourer: { upper: 'tourer' },
  bikini: { naked: true, bikini: true },
  duct: { upper: 'std', lower: true, duct: true },
  under: { upper: 'std', belly: true },
};

/* ---------- グラフィック(塗装の範囲で切り抜く) ---------- */
function livery(S: SS, id: string) {
  switch (S.livery) {
    case 'twotone': return `<rect x="0" y="206" width="800" height="240" fill="${S.sub}"/>` + line(0, 206, 800, 206, S.accent, 3);
    case 'stripe': return `<rect x="386" y="0" width="28" height="440" fill="${S.sub}"/>` + line(382, 0, 382, 440, S.accent, 3) + line(418, 0, 418, 440, S.accent, 3);
    case 'racing': return `<rect x="378" y="0" width="44" height="440" fill="${S.sub}"/><rect x="364" y="0" width="8" height="440" fill="${S.accent}"/><rect x="428" y="0" width="8" height="440" fill="${S.accent}"/>`;
    case 'tricolor': return `<rect x="368" y="0" width="20" height="440" fill="${S.sub}"/><rect x="388" y="0" width="24" height="440" fill="${S.accent}"/><rect x="412" y="0" width="20" height="440" fill="${S.sub}"/>`;
    case 'checker': {
      let o = '';
      for (let x = 268; x < 532; x += 12) for (let y = 100; y < 360; y += 12) if (((x - 268) / 12 + (y - 100) / 12) % 2 === 0 && Math.abs(x + 6 - CX) > 56) o += `<rect x="${x}" y="${y}" width="12" height="12" fill="${S.accent}"/>`;
      return o;
    }
    case 'gradient': return `<linearGradient id="${id}Fade" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${S.sub}"/><stop offset="1" stop-color="${S.sub}" stop-opacity="0"/></linearGradient><rect x="0" y="100" width="800" height="260" fill="url(#${id}Fade)"/>`;
    case 'lightning': return `<polygon points="270,204 360,214 348,222 452,222 440,230 530,238 530,250 430,240 442,232 336,232 348,224 270,216" fill="${S.sub}" stroke="${S.accent}" stroke-width="2"/>`;
    case 'pinline': return line(0, 214, 800, 214, S.accent, 2.4) + line(0, 222, 800, 222, S.accent, 1.2);
    case 'camo': {
      const blobs: [number, number, number, number, number][] = [[330, 170, 22, 10, 0], [452, 186, 24, 11, 1], [372, 214, 20, 9, 1], [440, 250, 22, 10, 0], [330, 280, 18, 9, 1], [470, 300, 18, 9, 0], [400, 160, 16, 8, 1], [356, 312, 16, 8, 0]];
      return blobs.map(([x, y, rx, ry, k]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${k ? S.sub : S.accent}" transform="rotate(${(x % 40) - 20} ${x} ${y})"/>`).join('');
    }
  }
  return '';
}

/** 塗装する形を並べ、グラフィックをその形で切り抜いて重ねる */
function painted(S: SS, id: string, shapes: string[], extra = '') {
  if (!shapes.length) return '';
  const d = shapes.join(' ');
  return `<clipPath id="${id}Clip"><path d="${d}"/></clipPath><path d="${d}" fill="${S.main}"/><g clip-path="url(#${id}Clip)">${livery(S, id)}${extra}</g>`;
}

/* ---------- タイヤ ---------- */
function tire(S: SS, x: number, w: number, color = TIRE) {
  let g = `<rect x="${x}" y="243" width="${w}" height="157" rx="${w / 2}" fill="${color}"/>`;
  g += `<rect x="${CX - 3}" y="262" width="6" height="120" rx="3" fill="${S.rimColor}"/>`;
  if (S.rimStripe) g += `<rect x="${CX - 1}" y="258" width="2" height="128" fill="${S.accent}"/>`;
  return g + `<rect x="${CX - 6}" y="316" width="12" height="12" rx="2" fill="#7d838b"/>`;
}

/* ---------- ハンドルとミラー ---------- */
/** y: グリップの高さ、hw: 中心からグリップの端まで、clip: フォークに直接付くセパハン */
const BAR: Record<string, { y: number; hw: number; clip?: boolean; brace?: boolean; color?: string; w?: number }> = {
  clip: { y: 166, hw: 90, clip: true },
  bar: { y: 126, hw: 104 },
  clipup: { y: 158, hw: 88, clip: true },
  clipdown: { y: 176, hw: 92, clip: true },
  superbike: { y: 138, hw: 112 },
  tracker: { y: 106, hw: 110, brace: true },
  drag: { y: 144, hw: 100 },
  miniape: { y: 98, hw: 94 },
  conti: { y: 152, hw: 106 },
  taper: { y: 126, hw: 104, color: '#c79a2b', w: 8 },
};

function bar(S: SS) {
  const b = BAR[S.bar] ?? BAR.clip, gx = CX - b.hw, y = b.y;
  const color = b.color ?? '#3a3d42';
  let half = '';
  if (b.clip) half += line(368, 160, gx + 24, y, DARK, 6);
  else {
    half += line(374, 150, 380, y, DARK, 6) + line(gx + 24, y, CX, y, color, b.w ?? 6);
    if (b.brace) half += line(380, y + 16, CX, y + 16, color, 3);
  }
  half += line(gx + 24, y, gx, y + 1, '#121212', 11) + line(gx + 26, y + 3, gx + 6, y + 12, CHROME, 2);
  return mirror(half);
}

/** ミラーの鏡(c は鏡の中心、左側に付くもの) */
const MIRROR_HEAD: Record<string, (x: number, y: number) => string> = {
  stock: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="8" fill="#1b1b1d"/>`,
  round: (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#1b1b1d"/><circle cx="${x}" cy="${y}" r="5.5" fill="none" stroke="${CHROME}" stroke-width="1.5"/>`,
  carbon: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="8" fill="${CARBON}" stroke="#111" stroke-width="1"/>`,
  wing: (x, y) => `<path d="M${x - 16} ${y + 4} L${x + 12} ${y - 4} L${x + 14} ${y + 3} L${x - 12} ${y + 8} Z" fill="#1b1b1d"/>`,
  fold: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="8" fill="#1b1b1d"/><circle cx="${x + 12}" cy="${y + 8}" r="3" fill="${CHROME}"/>`,
  tall: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="8" fill="#1b1b1d"/>`,
  blue: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="8" fill="#1b1b1d"/><ellipse cx="${x}" cy="${y}" rx="11" ry="5" fill="#3a7bd5"/>`,
  square: (x, y) => `<rect x="${x - 13}" y="${y - 7}" width="26" height="14" rx="2" fill="#1b1b1d"/>`,
};

/** front: 正面図なら鏡の面、背面図なら鏡の裏側(黒) */
function mirrors(S: SS, cowled: boolean, front: boolean) {
  if (S.mirror === 'none') return '';
  const b = BAR[S.bar] ?? BAR.clip;
  if (S.mirror === 'barend') return mirror(`<ellipse cx="${CX - b.hw - 5}" cy="${b.y}" rx="6" ry="10" fill="#1b1b1d"/>`);
  const head = MIRROR_HEAD[S.mirror] ?? MIRROR_HEAD.stock;
  const up = S.mirror === 'tall' ? 14 : 0;
  let half: string;
  if (cowled) {
    half = S.mirror === 'wing'
      ? head(296, 160)
      : line(346, 150, 304, 134 - up, '#222', 3) + head(294, 130 - up);
  } else {
    const mx = CX - b.hw + 40;
    half = line(mx, b.y, mx - 30, b.y - 34 - up, '#222', 3) + head(mx - 36, b.y - 38 - up);
  }
  // 背面からは鏡の裏(本体と同じ黒)だけが見える
  return mirror(front ? half : half.replace(/#3a7bd5/g, '#1b1b1d'));
}

/* ---------- ヘッドライト(正面図だけ) ---------- */
const EYE = 'M338 184 L392 192 L390 208 L342 202 Z';
const LIGHT_COWLED: Record<string, string> = {
  slit: `<path d="M346 188 L388 196 L386 202 L344 196 Z" fill="${LENS}"/>`,
  round: `<circle cx="364" cy="196" r="7" fill="${LENS}"/><circle cx="382" cy="199" r="5" fill="${LENS}" opacity=".7"/>`,
  square: `<rect x="360" y="191" width="16" height="11" rx="1" fill="${LENS}"/>`,
  projector: `<circle cx="358" cy="195" r="5" fill="${LENS}" stroke="#7d838b" stroke-width="1.2"/><circle cx="377" cy="199" r="5" fill="${LENS}" stroke="#7d838b" stroke-width="1.2"/>`,
  quad: [348, 357, 366, 375].map((x, i) => `<rect x="${x}" y="${191 + i * 1.5}" width="6" height="6" rx="1" fill="${LENS}"/>`).join(''),
  hex: `<polygon points="360,190 372,190 378,197 372,204 360,204 354,197" fill="${LENS}"/>`,
  eyebrow: line(344, 188, 390, 196, LENS, 2.5) + `<circle cx="370" cy="200" r="4" fill="${LENS}"/>`,
  yellow: `<path d="M346 188 L388 196 L386 202 L344 196 Z" fill="#ffd24a"/>`,
  hid: `<path d="M346 188 L388 196 L386 202 L344 196 Z" fill="#bcd6ff"/>` + line(350, 192, 382, 198, '#ffffff', 1.4),
  cyclops: '',
};
function headlight(S: SS, cowled: boolean) {
  const t = S.light;
  if (cowled) {
    let o = mirror(`<path d="${EYE}" fill="#111"/>${LIGHT_COWLED[t] ?? LIGHT_COWLED.slit}`);
    if (t === 'cyclops') o += `<ellipse cx="${CX}" cy="198" rx="17" ry="11" fill="#111"/><ellipse cx="${CX}" cy="198" rx="13" ry="8" fill="${LENS}"/>`;
    return o;
  }
  const round = (lens: string, r = 24, inner = 18) => `<circle cx="${CX}" cy="172" r="${r}" fill="#222"/><circle cx="${CX}" cy="172" r="${inner}" fill="${lens}"/>`;
  switch (t) {
    case 'slit': return `<path d="${NAKED_FACE}" fill="${S.main}"/>` + mirror(`<path d="M374 176 L394 180 L394 187 L376 184 Z" fill="${LENS}"/>`);
    case 'round': return round(LENS);
    case 'square': return `<rect x="376" y="148" width="48" height="46" rx="6" fill="#222"/><rect x="382" y="154" width="36" height="34" rx="3" fill="${LENS}"/>`;
    case 'projector': return round('#c9d3df') + `<circle cx="389" cy="172" r="8" fill="${LENS}"/><circle cx="411" cy="172" r="8" fill="${LENS}"/>`;
    case 'quad': return `<rect x="374" y="146" width="52" height="52" rx="5" fill="#222"/>` + [[381, 153], [403, 153], [381, 175], [403, 175]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16" height="16" rx="2" fill="${LENS}"/>`).join('');
    case 'hex': return `<polygon points="386,148 414,148 428,172 414,196 386,196 372,172" fill="#222"/><polygon points="390,155 410,155 420,172 410,189 390,189 380,172" fill="${LENS}"/>`;
    case 'eyebrow': return round(LENS) + `<path d="M378 160 C390 146 410 146 422 160" fill="none" stroke="${LENS}" stroke-width="3" stroke-linecap="round"/>`;
    case 'yellow': return round('#ffd24a');
    case 'hid': return `<rect x="376" y="148" width="48" height="46" rx="6" fill="#222"/><rect x="382" y="154" width="36" height="34" rx="3" fill="#bcd6ff"/>`;
    case 'cyclops': return `<circle cx="${CX}" cy="172" r="30" fill="#222"/><circle cx="${CX}" cy="172" r="30" fill="none" stroke="${CHROME}" stroke-width="2.5"/><circle cx="${CX}" cy="172" r="23" fill="${LENS}"/>`;
  }
  return round(LENS);
}

/* ---------- スクリーン ---------- */
const screenPath = (top: number, base: number, hb = 34, ht = 20) =>
  `M${CX - hb} ${base} C${CX - hb} ${top + 24} ${CX - ht} ${top} ${CX} ${top} C${CX + ht} ${top} ${CX + hb} ${top + 24} ${CX + hb} ${base} Z`;
const SCREEN: Record<string, { top: number; hb?: number; fill: string; stroke?: string; extra?: string }> = {
  low: { top: 104, fill: GLASS },
  std: { top: 90, fill: GLASS },
  tall: { top: 62, fill: GLASS },
  mini: { top: 110, fill: 'rgba(20,22,26,.8)' },
  double: { top: 88, fill: GLASS, extra: `<path d="M374 112 C384 100 416 100 426 112" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>` },
  smoke: { top: 90, fill: 'rgba(16,17,20,.88)' },
  clear: { top: 90, fill: 'rgba(190,215,235,.38)', stroke: 'rgba(255,255,255,.6)' },
  iridium: { top: 90, fill: 'rgba(80,46,150,.62)', stroke: 'rgba(255,196,90,.75)' },
  spoiler: { top: 90, fill: GLASS, extra: '<path d="M384 87 L416 87 L413 94 L387 94 Z" fill="#1b1c1f"/>' },
  touring: { top: 48, hb: 42, fill: 'rgba(120,150,180,.42)' },
};
function screen(S: SS, upperKey: keyof typeof UPPER, back: boolean) {
  const sc = SCREEN[S.screen] ?? SCREEN.std;
  const base = UPPER_TOP[upperKey] + 10, top = sc.top - (120 - UPPER_TOP[upperKey]);
  const d = screenPath(top, base, sc.hb);
  return `<path d="${d}" fill="${back ? 'rgba(38,46,58,.75)' : sc.fill}"/><path d="${d}" fill="none" stroke="${sc.stroke ?? 'rgba(255,255,255,.25)'}" stroke-width="1.5"/>${back ? '' : sc.extra ?? ''}`;
}

/* ---------- 正面図 ---------- */
const SILENCER_FRONT: Record<string, string> = {
  stock: `<rect x="326" y="298" width="36" height="38" rx="11" fill="#2c2e33"/>`,
  slipon: `<rect x="326" y="296" width="36" height="40" rx="14" fill="#8e93a8"/>`,
  short: `<rect x="334" y="306" width="30" height="30" rx="10" fill="#222326"/>`,
  carbon: `<rect x="326" y="296" width="36" height="40" rx="14" fill="${CARBON}" stroke="#111" stroke-width="1"/>`,
  triangle: `<polygon points="344,294 364,334 324,334" fill="#9aa0a8"/>`,
  megaphone: `<rect x="330" y="302" width="30" height="32" rx="12" fill="${CHROME}"/>`,
  burnt: `<rect x="326" y="296" width="36" height="40" rx="14" fill="url(#ssBurnt)"/>`,
  under: `<rect x="350" y="328" width="100" height="22" rx="4" fill="#6b7078"/>`,
};

export function drawSupersportFront(spec: Spec): string {
  const S = spec as unknown as SS;
  const dy = Number(S.lower) || 0;
  const cw = COWL[S.cowl] ?? COWL.full;
  const cowled = !cw.naked;
  const body = (s: string) => `<g transform="translate(0 ${dy})">${s}</g>`;
  let o = `<defs>${DEFS}</defs>` + groundShadow;
  // 奥: 後輪(前輪より太いので両側に見える)
  o += `<g data-part="wheel">${tire(S, 374, 52, '#0e0e0f')}</g>`;
  // マフラー(車体の右側 = 見る人の左)
  const sil = SILENCER_FRONT[S.exhaust];
  if (sil) o += body(`<g data-part="exhaust">${sil}</g>`);
  // ラジエーター・エンジン・フレーム・タンク(カウルの奥)
  let fins = '';
  for (let y = 202; y < 260; y += 6) fins += line(344, y, 456, y, '#34373c', 1.4);
  o += body(`<g data-part="engine"><rect x="348" y="262" width="104" height="66" rx="8" fill="#2a2c30"/><rect x="340" y="196" width="120" height="66" rx="4" fill="#1d1f22"/>${fins}</g>
   <g data-part="frame">${mirror(line(366, 160, 330, 232, S.frameColor, 14))}</g>`);
  // カウル付きならハンドルはカウルの奥(ネイキッドはライトの手前に後で描く)
  if (cowled) o += body(`<g data-part="bar">${bar(S)}</g>`);
  o += body(`<g data-part="paint">${painted(S, 'ssfTank', [TANK, ...(cowled ? [] : [SHROUD])])}</g>`);
  // フォークと前輪
  const T = 146 + dy;
  o += `<g data-part="fork">${line(368, 322, 432, 322, DARK, 5)}${mirror(line(368, T, 368, 262, S.forkColor, 14) + line(368, 262, 368, 300, CHROME, 10) + line(370, T, 370, 262, 'rgba(255,255,255,.3)', 3) + line(368, 298, 368, 328, DARK, 14))}
   <rect x="358" y="${T - 5}" width="84" height="10" rx="3" fill="${DARK}"/></g>`;
  o += `<g data-part="wheel">${mirror(line(378, 280, 378, 364, '#9aa0a8', 4))}${tire(S, 383.5, 33)}</g>`;
  o += mirror(`<rect data-part="caliper" x="366" y="286" width="9" height="28" rx="3" fill="${S.caliperColor}"/>`);
  o += `<path data-part="paint" d="M378 254 C378 236 422 236 422 254 L417 256 C413 246 387 246 383 256 Z" fill="${S.main}"/>`;
  // カウル(手前)
  let fair = '';
  if (cowled) {
    const shapes = [UPPER[cw.upper ?? 'std']];
    if (cw.lower && !cw.carbonLower) shapes.push(LOWER);
    if (cw.belly) shapes.push(BELLY);
    if (cw.carbonLower) fair += `<path d="${LOWER}" fill="${CARBON}"/>`;
    fair += painted(S, 'ssfFair', shapes);
    if (cw.wing) fair += mirror('<path d="M300 186 L262 180 L262 192 L300 200 Z" fill="#1b1c1f"/><path d="M302 210 L268 206 L268 216 L302 222 Z" fill="#1b1c1f"/>');
    if (cw.duct) fair += `<rect x="382" y="210" width="36" height="18" rx="6" fill="#0e0e10"/>` + mirror(line(332, 280, 350, 276, '#18191b', 4) + line(334, 292, 352, 288, '#18191b', 4));
    fair += mirror('<path d="M372 130 C356 142 340 164 332 188" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="3" stroke-linecap="round"/>');
    if (S.zekken) fair += `<ellipse cx="${CX}" cy="162" rx="24" ry="16" fill="#f5f5f2" stroke="#111" stroke-width="1"/><text x="${CX}" y="169" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-weight="600" font-size="19" fill="#111">${S.number}</text>`;
  } else if (cw.bikini) {
    fair += painted(S, 'ssfFair', [BIKINI]);
  }
  o += body(`<g data-part="paint">${fair}</g>`);
  if (cowled) o += body(`<g data-part="screen">${screen(S, cw.upper ?? 'std', false)}</g>`);
  else o += body(`<g data-part="bar">${bar(S)}</g>`);
  o += body(`<g data-part="light">${headlight(S, cowled)}${cw.bikini ? '<path d="M366 146 C380 130 420 130 434 146 L428 150 C414 140 386 140 372 150 Z" fill="rgba(38,46,58,.7)"/>' : ''}</g>`);
  o += body(`<g data-part="mirror">${mirrors(S, cowled, true)}</g>`);
  return o;
}

/* ---------- 背面図 ---------- */
/** マフラーの出口(車体の右側 = 見る人の右) */
function silencerRear(S: SS) {
  const end = (x: number, y: number, rx: number, ry: number, body: string, ring = CHROME) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${body}"/><ellipse cx="${x}" cy="${y}" rx="${rx - 3}" ry="${ry - 3}" fill="none" stroke="${ring}" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="${rx * 0.45}" ry="${ry * 0.45}" fill="#111"/>`;
  switch (S.exhaust) {
    case 'stock': return end(456, 318, 16, 14, '#2c2e33', '#46494f');
    case 'slipon': return end(458, 314, 17, 15, '#8e93a8', '#2a2a2a');
    case 'short': return end(452, 322, 13, 11, '#222326');
    case 'carbon': return end(458, 314, 17, 15, CARBON);
    case 'triangle': return `<polygon points="458,296 478,332 438,332" fill="#9aa0a8"/><polygon points="458,306 470,328 446,328" fill="#2a2a2a"/>`;
    case 'megaphone': return end(462, 314, 21, 19, CHROME, CHROME_HI);
    case 'burnt': return end(458, 314, 17, 15, 'url(#ssBurnt)', '#2a2a2a');
    case 'centerup': return end(CX, 238, 15, 10, '#a7adb5');
    case 'dual': return end(386, 238, 12, 9, '#a7adb5') + end(414, 238, 12, 9, '#a7adb5');
    case 'under': return `<rect x="350" y="330" width="100" height="20" rx="4" fill="#6b7078"/>` + end(436, 344, 8, 6, CHROME);
  }
  return '';
}

/** テール(フェンダー・ナンバー・ウインカー) */
function tailRear(S: SS, dy: number) {
  const plate = (x: number, y: number, w = 44, h = 26) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#e6e6e6" stroke="#888"/>`;
  const wink = (dx: number, y: number) => mirror(line(CX - dx + 12, y, CX - dx, y, DARK, 3) + `<ellipse cx="${CX - dx}" cy="${y}" rx="6" ry="4" fill="#f0a020"/>`);
  const onWheel = (s: string) => `<g transform="translate(0 ${-dy})">${s}</g>`;
  const fenderless = `<rect x="394" y="228" width="12" height="10" fill="${DARK}"/>` + plate(380, 236, 40, 22) + wink(34, 238);
  const stock = `<rect x="395" y="228" width="10" height="36" fill="${DARK}"/>` + plate(378, 262) + wink(46, 246);
  switch (S.tail) {
    case 'stock': return stock;
    case 'fenderless': return fenderless;
    case 'short': return `<rect x="395" y="228" width="10" height="24" fill="${DARK}"/>` + plate(378, 250) + wink(42, 240);
    case 'led': return fenderless + line(362, 228, 438, 228, '#ff2a3a', 3.5) + line(362, 228, 438, 228, 'rgba(255,80,90,.35)', 8);
    case 'swing': return wink(34, 236) + onWheel(line(448, 322, 462, 300, DARK, 4) + plate(450, 278, 40, 22));
    case 'side': return wink(34, 236) + onWheel(line(448, 322, 456, 300, DARK, 4) + `<rect x="452" y="276" width="5" height="30" fill="#e6e6e6" stroke="#888"/>`);
    case 'long': return `<path d="M382 228 L418 228 L422 300 L378 300 Z" fill="${DARK}"/>` + plate(378, 296) + wink(46, 250);
    case 'hugger': return stock + onWheel(`<path d="M376 250 C376 232 424 232 424 250 L420 252 C416 240 384 240 380 252 Z" fill="${S.main}"/>`);
    case 'seq': return `<rect x="394" y="228" width="12" height="10" fill="${DARK}"/>` + plate(380, 236, 40, 22) + mirror([0, 1, 2, 3].map((i) => line(CX - 26 - i * 5, 238, CX - 29 - i * 5, 238, '#f0a020', 4)).join(''));
    case 'carbon': return `<rect x="388" y="226" width="24" height="12" fill="${CARBON}"/>` + plate(380, 236, 40, 22) + wink(34, 238);
  }
  return stock;
}

/** シート(背面からは後ろの席かシートカウルが見える) */
function seatRear(S: SS) {
  switch (S.seat) {
    case 'single': return '';
    case 'cover': return `<path d="${HUMP}" fill="${CARBON}"/>`;
    case 'race': return `<rect x="384" y="138" width="32" height="8" rx="3" fill="${S.seatColor}"/>`;
    case 'gel': return `<rect x="372" y="146" width="56" height="12" rx="6" fill="${S.seatColor}"/><path d="M380 150 L420 150" stroke="#4f86c6" stroke-width="2.5"/>`;
    case 'high': return `<rect x="372" y="144" width="56" height="14" rx="6" fill="${S.seatColor}"/>`;
    case 'low': return `<rect x="372" y="152" width="56" height="7" rx="3" fill="${S.seatColor}"/>`;
    case 'stitch': return `<rect x="372" y="148" width="56" height="10" rx="5" fill="${S.seatColor}"/>` + [378, 388, 398, 408, 418].map((x) => `<path d="M${x} 150 l3 4 l3 -4" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/>`).join('');
    case 'twotone': return `<rect x="372" y="148" width="56" height="10" rx="5" fill="${S.seatColor}"/><rect x="372" y="154" width="56" height="4" fill="${S.accent}"/>`;
    case 'step': return `<rect x="374" y="140" width="52" height="18" rx="6" fill="${S.seatColor}"/>`;
  }
  return `<rect x="372" y="148" width="56" height="10" rx="5" fill="${S.seatColor}"/>`;
}

export function drawSupersportRear(spec: Spec): string {
  const S = spec as unknown as SS;
  const dy = Number(S.lower) || 0;
  const cw = COWL[S.cowl] ?? COWL.full;
  const cowled = !cw.naked;
  const body = (s: string) => `<g transform="translate(0 ${dy})">${s}</g>`;
  let o = `<defs>${DEFS}</defs>` + groundShadow;
  // 奥: ハンドル・ミラー・スクリーン・カウルの外形(後ろから見えるはみ出した部分)
  o += body(`<g data-part="bar">${bar(S)}</g><g data-part="mirror">${mirrors(S, cowled, false)}</g>`);
  if (cowled) {
    o += body(`<g data-part="screen">${screen(S, cw.upper ?? 'std', true)}</g>`);
    let fair = painted(S, 'ssrFair', [UPPER[cw.upper ?? 'std'], ...(cw.lower && !cw.carbonLower ? [LOWER] : []), ...(cw.belly ? [BELLY] : [])]);
    if (cw.carbonLower) fair = `<path d="${LOWER}" fill="${CARBON}"/>` + fair;
    if (cw.wing) fair += mirror('<path d="M300 186 L262 180 L262 192 L300 200 Z" fill="#1b1c1f"/><path d="M302 210 L268 206 L268 216 L302 222 Z" fill="#1b1c1f"/>');
    o += body(`<g data-part="paint">${fair}<path d="${UPPER[cw.upper ?? 'std']} ${cw.lower ? LOWER : ''}" fill="${SHADE}"/></g>`);
  } else {
    o += body(`<g data-part="engine"><rect x="344" y="196" width="112" height="132" rx="8" fill="#2a2c30"/></g>`);
    o += body(`<g data-part="light"><circle cx="${CX}" cy="172" r="22" fill="#222"/></g>`);
  }
  o += body(`<g data-part="paint">${painted(S, 'ssrTank', [TANK])}<path d="${TANK}" fill="${SHADE}"/></g>`);
  // 後輪・スイングアーム・ブレーキ
  o += `<g data-part="wheel">${tire(S, 374, 52)}</g>`;
  o += `<g data-part="frame">${mirror(`<rect x="350" y="296" width="16" height="36" rx="4" fill="${S.frameColor}"/>`)}${line(366, 322, 434, 322, '#5b6067', 6)}</g>`;
  o += `<rect data-part="caliper" x="432" y="286" width="9" height="22" rx="3" fill="${S.caliperColor}"/>`;
  o += body(`<g data-part="exhaust">${silencerRear(S)}</g>`);
  // テールカウル・シート・テールランプ
  const hump = S.seat === 'single' || S.seat === 'race';
  o += body(`<g data-part="paint">${painted(S, 'ssrTail', [TAIL, ...(hump ? [HUMP] : [])])}<path d="M368 156 L432 156 L436 176 L364 176 Z" fill="rgba(255,255,255,.08)"/><path d="${TAIL}" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="2"/></g>`);
  o += body(`<g data-part="seat">${seatRear(S)}</g>`);
  o += body(`<path d="M374 178 L426 178 L424 190 L376 190 Z" fill="#d1202b"/>${S.tail === 'led' ? '<path d="M374 178 L426 178 L424 190 L376 190 Z" fill="#ff5a66"/>' : ''}`);
  o += body(`<g data-part="tail">${tailRear(S, dy)}</g>`);
  return o;
}
