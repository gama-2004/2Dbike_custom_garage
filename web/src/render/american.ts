/* アメリカンの描画(viewBox 0 0 800 440) */
import type { Spec } from '../catalog/types';
import { CHROME, CHROME_HI, TIRE, arc, band, ground, lerp, line, pipe, pol, poly, pt, r1, swingarm, type Pt } from './svg';

interface US {
  tank: string; seat: string; sissy: string; bar: string; shield: string; light: string; livery: string;
  exhaust: string; frontFender: string; rearFender: string; bags: string; wheel: string; engine: string;
  main: string; sub: string; accent: string; frameColor: string; seatColor: string; rimColor: string;
  lower: number;
  /** 左側面を描くときだけ 'left' */
  view?: string;
}

const TANK: Record<string, { d: string; cap: number; panel: [number, number, number, number]; hl: string }> = {
  teardrop: { d: 'M404 210 C398 178 436 160 488 158 C524 157 546 166 548 186 L544 208 Z', cap: 157, panel: [476, 188, 54, 12], hl: 'M420 182 C436 168 470 163 506 164' },
  fat: { d: 'M394 214 C386 172 430 150 490 150 C532 150 554 164 554 190 L548 212 Z', cap: 149, panel: [474, 186, 64, 15], hl: 'M412 178 C430 160 470 155 512 157' },
  peanut: { d: 'M432 206 C428 182 456 168 494 168 C526 168 544 176 546 192 L540 206 Z', cap: 167, panel: [490, 190, 40, 9], hl: 'M444 186 C458 175 482 172 510 173' },
  coffin: { d: 'M400 212 L404 180 L428 160 L534 158 L552 176 L548 210 Z', cap: 157, panel: [478, 186, 52, 12], hl: 'M418 178 L434 166 L522 164' },
  long: { d: 'M396 212 C390 182 430 164 500 162 C540 161 560 170 562 190 L556 210 Z', cap: 161, panel: [482, 189, 62, 11], hl: 'M414 184 C436 170 480 167 530 168' },
  narrow: { d: 'M420 208 C418 186 446 174 490 172 C522 172 540 180 542 194 L538 206 Z', cap: 171, panel: [486, 192, 40, 8], hl: 'M434 190 C450 180 480 177 510 178' },
  king: { d: 'M388 216 C378 166 430 140 494 140 C540 140 560 158 560 190 L552 214 Z', cap: 139, panel: [474, 184, 70, 18], hl: 'M406 174 C426 152 472 146 518 148' },
  flat: { d: 'M402 212 C398 186 412 166 440 164 L530 164 C546 166 552 178 550 194 L546 210 Z', cap: 163, panel: [482, 190, 54, 11], hl: 'M420 178 C430 170 460 169 524 169' },
  cafe: { d: 'M402 212 C396 178 434 158 488 156 C526 155 548 166 550 186 L546 210 L522 210 C514 196 498 194 488 210 Z', cap: 155, panel: [472, 182, 46, 11], hl: 'M418 180 C434 166 468 161 504 162' },
  round: { d: 'M408 210 C404 172 440 154 486 154 C528 154 548 172 548 196 L542 210 Z', cap: 153, panel: [478, 184, 50, 14], hl: 'M424 180 C440 162 470 158 500 160' },
};
const FLAME = 'M566 156 L566 218 L506 214 C520 208 510 202 476 208 C498 198 486 192 452 196 C474 186 466 180 432 184 C458 172 474 168 484 170 C476 164 506 156 566 156 Z';
const STEP = 'M402 204 C380 214 350 224 322 222 C306 220 300 206 290 198 C270 192 244 192 232 198 C224 204 226 214 236 218 L310 236 L404 224 Z';
const SOLO = 'M404 206 C392 194 360 192 334 198 C320 202 320 214 334 218 L400 222 Z';
/** シート: 形、高さ(mm)、サドルのばねを付けるか、飾り */
const SEAT: Record<string, { d: string; height: number; springs?: boolean; deco?: (S: US) => string }> = {
  step: { d: STEP, height: 695 },
  solo: { d: SOLO, height: 680, springs: true },
  kq: { d: 'M402 204 C380 214 350 224 322 222 C306 220 302 200 298 180 C294 168 276 166 270 176 L264 198 C250 194 236 197 232 206 L238 220 L310 236 L404 224 Z', height: 705 },
  bench: { d: 'M404 204 C380 212 340 214 300 212 C270 210 246 206 234 206 C226 210 228 218 238 222 L310 236 L404 224 Z', height: 700 },
  gunfighter: { d: 'M402 204 C380 214 352 222 328 220 C314 218 306 200 296 186 C286 174 262 174 246 182 C232 190 230 206 238 214 L310 236 L404 224 Z', height: 690 },
  tuck: { d: STEP, height: 695, deco: () => [334, 350, 366, 382].map((x) => `<path d="M${x} 214 C${x - 4} 220 ${x - 4} 226 ${x} 230" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2"/>`).join('') },
  pillion: { d: SOLO, height: 680, springs: true, deco: (S) => `<rect x="234" y="220" width="56" height="13" rx="6.5" fill="${S.seatColor}"/>` },
  touring: { d: STEP, height: 715, deco: (S) => line(300, 220, 296, 184, CHROME, 3) + `<rect x="282" y="168" width="24" height="40" rx="9" fill="${S.seatColor}" transform="rotate(-8 294 188)"/>` },
  studded: { d: STEP, height: 695, deco: () => [250, 262, 274, 318, 334, 350, 366, 382].map((x) => `<circle cx="${x}" cy="${x < 300 ? 214 : 224}" r="2" fill="${CHROME}"/>`).join('') },
  lowrider: { d: 'M404 210 C390 204 360 204 330 208 C300 212 270 216 250 218 C244 222 248 228 256 228 L310 236 L404 226 Z', height: 665 },
};

