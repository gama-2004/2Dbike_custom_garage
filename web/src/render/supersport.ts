/* スーパースポーツの描画(viewBox 0 0 800 440) */
import type { Spec } from '../catalog/types';
import { CHROME, CHROME_HI, DARK, TIRE, arc, band, ground, lerp, line, pipe, pol, poly, pt, r1, swingarm, type Pt } from './svg';

interface SS {
  cowl: string; screen: string; light: string; livery: string; bar: string; mirror: string;
  exhaust: string; tail: string; seat: string; wheel: string;
  main: string; sub: string; accent: string; frameColor: string; seatColor: string;
  rimColor: string; forkColor: string; caliperColor: string;
  rimStripe: boolean; zekken: boolean; number: number; lower: number;
  /** 左側面を描くときだけ 'left' */
  view?: string;
}

const CARBON = 'url(#ssCarbon)';
const DEFS = `<pattern id="ssCarbon" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#26272b"/><path d="M0 0h3v3H0zM3 3h3v3H3z" fill="#4d5057"/></pattern>
 <linearGradient id="ssBurnt" x1="0" x2="1"><stop offset="0" stop-color="#c9a24a"/><stop offset=".45" stop-color="#7a4fa8"/><stop offset="1" stop-color="#2f62b5"/></linearGradient>`;

const P: Record<string, string> = {
  tank: 'M384 196 C386 168 420 150 462 144 C488 140 506 144 510 152 L474 196 Z',
  tail: 'M392 210 L302 196 L258 179 C240 172 222 161 204 148 L207 161 C222 183 258 207 304 223 L364 236 Z',
  single: 'M306 198 L258 181 L255 172 C272 160 300 166 306 184 Z',
  upper: 'M498 130 C545 124 592 158 614 192 L602 206 C580 214 560 224 548 240 L528 262 L440 262 L412 232 L388 208 L468 192 L494 152 Z',
  lower: 'M528 262 L502 300 C490 330 465 344 420 342 L368 336 C352 326 354 305 370 295 L398 262 Z',
  rocket: 'M500 128 C552 120 604 146 622 184 C624 198 612 210 596 214 C576 222 558 232 548 246 L528 262 L440 262 L412 232 L388 208 L468 192 L494 152 Z',
  tourer: 'M494 124 C548 114 602 150 622 192 L612 214 C590 226 566 238 548 252 L514 292 L452 300 L412 232 L388 208 L468 192 L492 150 Z',
  belly: 'M398 332 L500 304 C494 334 468 348 424 348 L390 344 Z',
  bikini: 'M538 148 C556 136 584 144 594 168 C598 186 590 196 576 200 L546 198 Z',
  shroud: 'M466 196 L516 186 L530 246 L488 258 L458 232 Z',
  nakedFace: 'M534 150 L572 156 L580 192 L546 196 Z',
};

/** カウル: 上下のカウルの形と、上に重ねる飾り。naked はネイキッド扱い(スクリーンなし・ライトとミラーはむき出し) */
const COWL: Record<string, { naked?: boolean; upper?: string; lower?: string; carbonLower?: boolean; extra?: string }> = {
  full: { upper: 'upper', lower: 'lower' },
  half: { upper: 'upper' },
  naked: { naked: true },
  winglet: { upper: 'upper', lower: 'lower', extra: '<path d="M546 182 L590 172 L596 180 L552 192 Z" fill="#1b1c1f"/><path d="M552 198 L592 190 L596 197 L556 206 Z" fill="#1b1c1f"/>' },
  carbon: { upper: 'upper', lower: 'lower', carbonLower: true },
  rocket: { upper: 'rocket' },
  tourer: { upper: 'tourer', extra: '<path d="M470 272 L530 262 L520 286 L466 292 Z" fill="#18191b"/>' },
  bikini: { naked: true },
  duct: { upper: 'upper', lower: 'lower', extra: '<path d="M566 196 L600 203 L594 214 L560 207 Z" fill="#0e0e10"/><path d="M420 300 L448 296 M424 312 L452 308 M428 324 L456 320" stroke="#18191b" stroke-width="4" stroke-linecap="round"/>' },
  under: { upper: 'upper', extra: '' },
};

const SCREEN_D: Record<string, string> = {
  low: 'M520 132 C538 118 556 112 576 114 L592 156 C572 146 545 136 520 132 Z',
  std: 'M512 130 C528 110 552 98 572 100 L592 156 C572 146 540 134 512 130 Z',
  tall: 'M506 130 C516 92 544 68 566 68 L592 156 C570 146 538 134 506 130 Z',
  mini: 'M524 134 C540 126 556 122 572 124 L590 156 C572 148 548 138 524 134 Z',
  double: 'M512 130 C518 112 530 104 544 106 C550 94 566 90 578 98 L592 156 C572 146 540 134 512 130 Z',
  touring: 'M500 132 C504 84 532 50 560 46 L594 156 C570 146 536 134 500 132 Z',
};
const GLASS = 'rgba(38,46,58,.62)';
const SCREEN: Record<string, { d: string; fill: string; stroke?: string; extra?: string }> = {
  low: { d: SCREEN_D.low, fill: GLASS },
  std: { d: SCREEN_D.std, fill: GLASS },
  tall: { d: SCREEN_D.tall, fill: GLASS },
  mini: { d: SCREEN_D.mini, fill: 'rgba(20,22,26,.8)' },
  double: { d: SCREEN_D.double, fill: GLASS },
  smoke: { d: SCREEN_D.std, fill: 'rgba(16,17,20,.88)' },
  clear: { d: SCREEN_D.std, fill: 'rgba(190,215,235,.38)', stroke: 'rgba(255,255,255,.6)' },
  iridium: { d: SCREEN_D.std, fill: 'rgba(80,46,150,.62)', stroke: 'rgba(255,196,90,.75)' },
  spoiler: { d: SCREEN_D.std, fill: GLASS, extra: '<path d="M564 100 L580 95 L586 104 L572 107 Z" fill="#1b1c1f"/>' },
  touring: { d: SCREEN_D.touring, fill: 'rgba(120,150,180,.42)' },
};