const SHIELD_D = {
  short: 'M566 178 C560 152 556 126 556 106 C566 100 582 98 596 100 C600 126 604 154 606 178 Z',
  tall: 'M566 178 C558 140 552 96 552 64 C564 58 584 56 600 58 C602 98 604 140 606 178 Z',
  mini: 'M566 178 C562 162 560 150 562 140 C572 136 586 136 596 138 C600 152 602 166 604 178 Z',
  wide: 'M560 180 C550 140 544 100 546 70 C562 62 590 60 608 64 C610 104 612 144 612 180 Z',
};
const CLEAR = 'rgba(170,200,225,.32)';
/** ウインドシールド。fairing は塗装したカウル(ヘッドライトのレンズを上に描く) */
const SHIELD: Record<string, { d?: string; fill?: string; hl?: number; extra?: (S: US) => string }> = {
  none: {},
  short: { d: SHIELD_D.short, fill: CLEAR, hl: 140 },
  tall: { d: SHIELD_D.tall, fill: CLEAR, hl: 120 },
  mini: { d: SHIELD_D.mini, fill: 'rgba(30,32,36,.7)' },
  smoke: { d: SHIELD_D.short, fill: 'rgba(30,32,36,.72)', hl: 140 },
  tint: { d: SHIELD_D.tall, fill: 'rgba(70,120,200,.38)', hl: 120 },
  wide: { d: SHIELD_D.wide, fill: CLEAR, hl: 120 },
  flip: { d: SHIELD_D.short, fill: CLEAR, hl: 140, extra: () => `<path d="M556 108 C566 96 584 92 598 96 L598 104 C584 100 568 102 558 112 Z" fill="rgba(30,32,36,.75)"/>` },
  fairing: { extra: (S) => `<path d="M560 152 C556 132 556 116 560 104 C574 98 594 98 608 102 C612 118 614 134 612 150 Z" fill="${CLEAR}" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/>
   <path d="M556 218 C546 190 548 164 560 148 L614 144 C626 166 628 198 616 222 Z" fill="${S.main}"/><path d="M562 156 C574 150 596 148 612 150" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="3"/>
   <ellipse cx="614" cy="182" rx="6" ry="20" fill="#f4efc6"/><path d="M556 218 L616 222" stroke="${S.accent}" stroke-width="2"/>` },
  quarter: { extra: (S) => `<path d="M570 158 C566 144 566 134 570 126 L604 124 C606 136 608 148 606 158 Z" fill="rgba(30,32,36,.7)"/>
   <path d="M566 206 C558 186 560 166 570 154 L610 154 C618 170 618 192 610 208 Z" fill="${S.main}"/><ellipse cx="612" cy="181" rx="5" ry="17" fill="#f4efc6"/>` },
};

/** ハンドル: 曲げの形、グリップの付け根、ミラーのステー */
const BAR: Record<string, { d: string; grip: Pt; mirror: [Pt, Pt]; extra?: string }> = {
  pullback: { d: 'M544 138 C530 126 508 126 496 136', grip: { x: 496, y: 136 }, mirror: [{ x: 512, y: 130 }, { x: 525, y: 90 }] },
  ape: { d: 'M544 140 L536 76 C534 68 520 68 510 72 L500 78', grip: { x: 500, y: 78 }, mirror: [{ x: 518, y: 72 }, { x: 528, y: 38 }] },
  drag: { d: 'M544 140 L541 133 L500 134', grip: { x: 500, y: 134 }, mirror: [{ x: 514, y: 134 }, { x: 522, y: 98 }] },
  zbar: { d: 'M544 140 L540 112 L516 112 L512 94 L500 94', grip: { x: 500, y: 94 }, mirror: [{ x: 518, y: 112 }, { x: 526, y: 76 }] },
  tbar: { d: 'M544 140 L542 100 L500 100', grip: { x: 500, y: 100 }, mirror: [{ x: 514, y: 100 }, { x: 522, y: 66 }] },
  beach: { d: 'M544 140 C540 130 520 126 490 132 C482 134 478 140 476 146', grip: { x: 476, y: 146 }, mirror: [{ x: 512, y: 128 }, { x: 520, y: 96 }] },
  buckhorn: { d: 'M544 140 C548 120 540 104 524 104 C512 104 506 112 498 120', grip: { x: 498, y: 120 }, mirror: [{ x: 524, y: 104 }, { x: 532, y: 70 }] },
  tracker: { d: 'M544 140 L538 112 L500 108', grip: { x: 500, y: 108 }, mirror: [{ x: 512, y: 109 }, { x: 520, y: 76 }], extra: line(540, 124, 510, 121, CHROME, 3) },
  miniape: { d: 'M544 140 L538 102 C536 96 524 96 514 98 L502 102', grip: { x: 502, y: 102 }, mirror: [{ x: 520, y: 97 }, { x: 528, y: 64 }] },
  riser: { d: 'M546 140 L546 108 L500 110', grip: { x: 500, y: 110 }, mirror: [{ x: 514, y: 110 }, { x: 522, y: 78 }], extra: `<rect x="540" y="104" width="12" height="40" rx="3" fill="${CHROME}"/>` },
};

/** ヘッドライト: 枠の色、レンズの色、飾り */
const LIGHT_LENS = '#f4efc6';
const LIGHT: Record<string, { body?: string; lens?: string; small?: boolean; extra?: string }> = {
  round: {},
  bullet: { small: true },
  twin: { extra: line(570, 214, 592, 226, CHROME, 4) + `<circle cx="598" cy="228" r="10" fill="${CHROME}"/><ellipse cx="607" cy="228" rx="3" ry="9.5" fill="${LIGHT_LENS}"/>` },
  black: { body: '#1c1c1e' },
  visor: { extra: `<path d="M570 160 C586 150 606 154 616 166 L613 171 C602 161 588 159 574 165 Z" fill="#1c1c1e"/>` },
  yellow: { lens: '#ffcf3a' },
  led: { lens: '#e8f2ff', extra: `<ellipse cx="609" cy="180" rx="4" ry="16" fill="none" stroke="#ffffff" stroke-width="2"/><ellipse cx="609" cy="180" rx="2" ry="8" fill="#9fb8d6"/>` },
  cage: { extra: [602, 606, 610].map((x) => line(x, 162, x, 198, '#2b2d31', 1.6)).join('') + line(598, 180, 614, 180, '#2b2d31', 1.6) },
  dual: { small: true, extra: line(566, 198, 578, 208, CHROME, 4) + `<circle cx="586" cy="206" r="14" fill="${CHROME}"/><ellipse cx="599" cy="206" rx="4" ry="13" fill="${LIGHT_LENS}"/>` },
  spot: { extra: line(572, 212, 612, 212, CHROME, 4) + `<circle cx="592" cy="222" r="9" fill="#9aa0a8"/><circle cx="604" cy="224" r="10" fill="${CHROME}"/><ellipse cx="612" cy="224" rx="3" ry="9" fill="${LIGHT_LENS}"/>` },
};

/** フェンダー: 角度、外側と内側の半径、仕上げ */
interface Fender { a: [number, number]; ro: number; ri: number; chrome?: boolean; trim?: boolean; ribs?: boolean; orn?: boolean; tl?: number; ts?: number; rack?: boolean; high?: boolean }
const FFENDER: Record<string, Fender | null> = {
  deep: { a: [-22, -152], ro: 84, ri: 75 },
  short: { a: [-55, -125], ro: 84, ri: 75 },
  none: null,
  mini: { a: [-68, -112], ro: 84, ri: 75 },
  high: { a: [-50, -130], ro: 98, ri: 90, high: true },
  skirt: { a: [-8, -166], ro: 88, ri: 75 },
  chrome: { a: [-22, -152], ro: 84, ri: 75, chrome: true },
  trim: { a: [-22, -152], ro: 84, ri: 75, trim: true },
  sport: { a: [-42, -132], ro: 82, ri: 75 },
  ornament: { a: [-22, -152], ro: 84, ri: 75, orn: true },
};
const RFENDER: Record<string, Fender> = {
  deep: { a: [-38, -200], ro: 94, ri: 73, tl: -172, ts: -150 },
  bobbed: { a: [-40, -158], ro: 86, ri: 73, tl: -150, ts: -132 },
  chopped: { a: [-50, -140], ro: 84, ri: 73, tl: -132, ts: -118 },
  skirt: { a: [-30, -208], ro: 100, ri: 73, tl: -176, ts: -152 },
  chrome: { a: [-38, -200], ro: 94, ri: 73, tl: -172, ts: -150, chrome: true },
  trim: { a: [-38, -200], ro: 94, ri: 73, tl: -172, ts: -150, trim: true },
  ribbed: { a: [-38, -200], ro: 94, ri: 73, tl: -172, ts: -150, ribs: true },
  flat: { a: [-45, -170], ro: 82, ri: 74, tl: -156, ts: -140 },
  long: { a: [-34, -216], ro: 94, ri: 73, tl: -186, ts: -160 },
  rack: { a: [-40, -158], ro: 86, ri: 73, tl: -150, ts: -132, rack: true },
};

/** リム・スポークの形 */
function spokes(S: US, c: Pt, rr: number, hub: number, tr: number, tw: number) {
  const rc = S.rimColor;
  let g = '';
  const radial = (n: number, w: number, off = -90) => {
    for (let i = 0; i < n; i++) {
      const a = i * (360 / n) + off;
      g += poly([pol(c, hub, a - w), pol(c, rr - 2, a - w * 0.3), pol(c, rr - 2, a + w * 0.3), pol(c, hub, a + w)], rc);
    }
  };
  const laced = (n: number, w: number) => {
    for (let i = 0; i < n; i++) {
      const a = i * (360 / n), b = a + (i % 2 ? 24 : -24);
      const p = pol(c, hub, a), q = pol(c, rr - 2, b);
      g += line(p.x, p.y, q.x, q.y, rc, w);
    }
  };
  switch (S.wheel) {
    case 'spoke': laced(40, 0.9); break;
    case 'cast': radial(9, 9); break;
    case 'disc':
      g += `<circle cx="${c.x}" cy="${c.y}" r="${rr - 1}" fill="${rc}"/><circle cx="${c.x}" cy="${c.y}" r="${r1(rr * 0.66)}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="2"/>`;
      g += `<circle cx="${r1(c.x - rr * 0.28)}" cy="${r1(c.y - rr * 0.34)}" r="${r1(rr * 0.45)}" fill="rgba(255,255,255,.14)"/>`;
      break;
    case 'mag': radial(5, 16); break;
    case 'twist':
      for (let i = 0; i < 6; i++) {
        const a = i * 60 - 90;
        g += `<path d="M${pt(pol(c, hub, a))} Q${pt(pol(c, (hub + rr) / 2, a + 26))} ${pt(pol(c, rr - 2, a + 10))}" fill="none" stroke="${rc}" stroke-width="6" stroke-linecap="round"/>`;
      }
      break;
    case 'blade':
      for (let i = 0; i < 3; i++) {
        const a = i * 120 - 90;
        g += `<path d="M${pt(pol(c, hub, a - 24))} L${pt(pol(c, rr - 2, a + 6))} L${pt(pol(c, rr - 2, a + 26))} L${pt(pol(c, hub, a + 24))} Z" fill="${rc}"/>`;
      }
      break;
    case 'mesh':
      for (let i = 0; i < 12; i++) {
        const a = i * 30;
        for (const s of [-1, 1]) {
          const p = pol(c, hub, a), q = pol(c, rr - 2, a + s * 20);
          g += line(p.x, p.y, q.x, q.y, rc, 2.4);
        }
      }
      break;
    case 'artillery': radial(12, 7); break;
    case 'whitewall':
      g += `<circle cx="${c.x}" cy="${c.y}" r="${r1(tr - tw * 0.12)}" fill="none" stroke="#f2efe6" stroke-width="${r1(tw * 0.42)}"/>`;
      laced(40, 0.9);
      break;
    case 'lace': laced(72, 0.6); break;
  }
  return g;
}