/** ハンドル: 図と、グリップの端(バーエンドミラー)、ミラーの付け根(ネイキッドのとき) */
const BAR: Record<string, { d: string; grip: Pt; mount: Pt }> = {
  clip: { d: line(522, 162, 494, 167, DARK, 6) + line(494, 167, 478, 170, '#121212', 11) + line(502, 168, 486, 179, CHROME, 2), grip: { x: 474, y: 171 }, mount: { x: 500, y: 166 } },
  bar: { d: line(526, 150, 521, 124, DARK, 6) + line(521, 124, 489, 120, '#3a3d42', 6) + line(489, 120, 474, 118, '#121212', 11) + line(496, 122, 480, 132, CHROME, 2), grip: { x: 470, y: 118 }, mount: { x: 506, y: 122 } },
  clipup: { d: line(522, 156, 496, 158, DARK, 6) + line(496, 158, 480, 158, '#121212', 11) + line(503, 160, 488, 170, CHROME, 2), grip: { x: 476, y: 158 }, mount: { x: 500, y: 156 } },
  clipdown: { d: line(522, 168, 494, 176, DARK, 6) + line(494, 176, 478, 181, '#121212', 11) + line(502, 177, 488, 189, CHROME, 2), grip: { x: 474, y: 182 }, mount: { x: 500, y: 174 } },
  superbike: { d: line(526, 150, 524, 136, DARK, 6) + line(524, 136, 490, 134, '#3a3d42', 6) + line(490, 134, 474, 133, '#121212', 11) + line(497, 136, 482, 146, CHROME, 2), grip: { x: 470, y: 133 }, mount: { x: 506, y: 134 } },
  tracker: { d: line(526, 150, 520, 110, DARK, 6) + line(520, 110, 486, 104, '#3a3d42', 6) + line(522, 124, 500, 120, '#3a3d42', 3) + line(486, 104, 470, 101, '#121212', 11) + line(493, 106, 478, 116, CHROME, 2), grip: { x: 466, y: 101 }, mount: { x: 504, y: 106 } },
  drag: { d: line(526, 150, 525, 141, DARK, 6) + line(525, 141, 488, 142, '#3a3d42', 6) + line(488, 142, 472, 142, '#121212', 11) + line(495, 144, 480, 154, CHROME, 2), grip: { x: 468, y: 142 }, mount: { x: 506, y: 141 } },
  miniape: { d: line(526, 150, 522, 96, DARK, 6) + line(522, 96, 500, 95, '#3a3d42', 6) + line(500, 95, 484, 97, '#121212', 11) + line(506, 98, 492, 108, CHROME, 2), grip: { x: 480, y: 97 }, mount: { x: 512, y: 96 } },
  conti: { d: line(526, 150, 510, 152, DARK, 6) + line(510, 152, 480, 148, '#3a3d42', 6) + line(480, 148, 464, 146, '#121212', 11) + line(487, 150, 472, 160, CHROME, 2), grip: { x: 460, y: 146 }, mount: { x: 500, y: 150 } },
  taper: { d: line(526, 150, 521, 124, '#c79a2b', 7) + line(521, 124, 489, 120, '#c79a2b', 8) + line(489, 120, 474, 118, '#121212', 11) + line(496, 122, 480, 132, CHROME, 2), grip: { x: 470, y: 118 }, mount: { x: 506, y: 122 } },
};

/** ミラーの鏡の部分(中心 c) */
const MIRROR_HEAD: Record<string, (c: Pt) => string> = {
  stock: (c) => `<ellipse cx="${c.x}" cy="${c.y}" rx="13" ry="6" fill="#1b1b1d"/>`,
  round: (c) => `<circle cx="${c.x}" cy="${c.y}" r="8" fill="#1b1b1d"/><circle cx="${c.x}" cy="${c.y}" r="5" fill="none" stroke="${CHROME}" stroke-width="1.5"/>`,
  carbon: (c) => `<ellipse cx="${c.x}" cy="${c.y}" rx="13" ry="6" fill="${CARBON}" stroke="#111" stroke-width="1"/>`,
  wing: (c) => `<path d="M${c.x - 14} ${c.y + 4} L${c.x + 12} ${c.y - 6} L${c.x + 16} ${c.y + 1} L${c.x - 8} ${c.y + 7} Z" fill="#1b1b1d"/>`,
  fold: (c) => `<ellipse cx="${c.x}" cy="${c.y}" rx="12" ry="6" fill="#1b1b1d"/><circle cx="${c.x - 6}" cy="${c.y + 9}" r="3" fill="${CHROME}"/>`,
  tall: (c) => `<ellipse cx="${c.x}" cy="${c.y}" rx="12" ry="6" fill="#1b1b1d"/>`,
  blue: (c) => `<ellipse cx="${c.x}" cy="${c.y}" rx="13" ry="6" fill="#1b1b1d"/><ellipse cx="${c.x + 2}" cy="${c.y}" rx="10" ry="3.5" fill="#3a7bd5"/>`,
  square: (c) => `<rect x="${c.x - 12}" y="${c.y - 6}" width="24" height="12" rx="2" fill="#1b1b1d"/>`,
};