function wheel(S: US, c: Pt, front: boolean) {
  const tr = front ? 68 : 60, tw = front ? 15 : 24, rr = front ? 57 : 46;
  let g = `<g data-part="wheel">`;
  g += `<circle cx="${c.x}" cy="${c.y}" r="${tr}" fill="none" stroke="${TIRE}" stroke-width="${tw}"/>`;
  g += `<circle cx="${c.x}" cy="${c.y}" r="${tr + tw / 2 - 3}" fill="none" stroke="#3a3a3a" stroke-width="1.4" stroke-dasharray="5 4"/>`;
  g += `<circle cx="${c.x}" cy="${c.y}" r="${rr}" fill="none" stroke="${S.rimColor}" stroke-width="5"/>`;
  const hub = front ? 14 : 20;
  g += spokes(S, c, rr, hub, tr, tw);
  if (front) {
    g += `<circle cx="${c.x}" cy="${c.y}" r="36" fill="none" stroke="#a7adb5" stroke-width="10"/>`;
    for (let i = 0; i < 14; i++) {
      const p = pol(c, 36, i * (360 / 14));
      g += `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="1.7" fill="#5b6067"/>`;
    }
    const k = pol(c, 34, -150);
    g += `<rect x="${r1(k.x - 8)}" y="${r1(k.y - 13)}" width="16" height="26" rx="5" fill="#9aa0a8" transform="rotate(-30 ${r1(k.x)} ${r1(k.y)})"/>`;
  } else {
    g += `<circle cx="${c.x}" cy="${c.y}" r="26" fill="#9aa0a8"/><circle cx="${c.x}" cy="${c.y}" r="20" fill="none" stroke="#7d838b" stroke-width="2"/>`;
  }
  g += `<circle cx="${c.x}" cy="${c.y}" r="${hub - 2}" fill="#c3c8ce"/><circle cx="${c.x}" cy="${c.y}" r="4.5" fill="#2d2f33"/></g>`;
  return g;
}

const BLACK = '#1f2023';
const blackPipe = (d: string, w: number) =>
  `<path d="${d}" fill="none" stroke="${BLACK}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#4a4d52" stroke-width="${Math.max(1.5, w * 0.25)}" stroke-linecap="round" transform="translate(0 -${r1(w * 0.2)})"/>`;

function muffler(x1: number, y: number, x2: number, h: number, body = CHROME, hi = CHROME_HI) {
  return `<path d="M${x1} ${y - h} L${x2 + 7} ${y - h + 1.5} L${x2} ${y + h - 1} L${x1} ${y + h} Z" fill="${body}"/>` +
    line(x1, y - h * 0.45, x2 + 6, y - h * 0.4, hi, 3) + line(x1 - 2, y - h, x1 - 2, y + h, '#8e949c', 2.5) +
    `<ellipse cx="${x2 + 3.5}" cy="${y}" rx="2.6" ry="${h - 1.5}" fill="#4a4d52"/>`;
}

function fishtail(x: number, y: number) {
  return `<path d="M${x} ${y - 6} L${x - 38} ${y - 14} C${x - 46} ${y - 4} ${x - 46} ${y + 6} ${x - 38} ${y + 12} L${x} ${y + 6} Z" fill="${CHROME}"/>` + line(x, y - 3, x - 38, y - 9, CHROME_HI, 2.5);
}

const megaphone = (x: number, y: number) =>
  `<path d="M${x} ${y - 7} L${x - 110} ${y - 15} L${x - 110} ${y + 15} L${x} ${y + 7} Z" fill="${CHROME}"/>` + line(x, y - 4, x - 108, y - 9, CHROME_HI, 2.5) + `<ellipse cx="${x - 110}" cy="${y}" rx="4" ry="15" fill="#4a4d52"/>`;
const slash = (x1: number, y: number, x2: number, h: number) =>
  `<path d="M${x1} ${y - h} L${x2 - 14} ${y - h + 1} L${x2 + 8} ${y + h} L${x1} ${y + h} Z" fill="${CHROME}"/>` + line(x1, y - h * 0.4, x2 - 10, y - h * 0.4, CHROME_HI, 3) +
  `<path d="M${x2 - 14} ${y - h + 1} L${x2 + 8} ${y + h} L${x2 + 2} ${y + h} L${x2 - 18} ${y - h + 2} Z" fill="#4a4d52"/>`;

const LOW = 'M484 262 C508 288 502 348 462 356 L262 356', UP = 'M366 262 C342 270 338 300 306 306 L262 306';
function exhaust(S: US) {
  // マフラーは車体の右側に付くので、左側面からは見えない
  if (S.view === 'left') return '';
  switch (S.exhaust) {
    case 'stagger':
      return pipe(LOW, 12) + muffler(262, 356, 120, 10) + pipe(UP, 12) + muffler(262, 306, 126, 10);
    case 'fishtail':
      return pipe('M484 262 C508 288 502 348 462 356 L176 352', 12) + fishtail(176, 352) +
        pipe('M366 262 C342 270 338 300 306 306 L182 300', 12) + fishtail(182, 300);
    case 'drag':
      return pipe('M484 262 C506 286 498 326 462 330 L236 318', 11) + `<ellipse cx="236" cy="318" rx="2.5" ry="5" fill="#3a3c40"/>` +
        pipe('M366 262 C344 268 334 290 304 292 L242 288', 11) + `<ellipse cx="242" cy="288" rx="2.5" ry="5" fill="#3a3c40"/>`;
    case 'shotgun':
      return pipe('M484 262 C508 288 500 340 462 344 L150 338', 14) + `<ellipse cx="150" cy="338" rx="3" ry="6.5" fill="#3a3c40"/>` +
        pipe('M366 262 C344 270 340 316 300 322 L156 320', 14) + `<ellipse cx="156" cy="320" rx="3" ry="6.5" fill="#3a3c40"/>`;
    case 'turnout':
      return pipe('M484 262 C508 288 502 348 462 356 L312 356 C300 356 294 362 292 372', 12) + `<ellipse cx="292" cy="373" rx="6" ry="2.5" fill="#3a3c40"/>` +
        pipe('M366 262 C342 270 338 300 306 306 L300 306 C290 306 286 314 284 324', 12) + `<ellipse cx="284" cy="325" rx="6" ry="2.5" fill="#3a3c40"/>`;
    case 'slash':
      return pipe(LOW, 12) + slash(262, 356, 130, 10) + pipe(UP, 12) + slash(262, 306, 136, 10);
    case 'megaphone':
      return pipe(LOW, 12) + megaphone(262, 356) + pipe(UP, 12) + megaphone(262, 306);
    case 'black':
      return blackPipe(LOW, 12) + muffler(262, 356, 120, 10, BLACK, '#4a4d52') + blackPipe(UP, 12) + muffler(262, 306, 126, 10, BLACK, '#4a4d52');
    case 'twoone':
      return pipe('M484 262 C508 288 502 340 462 346 L300 342', 12) + pipe('M366 262 C342 270 338 300 332 318 C326 334 316 342 300 342', 12) + muffler(300, 342, 140, 13);
    case 'upsweep':
      return pipe(LOW, 12) + `<g transform="rotate(10 262 356)">${muffler(262, 356, 130, 10)}</g>` + pipe(UP, 12) + `<g transform="rotate(10 262 306)">${muffler(262, 306, 136, 10)}</g>`;
  }
  return '';
}

/** エンジンの色の組み合わせ: フィン、フィンの縁、カバー、カバーの光、クランクケース、中心、光の強さ */
const ENGINE: Record<string, [string, string, string, string, string, string, number]> = {
  chrome: ['#3a3d42', '#a9afb7', CHROME, CHROME_HI, '#9ea4ac', '#7d838b', 1],
  black: [BLACK, '#6f747b', '#2c2e32', '#4a4d53', '#2a2c30', '#1d1e21', 0.35],
  cut: [BLACK, '#e3e6ea', '#2c2e32', '#c9ced4', '#2a2c30', '#7d838b', 0.8],
  twotone: [BLACK, '#6f747b', CHROME, CHROME_HI, '#2a2c30', '#7d838b', 1],
  bronze: ['#3b2f22', '#b08a55', '#9c7442', '#d8b27a', '#6e5233', '#5a4228', 0.7],
  gold: ['#2a2620', '#d8b04a', '#c79a2b', '#f0d27a', '#8c6c22', '#6e5418', 0.8],
  raw: ['#8e949b', '#c3c8ce', '#b9bdc2', '#dfe2e5', '#a4a9af', '#7d838b', 0.5],
  red: [BLACK, '#6f747b', '#a3121c', '#d84650', '#2a2c30', '#1d1e21', 0.5],
  copper: ['#3a2a22', '#c27a4e', '#b0643a', '#e3a27a', '#7a4a2e', '#5a3622', 0.7],
  gunmetal: ['#2f3338', '#8a9098', '#4d5560', '#7d858f', '#3b4048', '#2d3136', 0.5],
};

function engine(S: US) {
  const [fin, edge, cover, coverHi, cs, hub, shine] = ENGINE[S.engine] ?? ENGINE.chrome;
  const cyl = (a: number) => {
    let f = '';
    for (let y = 242; y < 302; y += 6) f += line(395, y, 455, y, edge, 2.2);
    return `<g transform="rotate(${a} 425 318)"><rect x="401" y="236" width="48" height="70" rx="3" fill="${fin}"/>${f}<rect x="395" y="220" width="60" height="21" rx="7" fill="${cover}"/><rect x="401" y="224" width="48" height="4" rx="2" fill="${coverHi}"/></g>`;
  };
  return `<g data-part="engine">${cyl(-32)}${cyl(32)}
  <path d="M356 300 L494 298 C510 314 504 352 482 358 L376 360 C352 354 346 318 356 300 Z" fill="${cs}"/>
  <ellipse cx="450" cy="332" rx="28" ry="19" fill="${cover}"/><ellipse cx="444" cy="326" rx="16" ry="7" fill="${coverHi}" opacity=".7"/>
  <ellipse cx="378" cy="334" rx="18" ry="14" fill="${cover}"/><ellipse cx="374" cy="330" rx="9" ry="4" fill="${coverHi}" opacity=".7"/>
  <circle cx="425" cy="264" r="26" fill="${cover}"/><circle cx="425" cy="264" r="19" fill="none" stroke="${coverHi}" stroke-width="3"/><circle cx="425" cy="264" r="9" fill="${hub}"/>
  <path d="M410 250 A20 20 0 0 1 436 246" fill="none" stroke="${CHROME_HI}" stroke-width="2.5" opacity="${shine}"/></g>`;
}