function mirror(S: SS, cowled: boolean) {
  const bar = BAR[S.bar] ?? BAR.clip;
  if (S.mirror === 'none') return '';
  if (S.mirror === 'barend') return `<ellipse cx="${bar.grip.x - 4}" cy="${bar.grip.y}" rx="5" ry="10" fill="#1b1b1d"/>`;
  const head = MIRROR_HEAD[S.mirror] ?? MIRROR_HEAD.stock;
  const up = S.mirror === 'tall' ? 14 : 0;
  if (cowled) {
    if (S.mirror === 'wing') return head({ x: 566, y: 142 });
    return line(546, 132, 551, 110 - up, '#222', 3) + head({ x: 560, y: 106 - up });
  }
  const m = bar.mount;
  return line(m.x, m.y, 512, 96 - up, '#222', 3) + head({ x: 518, y: 92 - up });
}

const LENS = '#eaf4ff';
/** ヘッドライト(カウル付き: 黒い枠の中のレンズ / ネイキッド: むき出しのライト) */
const LIGHT: Record<string, { cowled: string; naked: (main: string) => string }> = {
  slit: { cowled: `<path d="M582 183 L606 189 L602 194 L579 188 Z" fill="${LENS}"/>`, naked: (m) => `<path d="${P.nakedFace}" fill="${m}"/><path d="M552 182 L578 180 L579 188 L553 190 Z" fill="${LENS}"/>` },
  round: { cowled: `<ellipse cx="600" cy="192" rx="3.5" ry="6.5" fill="${LENS}"/><ellipse cx="588" cy="188" rx="3" ry="5" fill="${LENS}" opacity=".7"/>`,
    naked: () => line(528, 172, 546, 172, DARK, 5) + `<circle cx="560" cy="172" r="18" fill="#222"/><ellipse cx="575" cy="172" rx="4.5" ry="15" fill="${LENS}"/>` },
  square: { cowled: `<rect x="590" y="186" width="10" height="9" rx="1" fill="${LENS}"/>`,
    naked: () => line(528, 172, 546, 172, DARK, 5) + `<rect x="544" y="157" width="28" height="30" rx="5" fill="#222"/><rect x="570" y="160" width="6" height="24" rx="2" fill="${LENS}"/>` },
  projector: { cowled: `<circle cx="586" cy="187" r="3.6" fill="${LENS}" stroke="#7d838b" stroke-width="1.2"/><circle cx="598" cy="190" r="3.6" fill="${LENS}" stroke="#7d838b" stroke-width="1.2"/>`,
    naked: () => line(528, 172, 546, 172, DARK, 5) + `<circle cx="560" cy="172" r="18" fill="#222"/><ellipse cx="574" cy="164" rx="3.5" ry="6" fill="${LENS}"/><ellipse cx="574" cy="181" rx="3.5" ry="6" fill="${LENS}"/>` },
  quad: { cowled: [580, 586, 592, 598].map((x, i) => `<rect x="${x}" y="${184 + i * 1.5}" width="4" height="5" rx="1" fill="${LENS}"/>`).join(''),
    naked: () => line(528, 172, 546, 172, DARK, 5) + `<rect x="544" y="154" width="28" height="36" rx="4" fill="#222"/>` + [157, 165, 173, 181].map((y) => `<rect x="570" y="${y}" width="5" height="6" rx="1" fill="${LENS}"/>`).join('') },
  hex: { cowled: `<polygon points="586,186 596,186 601,191 596,196 586,196 581,191" fill="${LENS}"/>`,
    naked: () => line(528, 172, 546, 172, DARK, 5) + `<polygon points="548,154 568,154 578,172 568,190 548,190 540,172" fill="#222"/><polygon points="572,160 578,172 572,184 569,184 569,160" fill="${LENS}"/>` },
  eyebrow: { cowled: line(578, 183, 607, 190, LENS, 2) + `<circle cx="594" cy="192" r="3" fill="${LENS}"/>`,
    naked: () => line(528, 172, 546, 172, DARK, 5) + `<circle cx="560" cy="172" r="18" fill="#222"/><path d="M548 156 C562 150 574 156 578 166" fill="none" stroke="${LENS}" stroke-width="3" stroke-linecap="round"/><ellipse cx="575" cy="176" rx="3.5" ry="9" fill="${LENS}"/>` },
  yellow: { cowled: `<path d="M582 183 L606 189 L602 194 L579 188 Z" fill="#ffd24a"/>`,
    naked: () => line(528, 172, 546, 172, DARK, 5) + `<circle cx="560" cy="172" r="18" fill="#222"/><ellipse cx="575" cy="172" rx="4.5" ry="15" fill="#ffd24a"/>` },
  hid: { cowled: `<path d="M582 183 L606 189 L602 194 L579 188 Z" fill="#bcd6ff"/>` + line(584, 186, 600, 190, '#ffffff', 1.4),
    naked: () => line(528, 172, 546, 172, DARK, 5) + `<rect x="544" y="157" width="28" height="30" rx="5" fill="#222"/><rect x="570" y="160" width="6" height="24" rx="2" fill="#bcd6ff"/>` },
  cyclops: { cowled: `<ellipse cx="592" cy="190" rx="6.5" ry="5" fill="${LENS}"/>`,
    naked: () => line(524, 172, 540, 172, DARK, 5) + `<circle cx="560" cy="172" r="23" fill="#222"/><circle cx="560" cy="172" r="23" fill="none" stroke="${CHROME}" stroke-width="2"/><ellipse cx="580" cy="172" rx="5" ry="19" fill="${LENS}"/>` },
};