function fenderLivery(S: US, c: Pt, a1: number, a2: number, rm: number, front: boolean) {
  const d = a2 > a1 ? 1 : -1;
  const stripe = (inset: number, color: string, w: number) => `<path d="${arc(c, rm, a1 + d * inset, a2 - d * inset)}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
  let o = '';
  if (S.livery === 'panel') o += stripe(6, S.sub, 4);
  if (S.livery === 'pinstripe') o += stripe(5, S.accent, 1.5);
  if (S.livery === 'stripe' || S.livery === 'scallop') o += stripe(4, S.sub, 6) + stripe(4, S.accent, 1.2);
  if (S.livery === 'gold') o += stripe(5, '#c79a2b', 2.2);
  if (S.livery === 'twotone') o += `<path d="${arc(c, rm + 2, a1, a2)}" fill="none" stroke="${S.sub}" stroke-width="5"/>`;
  if (S.livery === 'flame' && front) o += `<path d="M${pt(pol(c, 96, -8))} L${pt(pol(c, 96, -58))} L${pt(pol(c, 79, -76))} L${pt(pol(c, 74, -60))} L${pt(pol(c, 84, -62))} L${pt(pol(c, 72, -44))} L${pt(pol(c, 80, -38))} L${pt(pol(c, 70, -26))} Z" fill="${S.sub}" stroke="${S.accent}" stroke-width="1.5"/>`;
  return o;
}

/** タンクのグラフィック(タンクの形で切り抜く) */
function tankLivery(S: US, panel: [number, number, number, number]) {
  const [px, py, prx, pry] = panel;
  const ell = (rx: number, ry: number, fill: string, stroke: string, w: number) =>
    `<ellipse cx="${px}" cy="${py}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" transform="rotate(-3 ${px} ${py})"/>`;
  switch (S.livery) {
    case 'panel': return ell(prx, pry, S.sub, S.accent, 1.8);
    case 'pinstripe': return ell(prx, pry, 'none', S.accent, 1.6) + ell(prx - 7, Math.max(3, pry - 4), 'none', S.accent, 0.9);
    case 'flame': return `<path d="${FLAME}" fill="${S.sub}" stroke="${S.accent}" stroke-width="1.8"/>`;
    case 'scallop': return `<path d="M570 158 L468 168 L540 176 L456 186 L540 192 L470 202 L570 208 Z" fill="${S.sub}" stroke="${S.accent}" stroke-width="1.6"/>`;
    case 'stripe': return line(380, 190, 570, 184, S.sub, 9) + line(380, 184, 570, 178, S.accent, 1.5) + line(380, 196, 570, 190, S.accent, 1.5);
    case 'twotone': return `<polygon points="380,194 570,188 570,230 380,230" fill="${S.sub}"/>` + line(380, 194, 570, 188, S.accent, 2);
    case 'tribal': return `<path d="M572 168 C536 164 502 172 466 190 C486 182 500 184 484 198 C506 188 522 188 512 202 C532 190 552 188 572 196 Z" fill="${S.sub}" stroke="${S.accent}" stroke-width="1.6"/>`;
    case 'gold': return ell(prx, pry, S.sub, '#c79a2b', 3.5) + ell(prx - 6, Math.max(3, pry - 4), 'none', '#f0d27a', 1);
    case 'fade': return `<linearGradient id="amFade" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${S.sub}"/><stop offset="1" stop-color="${S.sub}" stop-opacity="0"/></linearGradient><rect x="380" y="140" width="190" height="80" fill="url(#amFade)"/>`;
  }
  return '';
}

/** シーシーバー: ステーの先端と背もたれ(なしは null) */
function sissy(S: US) {
  const bar = (tx: number, ty: number, color = CHROME, hi = CHROME_HI) => line(254, 238, tx, ty, color, 5) + line(254, 238, tx, ty, hi, 1.5);
  const pad = (x: number, y: number, w: number, h: number, fill = S.seatColor) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}" transform="rotate(-7 ${x + w / 2} ${y + h / 2})"/>`;
  const rack = line(254, 232, 196, 224, CHROME, 4) + line(196, 224, 200, 240, CHROME, 3) + line(222, 228, 224, 242, CHROME, 3);
  switch (S.sissy) {
    case 'short': return bar(246, 176) + pad(232, 170, 24, 32);
    case 'tall': return bar(238, 116) + pad(224, 120, 24, 40);
    case 'mid': return bar(242, 146) + pad(228, 146, 24, 36);
    case 'rack': return rack + bar(238, 116) + pad(224, 120, 24, 40);
    case 'loop': return `<path d="M254 238 C246 200 234 160 242 138 C250 124 266 136 262 170 L258 238" fill="none" stroke="${CHROME}" stroke-width="5" stroke-linecap="round"/><path d="M254 238 C246 200 234 160 242 138" fill="none" stroke="${CHROME_HI}" stroke-width="1.5"/>`;
    case 'black': return bar(246, 176, '#1c1c1e', '#4a4d52') + pad(232, 170, 24, 32);
    case 'wide': return bar(246, 176) + pad(222, 164, 38, 40);
    case 'curved': return `<path d="M254 238 C252 204 232 176 238 132" fill="none" stroke="${CHROME}" stroke-width="5" stroke-linecap="round"/>` + pad(222, 128, 24, 38);
    case 'luggage': return bar(238, 116) + pad(224, 120, 24, 40) + `<rect x="258" y="196" width="44" height="24" rx="11" fill="#5b4a32"/>` + line(270, 196, 270, 220, '#2b2116', 3) + line(290, 196, 290, 220, '#2b2116', 3);
  }
  return '';
}

/** サドルバッグ */
const LEATHER = 'M160 238 L262 238 C268 238 270 244 270 250 L266 284 C264 292 258 294 250 294 L176 294 C166 294 162 288 160 280 Z';
function bags(S: US) {
  const studs = (y: number, from = 170, to = 264, step = 12) => {
    let o = '';
    for (let x = from; x < to; x += step) o += `<circle cx="${x}" cy="${y}" r="1.6" fill="${CHROME}"/>`;
    return o;
  };
  const leather = (fill: string) => `<path d="${LEATHER}" fill="${fill}"/><path d="M160 238 L262 238 C268 238 270 244 270 250 L268 262 L162 262 Z" fill="rgba(0,0,0,.22)"/>
   <rect x="188" y="244" width="8" height="34" rx="2" fill="rgba(0,0,0,.35)"/><rect x="232" y="244" width="8" height="34" rx="2" fill="rgba(0,0,0,.35)"/>
   <rect x="186" y="266" width="12" height="8" rx="1.5" fill="none" stroke="${CHROME}" stroke-width="2"/><rect x="230" y="266" width="12" height="8" rx="1.5" fill="none" stroke="${CHROME}" stroke-width="2"/>`;
  switch (S.bags) {
    case 'leather': return leather(S.seatColor) + studs(258);
    case 'hard': return `<path d="M156 236 L266 236 C272 236 274 242 274 250 L270 288 C268 296 260 298 250 298 L174 298 C164 298 158 292 156 282 Z" fill="${S.main}"/>
   <path d="M156 252 L274 252" stroke="${S.accent}" stroke-width="2"/><path d="M158 240 C190 236 240 236 270 240" stroke="rgba(255,255,255,.3)" stroke-width="3" fill="none"/><rect x="206" y="248" width="14" height="8" rx="2" fill="${CHROME}"/>`;
    case 'fringe': {
      let f = '';
      for (let x = 168; x < 262; x += 6) f += line(x, 292, x - 3, 312, S.seatColor, 2);
      return leather(S.seatColor) + f;
    }
    case 'studded': return leather(S.seatColor) + studs(250) + studs(258) + studs(286, 176, 256, 10) + `<circle cx="214" cy="272" r="6" fill="${CHROME}"/><circle cx="214" cy="272" r="3" fill="#7d838b"/>`;
    case 'swingarm': return `<path d="M260 292 L320 292 C326 292 328 298 326 304 L322 318 C320 322 316 324 310 324 L268 324 C262 324 258 320 258 314 Z" fill="${S.seatColor}"/>` +
      `<rect x="284" y="292" width="7" height="28" rx="2" fill="rgba(0,0,0,.35)"/><rect x="282" y="306" width="11" height="7" rx="1.5" fill="none" stroke="${CHROME}" stroke-width="2"/>`;
    case 'canvas': return leather('#6b6a4a') + line(170, 250, 262, 250, '#3f3e2a', 2);
    case 'toolroll': return `<rect x="192" y="222" width="52" height="20" rx="10" fill="${S.seatColor}" transform="rotate(-10 218 232)"/>` + line(206, 222, 208, 242, 'rgba(0,0,0,.4)', 3) + line(228, 219, 230, 239, 'rgba(0,0,0,.4)', 3);
    case 'slant': return `<path d="M170 236 L262 236 C268 236 270 242 268 250 L252 292 C250 296 246 298 240 298 L186 298 C176 298 170 292 168 284 Z" fill="${S.seatColor}"/>
   <path d="M170 236 L262 236 C268 236 270 242 268 250 L266 256 L168 256 Z" fill="rgba(0,0,0,.22)"/>` + studs(252, 178, 262, 12) + `<rect x="210" y="262" width="12" height="8" rx="1.5" fill="none" stroke="${CHROME}" stroke-width="2"/>`;
    case 'mini': return `<path d="M188 240 L254 240 C260 240 262 246 262 252 L258 276 C256 282 252 284 246 284 L200 284 C192 284 188 280 188 272 Z" fill="${S.seatColor}"/>
   <path d="M188 240 L254 240 C260 240 262 246 262 252 L260 258 L188 258 Z" fill="rgba(0,0,0,.22)"/><rect x="219" y="262" width="12" height="8" rx="1.5" fill="none" stroke="${CHROME}" stroke-width="2"/>`;
  }
  return '';
}

function fenderPaint(S: US, f: Fender, d: string, clip: string, c: Pt, front: boolean) {
  let o = `<path d="${d}" fill="${f.chrome ? CHROME : S.main}"/>`;
  if (!f.chrome) o += `<g clip-path="url(#${clip})">${fenderLivery(S, c, f.a[0], f.a[1], (f.ro + f.ri) / 2, front)}</g>`;
  if (f.trim) o += `<path d="${arc(c, f.ro - 1.5, f.a[0] + (front ? -2 : -2), f.a[1] + 2)}" fill="none" stroke="${CHROME_HI}" stroke-width="2.5"/>`;
  if (f.ribs) for (let a = f.a[0] - 18; a > f.a[1] + 10; a -= 18) { const p = pol(c, f.ri + 2, a), q = pol(c, f.ro - 2, a); o += line(p.x, p.y, q.x, q.y, CHROME, 2.5); }
  if (f.orn) { const p = pol(c, f.ro + 2, f.a[0] - 12); o += `<ellipse cx="${r1(p.x)}" cy="${r1(p.y)}" rx="9" ry="4" fill="${CHROME}" transform="rotate(${f.a[0] + 78} ${r1(p.x)} ${r1(p.y)})"/>`; }
  return o;
}

export function drawAmerican(spec: Spec, wheelbase: string): string {
  const S = spec as unknown as US;
  const dy = S.lower, RA = { x: 190, y: 328 }, FA = { x: 628, y: 324 };
  const T = TANK[S.tank] ?? TANK.teardrop;
  const R = RFENDER[S.rearFender] ?? RFENDER.deep;
  const RF = band(RA, R.ro, R.ri, R.a[0], R.a[1]);
  const F = S.frontFender in FFENDER ? FFENDER[S.frontFender] : FFENDER.deep;
  const FF = F ? band(FA, F.ro, F.ri, F.a[0], F.a[1]) : null;
  let o = `<defs><clipPath id="tankClip"><path d="${T.d}"/></clipPath><clipPath id="rfClip"><path d="${RF}"/></clipPath>${FF ? `<clipPath id="ffClip"><path d="${FF}"/></clipPath>` : ''}</defs>`;
  o += ground(RA, FA, wheelbase);
  o += wheel(S, RA, false) + wheel(S, FA, true);
  // リアフェンダー
  const st = pol(RA, 75, -128);
  o += `<g data-part="rearFender">${line(RA.x, RA.y, st.x, st.y, CHROME, 7)}${fenderPaint(S, R, RF, 'rfClip', RA, false)}
   <path d="${arc(RA, R.ro - 2, R.a[0] - 4, -120)}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2"/>`;
  if (R.rack) {
    o += `<path d="${arc(RA, R.ro + 12, -60, -140)}" fill="none" stroke="${CHROME}" stroke-width="3.5"/>` + [-60, -86, -112, -140].map((a) => { const p = pol(RA, R.ro + 12, a), q = pol(RA, R.ro, a); return line(p.x, p.y, q.x, q.y, CHROME, 2.5); }).join('');
  }
  const tl = pol(RA, R.ro + 2, R.tl ?? -172);
  o += `<rect x="${r1(tl.x - 6)}" y="${r1(tl.y - 5)}" width="12" height="9" rx="3" fill="#c81e2b"/>`;
  const ts = pol(RA, R.ro + 4, R.ts ?? -150);
  o += `<ellipse cx="${r1(ts.x - 6)}" cy="${r1(ts.y)}" rx="5" ry="3.5" fill="#f0a020"/></g>`;
  o += swingarm({ x: 340, y: 314 + dy }, RA, S.frameColor, 10, 7);
  // 車体(後ろ側)
  o += `<g transform="translate(0 ${dy})">`;
  o += `<g data-part="frame" fill="none" stroke="${S.frameColor}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">
   <path d="M548 168 L338 214"/><path d="M552 208 L520 300 L500 350 L356 352 L340 314 L338 214"/><path d="M338 232 L236 240" stroke-width="6"/>
   <line x1="546" y1="152" x2="552" y2="214" stroke-width="16"/></g>`;
  o += engine(S);
  o += `<g data-part="exhaust">${exhaust(S)}</g>`;
  o += `<rect x="462" y="342" width="52" height="7" rx="3" fill="#232427"/>` + line(464, 342, 512, 342, CHROME, 2);
  o += `</g>`;
  // フロントフェンダーとフォーク
  if (F && FF) {
    o += `<g data-part="frontFender">`;
    if (F.high) { const a = pol(FA, F.ri, F.a[0] + 6), b = pol(FA, F.ri, F.a[1] - 6); o += line(FA.x, FA.y, a.x, a.y, CHROME, 3) + line(FA.x, FA.y, b.x, b.y, CHROME, 3); }
    o += fenderPaint(S, F, FF, 'ffClip', FA, true) + `<path d="${arc(FA, F.ro - 2, F.a[0] - 4, F.a[1] + 30)}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2"/></g>`;
  }
  const FT = { x: 548, y: 150 + dy }, LC = lerp(FT, FA, 0.2), SL = lerp(FT, FA, 0.62);
  o += `<g data-part="fork">${line(FT.x, FT.y, FA.x, FA.y, CHROME, 12)}${line(FT.x + 3, FT.y, FA.x + 3, FA.y, CHROME_HI, 2.5)}${line(SL.x, SL.y, FA.x, FA.y, '#c3c8ce', 16)}
   ${line(FT.x - 16, FT.y + 4, FT.x + 14, FT.y - 2, CHROME, 9)}${line(LC.x - 16, LC.y + 4, LC.x + 14, LC.y - 2, CHROME, 9)}</g>`;
  // 車体(前側)
  o += `<g transform="translate(0 ${dy})">`;
  // シーシーバー(シートの後ろ)
  const sb = sissy(S);
  if (sb) o += `<g data-part="sissy">${sb}</g>`;
  // タンク
  o += `<g data-part="paint"><path d="${T.d}" fill="${S.main}"/><g clip-path="url(#tankClip)">${tankLivery(S, T.panel)}</g>
   <path d="${T.hl}" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="3" stroke-linecap="round"/>
   <rect x="500" y="${T.cap - 4}" width="16" height="6" rx="3" fill="${CHROME}"/></g>`;
  // シート
  const seat = SEAT[S.seat] ?? SEAT.step;
  o += `<g data-part="seat"><path d="${seat.d}" fill="${S.seatColor}"/>`;
  if (seat.springs) o += `<path d="M342 218 l-6 4 l12 4 l-12 4 l12 4 l-6 4" fill="none" stroke="${CHROME}" stroke-width="2.5"/><path d="M386 220 l-6 4 l12 4 l-6 4" fill="none" stroke="${CHROME}" stroke-width="2.5"/>`;
  else o += `<path d="M398 208 C378 216 350 224 324 222" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>` + line(238, 220, 308, 234, CHROME, 2.5);
  if (seat.deco) o += seat.deco(S);
  o += `</g>`;
  // サドルバッグ
  const bg = bags(S);
  if (bg) o += `<g data-part="bags">${bg}</g>`;
  // ハンドルとミラー
  const B = BAR[S.bar] ?? BAR.pullback, g = B.grip, [m1, m2] = B.mirror;
  o += `<g data-part="bar">` + line(546, 156, 544, 138, CHROME, 6) + (B.extra ?? '') +
    `<path d="${B.d}" fill="none" stroke="${CHROME}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` +
    line(g.x, g.y, g.x - 20, g.y + 2, '#141414', 11) + line(g.x + 4, g.y + 2, g.x - 10, g.y + 14, CHROME, 2) +
    line(m1.x, m1.y, m2.x, m2.y, CHROME, 2.5) + `<ellipse cx="${m2.x + 2}" cy="${m2.y - 4}" rx="10" ry="8" fill="${CHROME}"/></g>`;
  // ヘッドライト
  const L0 = { x: 564, y: 185 }, Lt = LIGHT[S.light] ?? LIGHT.round, body = Lt.body ?? CHROME, lens = Lt.lens ?? LIGHT_LENS;
  o += `<g data-part="light">`;
  if (Lt.small) o += line(L0.x, L0.y, 574, 180, CHROME, 4) + `<circle cx="584" cy="178" r="14" fill="${body}"/><path d="M574 170 A12 12 0 0 1 590 167" fill="none" stroke="${CHROME_HI}" stroke-width="2.5"/><ellipse cx="597" cy="178" rx="4" ry="13" fill="${lens}"/>`;
  else o += line(L0.x, L0.y, 574, 182, CHROME, 4) + `<circle cx="590" cy="180" r="22" fill="${body}"/><path d="M574 168 A20 20 0 0 1 598 162" fill="none" stroke="${CHROME_HI}" stroke-width="3" opacity="${Lt.body ? 0.35 : 1}"/><ellipse cx="609" cy="180" rx="6" ry="21" fill="${lens}"/>`;
  if (Lt.extra) o += Lt.extra;
  o += line(566, 198, 578, 203, CHROME, 2.5) + `<ellipse cx="582" cy="204" rx="6" ry="4" fill="#f0a020"/></g>`;
  // ウインドシールド
  const Sh = SHIELD[S.shield] ?? SHIELD.none;
  if (Sh.d || Sh.extra) {
    o += `<g data-part="shield">`;
    if (Sh.d) {
      const h = Sh.hl ?? 150;
      o += `<path d="${Sh.d}" fill="${Sh.fill}" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/>` + line(566, 176, 560, 160, CHROME, 3) + line(605, 176, 603, 160, CHROME, 3) +
        `<path d="M562 ${h} C566 ${h - 20} 572 ${h - 34} 580 ${h - 40}" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="2"/>`;
    }
    if (Sh.extra) o += Sh.extra(S);
    o += `</g>`;
  }
  o += `</g>`;
  return o;
}

/** シート高(mm) */
export const seatHeightOf = (seat: string) => SEAT[seat]?.height ?? 695;