/** グラフィック(塗装の範囲で切り抜く) */
function livery(S: SS) {
  switch (S.livery) {
    case 'twotone':
      return `<polygon points="180,246 640,214 640,400 180,400" fill="${S.sub}"/>` + line(180, 246, 640, 214, S.accent, 3);
    case 'stripe':
      return line(180, 166, 640, 206, S.sub, 13) + line(180, 182, 640, 222, S.accent, 4);
    case 'racing':
      return `<polygon points="418,130 486,130 432,280 364,280" fill="${S.sub}"/><polygon points="496,130 514,130 460,280 442,280" fill="${S.accent}"/>
   <polygon points="560,150 640,150 640,280 520,280" fill="${S.sub}"/><polygon points="262,150 292,150 278,240 246,240" fill="${S.sub}"/>`;
    case 'tricolor':
      return `<polygon points="300,130 352,130 292,400 240,400" fill="${S.sub}"/><polygon points="352,130 372,130 312,400 292,400" fill="${S.accent}"/>
   <polygon points="536,120 588,120 528,400 476,400" fill="${S.sub}"/><polygon points="588,120 608,120 548,400 528,400" fill="${S.accent}"/>`;
    case 'checker': {
      let o = '';
      for (let x = 200; x < 640; x += 12) for (let y = 120; y < 350; y += 12) if (((x - 200) / 12 + (y - 120) / 12) % 2 === 0 && (x < 330 || x > 540)) o += `<rect x="${x}" y="${y}" width="12" height="12" fill="${S.accent}"/>`;
      return o;
    }
    case 'gradient':
      return `<linearGradient id="ssFade" x1="0" x2="1"><stop offset="0" stop-color="${S.sub}"/><stop offset="1" stop-color="${S.sub}" stop-opacity="0"/></linearGradient><rect x="180" y="120" width="460" height="280" fill="url(#ssFade)"/>`;
    case 'lightning':
      return `<polygon points="200,168 330,188 312,202 452,212 432,230 622,236 622,250 418,246 438,228 296,220 314,206 200,186" fill="${S.sub}" stroke="${S.accent}" stroke-width="2"/>`;
    case 'pinline':
      return line(180, 196, 640, 228, S.accent, 2.4) + line(180, 205, 640, 237, S.accent, 1.2);
    case 'camo': {
      const blobs: [number, number, number, number, number][] = [[230, 180, 26, 12, 0], [300, 210, 30, 14, 1], [420, 170, 34, 16, 0], [470, 232, 30, 14, 1], [560, 170, 28, 14, 1], [600, 228, 26, 12, 0], [440, 300, 34, 14, 0], [370, 220, 20, 10, 1], [520, 290, 24, 12, 1]];
      return blobs.map(([x, y, rx, ry, k]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${k ? S.sub : S.accent}" transform="rotate(${(x % 40) - 20} ${x} ${y})"/>`).join('');
    }
  }
  return '';
}

/** ホイールのスポーク */
function spokes(S: SS, c: Pt, front: boolean) {
  const rc = S.rimColor;
  let g = '';
  switch (S.wheel) {
    case 'y5':
      for (let i = 0; i < 5; i++) {
        const a = i * 72 - 90 + (front ? 0 : 20);
        g += poly([pol(c, 12, a - 26), pol(c, 32, a - 7), pol(c, 32, a + 7), pol(c, 12, a + 26)], rc);
        for (const s of [-1, 1]) g += poly([pol(c, 30, a + s * 2), pol(c, 30, a + s * 9), pol(c, 56, a + s * 15), pol(c, 56, a + s * 8)], rc);
      }
      break;
    case 'ten':
      for (let i = 0; i < 10; i++) {
        const a = i * 36 - 90;
        g += poly([pol(c, 12, a - 10), pol(c, 56, a - 3.5), pol(c, 56, a + 3.5), pol(c, 12, a + 10)], rc);
      }
      break;
    case 'forged':
      for (let i = 0; i < 7; i++) {
        const a = i * (360 / 7) - 90, p = pol(c, 12, a), m = pol(c, 36, a + 14), q = pol(c, 56, a + 6);
        g += `<path d="M${pt(p)} Q${pt(m)} ${pt(q)}" fill="none" stroke="${rc}" stroke-width="5.5" stroke-linecap="round"/>`;
      }
      break;
    case 'six':
      for (let i = 0; i < 6; i++) {
        const a = i * 60 - 90;
        g += poly([pol(c, 12, a - 18), pol(c, 56, a - 7), pol(c, 56, a + 7), pol(c, 12, a + 18)], rc);
      }
      break;
    case 'mesh':
      for (let i = 0; i < 10; i++) {
        const a = i * 36;
        for (const s of [-1, 1]) {
          const p = pol(c, 12, a), q = pol(c, 56, a + s * 22);
          g += line(p.x, p.y, q.x, q.y, rc, 2.6);
        }
      }
      break;
    case 'wire':
      for (let i = 0; i < 36; i++) {
        const a = i * 10, p = pol(c, 12, a), q = pol(c, 56, a + (i % 2 ? 26 : -26));
        g += line(p.x, p.y, q.x, q.y, rc, 1);
      }
      break;
    case 'three':
      for (let i = 0; i < 3; i++) {
        const a = i * 120 - 90;
        g += `<path d="M${pt(pol(c, 12, a - 30))} Q${pt(pol(c, 34, a - 6))} ${pt(pol(c, 56, a - 14))} L${pt(pol(c, 56, a + 14))} Q${pt(pol(c, 34, a + 6))} ${pt(pol(c, 12, a + 30))} Z" fill="${rc}"/>`;
      }
      break;
    case 'twin':
      for (let i = 0; i < 5; i++) {
        const a = i * 72 - 90;
        for (const s of [-1, 1]) g += poly([pol(c, 12, a + s * 6), pol(c, 12, a + s * 14), pol(c, 56, a + s * 6), pol(c, 56, a + s * 2)], rc);
      }
      break;
    case 'carbon':
      g += `<circle cx="${c.x}" cy="${c.y}" r="55" fill="${CARBON}"/>`;
      for (let i = 0; i < 5; i++) {
        const a = i * 72 - 90, p = pol(c, 14, a), q = pol(c, 55, a);
        g += line(p.x, p.y, q.x, q.y, rc, 2);
      }
      break;
    case 'star':
      for (let i = 0; i < 8; i++) {
        const a = i * 45 - 90, p = pol(c, 12, a), m = pol(c, 34, a + 20), q = pol(c, 56, a + 4);
        g += `<path d="M${pt(p)} Q${pt(m)} ${pt(q)}" fill="none" stroke="${rc}" stroke-width="3.5" stroke-linecap="round"/>`;
      }
      break;
  }
  return g;
}

function wheel(S: SS, c: Pt, front: boolean) {
  let g = `<g data-part="wheel">`;
  g += `<circle cx="${c.x}" cy="${c.y}" r="70" fill="none" stroke="${TIRE}" stroke-width="17"/>`;
  g += `<circle cx="${c.x}" cy="${c.y}" r="76" fill="none" stroke="#3a3a3a" stroke-width="1.2" stroke-dasharray="4 5"/>`;
  g += `<circle cx="${c.x}" cy="${c.y}" r="57.5" fill="none" stroke="${S.rimColor}" stroke-width="5"/>`;
  if (S.rimStripe) g += `<circle cx="${c.x}" cy="${c.y}" r="60.6" fill="none" stroke="${S.accent}" stroke-width="1.8"/>`;
  g += spokes(S, c, front);
  if (front) {
    g += `<circle cx="${c.x}" cy="${c.y}" r="43" fill="none" stroke="#9aa0a8" stroke-width="9"/>`;
    for (let i = 0; i < 16; i++) {
      const p = pol(c, 43, i * 22.5);
      g += `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="1.8" fill="#55585d"/>`;
    }
    const k = pol(c, 40, -148);
    g += `<rect x="${r1(k.x - 9)}" y="${r1(k.y - 14)}" width="18" height="28" rx="5" fill="${S.caliperColor}" transform="rotate(-30 ${r1(k.x)} ${r1(k.y)})" data-part="caliper"/>`;
  } else {
    g += `<circle cx="${c.x}" cy="${c.y}" r="27" fill="none" stroke="#9aa0a8" stroke-width="5"/>`;
    const k = pol(c, 26, -70);
    g += `<rect x="${r1(k.x - 7)}" y="${r1(k.y - 10)}" width="14" height="20" rx="4" fill="${S.caliperColor}" transform="rotate(20 ${r1(k.x)} ${r1(k.y)})" data-part="caliper"/>`;
  }
  g += `<circle cx="${c.x}" cy="${c.y}" r="12" fill="#7d838b"/><circle cx="${c.x}" cy="${c.y}" r="4.5" fill="#2d2f33"/></g>`;
  return g;
}

const SLIPON = 'M356 316 L264 288 C254 286 249 302 257 306 L348 342 Z';
function exhaust(S: SS) {
  // 左側面からは、車体の右側に付くマフラーは見えない(真ん中に付くものだけ描く)
  if (S.view === 'left' && !['centerup', 'dual', 'under'].includes(S.exhaust)) return '';
  const head = pipe('M478 300 C474 330 446 342 404 340 L360 334', 9);
  const centerHead = pipe('M478 300 C470 332 420 334 392 318 C372 302 352 262 324 242', 10);
  switch (S.exhaust) {
    case 'stock':
      return head + `<path d="M370 318 L290 292 L281 313 L362 342 Z" fill="#2c2e33"/><path d="M290 292 L278 290 L269 311 L281 313 Z" fill="${CHROME}"/><path d="M362 321 L295 299" stroke="#46494f" stroke-width="3"/>`;
    case 'slipon':
      return head + `<path d="${SLIPON}" fill="#8e93a8"/><path d="M350 320 L266 293" stroke="#c8ccdc" stroke-width="3" stroke-linecap="round"/><path d="M268 289 L262 288 C252 286 247 302 256 306 L262 308 Z" fill="#2a2a2a"/>${line(338, 315, 330, 339, '#6d7186', 3)}`;
    case 'short':
      return head + `<path d="M392 326 L334 313 L329 338 L387 348 Z" fill="#222326"/><ellipse cx="331" cy="325.5" rx="4" ry="12.5" fill="${CHROME}"/>`;
    case 'centerup':
      return centerHead + `<path d="M336 228 L252 200 L246 218 L328 248 Z" fill="#a7adb5"/><path d="M332 233 L254 206" stroke="${CHROME_HI}" stroke-width="2.5"/><ellipse cx="249" cy="209" rx="3.5" ry="9.5" fill="#3a3c40"/>`;
    case 'carbon':
      return head + `<path d="${SLIPON}" fill="${CARBON}" stroke="#111" stroke-width="1"/><path d="M268 289 L262 288 C252 286 247 302 256 306 L262 308 Z" fill="${CHROME}"/>${line(338, 315, 330, 339, CHROME, 3)}`;
    case 'triangle':
      return head + `<path d="M362 316 L270 292 L262 320 L356 344 Z" fill="#9aa0a8"/><path d="M354 320 L272 298" stroke="${CHROME_HI}" stroke-width="2.5"/><path d="M270 292 L262 320 L254 306 Z" fill="#2a2a2a"/>`;
    case 'under':
      return pipe('M478 300 C476 314 472 322 466 328', 9) + `<path d="M476 322 L398 334 L402 352 L478 342 Z" fill="#6b7078"/>${line(470, 330, 404, 340, CHROME_HI, 2.5)}<ellipse cx="400" cy="343" rx="3" ry="8" fill="${CHROME}"/>`;
    case 'dual':
      return centerHead + `<path d="M330 222 L256 198 L251 212 L324 238 Z" fill="#a7adb5"/><path d="M336 236 L262 212 L257 226 L330 252 Z" fill="#a7adb5"/><ellipse cx="253.5" cy="205" rx="3" ry="7" fill="#3a3c40"/><ellipse cx="259.5" cy="219" rx="3" ry="7" fill="#3a3c40"/>`;
    case 'megaphone':
      return head + `<path d="M368 324 L276 296 L268 330 L362 342 Z" fill="${CHROME}"/><path d="M362 326 L280 302" stroke="${CHROME_HI}" stroke-width="2.5"/><ellipse cx="272" cy="313" rx="5" ry="17" fill="#3a3c40"/>`;
    case 'burnt':
      return head + `<path d="${SLIPON}" fill="url(#ssBurnt)"/><path d="M350 320 L266 293" stroke="rgba(255,255,255,.45)" stroke-width="3" stroke-linecap="round"/><path d="M268 289 L262 288 C252 286 247 302 256 306 L262 308 Z" fill="#2a2a2a"/>`;
  }
  return '';
}

/** シート: 運転席、後ろの席、シートカウル(塗装 / カーボン)、飾り */
const RIDER = 'M392 199 C368 190 332 189 302 194 L300 205 L390 210 Z';
const PILLION = 'M304 196 L258 180 L256 172 L305 187 Z';
const SEAT: Record<string, { rider: string; pillion?: boolean; hump?: 'paint' | 'carbon'; deco?: (S: SS) => string; heightMm?: number }> = {
  tandem: { rider: RIDER, pillion: true },
  single: { rider: RIDER, hump: 'paint' },
  gel: { rider: 'M392 199 C370 184 332 182 302 190 L300 205 L390 210 Z', pillion: true, heightMm: 10, deco: () => `<path d="M380 196 C362 188 336 187 314 191" fill="none" stroke="#4f86c6" stroke-width="3" stroke-linecap="round"/>` },
  stitch: { rider: RIDER, pillion: true, deco: () => {
    let o = '';
    for (let x = 312; x < 388; x += 10) o += `<path d="M${x} 196 l5 6 l5 -6" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/>`;
    return o;
  } },
  low: { rider: 'M392 203 C368 197 332 196 302 199 L300 205 L390 210 Z', pillion: true, heightMm: -20 },
  high: { rider: 'M394 196 C370 180 332 178 300 184 L298 205 L390 210 Z', pillion: true, heightMm: 20 },
  race: { rider: 'M392 202 C370 196 340 195 310 199 L308 205 L390 210 Z', hump: 'paint', deco: () => `<path d="M304 186 L290 180 L292 172 L306 178 Z" fill="#1b1b1d"/>` },
  twotone: { rider: RIDER, pillion: true, deco: (S) => `<path d="M300 200 L390 205 L390 210 L300 205 Z" fill="${S.accent}"/>` },
  cover: { rider: RIDER, hump: 'carbon' },
  step: { rider: 'M392 199 C370 190 342 190 322 192 C316 184 306 182 300 186 L300 205 L390 210 Z', pillion: true },
};

/** テール: 外したフェンダーまわりとナンバー */
function tail(S: SS, RA: Pt, dy: number) {
  const plate = (x: number, y: number, w = 6, h = 30) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="#e6e6e6" stroke="#888"/>`;
  const fenderless = line(226, 172, 220, 190, DARK, 5) + plate(214, 187, 5, 25) + line(223, 178, 210, 176, '#f0a020', 3.5);
  const stock = line(236, 182, 206, 232, DARK, 8) + plate(196, 226) + line(214, 206, 198, 203, '#f0a020', 4);
  // スイングアームに付く物は車体と一緒に下がらない
  const onWheel = (s: string) => `<g transform="translate(0 ${-dy})">${s}</g>`;
  switch (S.tail) {
    case 'stock': return stock;
    case 'fenderless': return fenderless;
    case 'short': return line(236, 182, 218, 210, DARK, 8) + plate(208, 204, 6, 28) + line(222, 196, 206, 193, '#f0a020', 4);
    case 'led': return fenderless + line(207, 152, 212, 161, '#ff2a3a', 3.5) + line(206, 150, 212, 162, 'rgba(255,80,90,.35)', 7);
    case 'swing': return line(226, 172, 222, 180, DARK, 4) + line(222, 178, 212, 176, '#f0a020', 3.5) + onWheel(line(RA.x, RA.y, 194, 282, DARK, 5) + plate(184, 258, 6, 28));
    case 'side': return line(226, 172, 222, 180, DARK, 4) + line(222, 178, 212, 176, '#f0a020', 3.5) + onWheel(line(RA.x, RA.y, 206, 288, DARK, 5) + plate(184, 268, 38, 22));
    case 'long': return `<path d="M240 182 C222 200 208 222 202 250 L210 252 C216 228 228 206 246 190 Z" fill="${DARK}"/>` + plate(194, 246, 6, 30) + line(216, 214, 200, 211, '#f0a020', 4);
    case 'hugger': return stock + onWheel(`<path d="${band(RA, 86, 78, -38, -112)}" fill="${S.main}"/>`);
    case 'seq': return line(226, 172, 220, 190, DARK, 5) + plate(214, 187, 5, 25) + [0, 1, 2, 3].map((i) => line(222 - i * 4, 178 - i * 0.6, 219 - i * 4, 178 - i * 0.6, '#f0a020', 4)).join('');
    case 'carbon': return `<path d="M230 170 L220 194 L214 192 L224 168 Z" fill="${CARBON}"/>` + plate(212, 188, 5, 25) + line(223, 178, 210, 176, '#f0a020', 3.5);
  }
  return stock;
}

export function drawSupersport(spec: Spec, wheelbase: string): string {
  const S = spec as unknown as SS;
  const RA = { x: 215, y: 322 }, FA = { x: 590, y: 322 }, dy = S.lower;
  const cw = COWL[S.cowl] ?? COWL.full;
  const cowled = !cw.naked;
  const seat = SEAT[S.seat] ?? SEAT.tandem;
  const paintParts = ['tank', 'tail'];
  if (seat.hump === 'paint') paintParts.push('single');
  if (cw.upper) paintParts.push(cw.upper);
  if (cw.lower && !cw.carbonLower) paintParts.push(cw.lower);
  if (S.cowl === 'under') paintParts.push('belly');
  if (S.cowl === 'bikini') paintParts.push('bikini');
  if (!cowled) paintParts.push('shroud');
  let o = `<defs>${DEFS}<clipPath id="paintClip">${paintParts.map((k) => `<path d="${P[k]}"/>`).join('')}</clipPath></defs>`;
  o += ground(RA, FA, wheelbase);
  o += wheel(S, RA, false) + wheel(S, FA, true);
  o += swingarm({ x: 352, y: 294 + dy }, RA, S.frameColor, 11, 7);
  o += `<g transform="translate(0 ${dy})">`;
  o += `<g data-part="frame" fill="none" stroke="${S.frameColor}" stroke-linejoin="round" stroke-linecap="round">
   <path d="M396 214 L236 176" stroke-width="7"/><path d="M372 262 L284 200" stroke-width="5"/>
   <path d="M522 160 L478 210 L400 228 L354 292" stroke-width="20"/>
   <path d="M519 166 L478 214 L402 232" stroke="rgba(255,255,255,.14)" stroke-width="3"/></g>`;
  let radi = '';
  for (let y = 198; y < 256; y += 5) radi += line(474, y, 514, y, '#34373c', 1.4);
  o += `<g data-part="engine"><rect x="470" y="192" width="48" height="66" rx="3" fill="#1d1f22"/>${radi}
   <g transform="rotate(24 450 232)"><rect x="416" y="196" width="66" height="54" rx="5" fill="#34373c"/><rect x="420" y="186" width="58" height="14" rx="4" fill="#45494f"/></g>
   <path d="M370 242 L470 232 C492 248 494 302 470 324 L382 328 C360 316 358 272 370 242 Z" fill="#2a2c30"/>
   <ellipse cx="412" cy="294" rx="24" ry="16" fill="#3c3f45"/><ellipse cx="412" cy="294" rx="9" ry="6" fill="#55595f"/>
   <path d="M380 256 C400 250 440 248 462 250" stroke="rgba(255,255,255,.1)" stroke-width="3" fill="none"/></g>`;
  o += `<g data-part="exhaust">${exhaust(S)}</g>`;
  o += `<g><path d="M336 266 L366 270 L356 304 L332 298 Z" fill="${CHROME}"/><circle cx="346" cy="290" r="5" fill="#222"/>${line(346, 290, 334, 292, '#222', 5)}</g>`;
  o += `</g>`;
  o += `<path data-part="paint" d="${arc(FA, 81, -42, -128)}" fill="none" stroke="${S.main}" stroke-width="8"/>`;
  const T = { x: 526, y: 146 + dy }, m = lerp(T, FA, 0.56), b = lerp(T, FA, 0.86);
  o += `<g data-part="fork">${line(T.x, T.y, FA.x, FA.y, CHROME, 10)}${line(T.x + 2, T.y, FA.x + 2, FA.y, CHROME_HI, 2)}${line(T.x, T.y, m.x, m.y, S.forkColor, 16)}${line(T.x + 3, T.y + 2, m.x + 3, m.y, 'rgba(255,255,255,.3)', 3)}
  ${line(b.x, b.y, FA.x, FA.y, DARK, 14)}${line(T.x - 14, T.y + 2, T.x + 12, T.y - 3, DARK, 8)}</g>`;
  o += `<g transform="translate(0 ${dy})">`;
  // カウルがあるとハンドルはカウルの奥、ネイキッドならタンクの手前に見える
  const barSvg = `<g data-part="bar">${(BAR[S.bar] ?? BAR.clip).d}</g>`;
  if (cowled) o += barSvg;
  o += `<g data-part="paint">`;
  if (cw.carbonLower && cw.lower) o += `<path d="${P[cw.lower]}" fill="${CARBON}"/>`;
  if (seat.hump === 'carbon') o += `<path d="${P.single}" fill="${CARBON}"/>`;
  for (const k of paintParts) o += `<path d="${P[k]}" fill="${S.main}"/>`;
  o += `<g clip-path="url(#paintClip)">${livery(S)}</g>`;
  if (cowled) o += `<path d="M452 244 L520 236 L507 256 L446 258 Z" fill="#18191b"/><path d="M430 222 L470 216 L462 228 L436 230 Z" fill="#18191b"/>`;
  else o += `<path d="M474 206 L510 199 L520 240 L490 248 Z" fill="none" stroke="#18191b" stroke-width="3"/>`;
  if (cw.extra) o += cw.extra;
  if (S.zekken) {
    const z = cowled ? { x: 476, y: 220, rx: 25, ry: 18, f: 20 } : { x: 262, y: 198, rx: 17, ry: 12, f: 14 };
    o += `<ellipse cx="${z.x}" cy="${z.y}" rx="${z.rx}" ry="${z.ry}" fill="#f5f5f2" stroke="#111" stroke-width="1"/><text x="${z.x}" y="${z.y + z.f * 0.36}" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-weight="600" font-size="${z.f}" fill="#111">${S.number}</text>`;
  }
  o += `<path d="M402 176 C420 158 452 150 492 147" stroke="rgba(255,255,255,.32)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  if (cowled) o += `<path d="M512 138 C552 140 584 164 600 184" stroke="rgba(255,255,255,.3)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  o += `</g>`;
  if (!cowled) o += barSvg;
  o += `<g data-part="seat"><path d="${seat.rider}" fill="${S.seatColor}"/>
   <path d="M386 196 C362 189 334 189 306 193" stroke="rgba(255,255,255,.16)" stroke-width="2" fill="none"/>`;
  if (seat.pillion) o += `<path d="${PILLION}" fill="${S.seatColor}"/>`;
  if (seat.deco) o += seat.deco(S);
  o += `</g>`;
  o += `<path d="M204 148 L217 156 L214 163 L207 161 Z" fill="#d1202b"/>`;
  o += `<g data-part="tail">${tail(S, RA, dy)}</g>`;
  if (cowled) {
    const sc = SCREEN[S.screen] ?? SCREEN.std;
    o += `<g data-part="screen"><path d="${sc.d}" fill="${sc.fill}"/><path d="${sc.d}" fill="none" stroke="${sc.stroke ?? 'rgba(255,255,255,.25)'}" stroke-width="1.5"/>${sc.extra ?? ''}</g>`;
  }
  const L = LIGHT[S.light] ?? LIGHT.slit;
  o += `<g data-part="light">`;
  if (cowled) o += `<path d="M576 180 L612 189 L606 200 L572 191 Z" fill="#111"/>` + L.cowled;
  else o += L.naked(S.main);
  if (S.cowl === 'bikini') o += `<path d="M540 150 C556 140 580 146 590 164 L584 166 C574 152 556 148 544 154 Z" fill="rgba(38,46,58,.7)"/>`;
  o += `</g>`;
  o += `<g data-part="mirror">${mirror(S, cowled)}</g></g>`;
  return o;
}

/** シート高の増減(mm) */
export const seatHeightOf = (seat: string) => SEAT[seat]?.heightMm ?? 0;
