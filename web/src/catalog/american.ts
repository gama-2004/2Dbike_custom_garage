import { drawAmerican, seatHeightOf } from '../render/american';
import { colorName, optLabel, pick } from './helpers';
import type { Option, ShelfSection, Vehicle } from './types';

const PAINT: Option[] = [
  ['#141416', 'ブラック'], ['#6e1420', 'ワインレッド'], ['#1d3a7a', 'キャンディブルー'], ['#e8dfc9', 'クリーム'],
  ['#b8bec6', 'シルバー'], ['#4f5a3a', 'オリーブドラブ'], ['#c8571b', 'バーントオレンジ'], ['#4d5560', 'ガンメタ'],
];

const partSec = (key: string, title: string): ShelfSection => ({ id: `sec-${key}`, title, items: [{ kind: 'part', key }] });

export const american: Vehicle = {
  id: 'V002',
  label: 'アメリカン',
  wheelbase: '1,610',
  lowerMax: 20,
  aria: 'カスタムしたアメリカンのサイドビュー',
  parts: {
    tank: { label: 'タンク', options: [['teardrop', 'ティアドロップ'], ['fat', 'ファットタンク'], ['peanut', 'ピーナッツ'], ['coffin', 'コフィン'], ['long', 'ロングタンク'],
      ['narrow', 'ナロータンク'], ['king', 'キングタンク'], ['flat', 'フラットトップ'], ['cafe', 'ニーグリップ付き'], ['round', 'ラウンド']] },
    seat: { label: 'シート', options: [['step', '段付きタンデム'], ['solo', 'ソロサドル'], ['kq', 'キング＆クイーン'], ['bench', 'ベンチシート'], ['gunfighter', 'ガンファイター'],
      ['tuck', 'タックロール'], ['pillion', 'ソロ＋ピリオンパッド'], ['touring', 'バックレスト付き'], ['studded', 'スタッズ付き'], ['lowrider', 'ローライダー']] },
    sissy: { label: 'シーシーバー', options: [['none', 'なし'], ['short', 'ショート'], ['tall', 'ロング'], ['mid', 'ミドル'], ['rack', 'ラック付きロング'],
      ['loop', 'ループ'], ['black', 'ブラックショート'], ['wide', 'ワイドパッド'], ['curved', 'カーブ'], ['luggage', 'バッグ付きロング']] },
    bar: { label: 'ハンドル', options: [['pullback', 'プルバック'], ['ape', 'エイプハンガー'], ['drag', 'ドラッグバー'], ['zbar', 'Zバー'], ['tbar', 'Tバー'],
      ['beach', 'ビーチバー'], ['buckhorn', 'バックホーン'], ['tracker', 'トラッカーバー'], ['miniape', 'ミニエイプ'], ['riser', 'ハイライザー']] },
    shield: { label: 'ウインドシールド', options: [['none', 'なし'], ['short', 'ショート'], ['tall', 'ロング'], ['mini', 'ミニバイザー'], ['smoke', 'スモークショート'],
      ['tint', 'ブルーティント'], ['wide', 'ワイド'], ['flip', 'スポイラー付き'], ['fairing', 'バットウイングフェアリング'], ['quarter', 'クォーターフェアリング']] },
    light: { label: 'ヘッドライト', options: [['round', '7インチ丸目'], ['bullet', '小ぶり丸目'], ['twin', 'フォグランプ付き'], ['black', 'ブラック丸目'], ['visor', 'バイザー付き'],
      ['yellow', 'イエローレンズ'], ['led', 'LEDリング'], ['cage', 'ライトガード付き'], ['dual', '上下2灯'], ['spot', 'スポットライトバー']] },
    livery: { label: 'グラフィック', options: [['solid', 'ソリッド'], ['panel', 'タンクパネル'], ['flame', 'ファイヤーパターン'], ['pinstripe', 'ピンストライプ'], ['scallop', 'スカラップ'],
      ['stripe', 'センターストライプ'], ['twotone', '2トーン'], ['tribal', 'トライバル'], ['gold', 'ゴールドリーフ'], ['fade', 'フェード']] },
    exhaust: { label: 'マフラー', options: [['stagger', '2本出しロング'], ['fishtail', 'フィッシュテール'], ['drag', 'ドラッグパイプ'], ['shotgun', 'ショットガン'], ['turnout', 'ターンダウン'],
      ['slash', 'スラッシュカット'], ['megaphone', 'メガホン'], ['black', 'ブラック2本出し'], ['twoone', '2in1'], ['upsweep', 'アップスイープ']] },
    frontFender: { label: 'フロントフェンダー', options: [['deep', 'ディープ'], ['short', 'ショート'], ['none', 'なし'], ['mini', 'ミニ'], ['high', 'ハイマウント'],
      ['skirt', 'スカート付き'], ['chrome', 'クローム'], ['trim', 'モール付き'], ['sport', 'スポーツ'], ['ornament', 'オーナメント付き']] },
    rearFender: { label: 'リアフェンダー', options: [['deep', 'ディープ'], ['bobbed', 'ボブ'], ['chopped', 'チョップド'], ['skirt', 'スカート付き'], ['chrome', 'クローム'],
      ['trim', 'モール付き'], ['ribbed', 'リブ付き'], ['flat', 'フラット'], ['long', 'ロング'], ['rack', 'ラック付きボブ']] },
    bags: { label: 'サドルバッグ', options: [['none', 'なし'], ['leather', 'レザー'], ['hard', 'ハードケース'], ['fringe', 'フリンジ付き'], ['studded', 'コンチョ付き'],
      ['swingarm', 'スイングアームバッグ'], ['canvas', 'キャンバス'], ['toolroll', 'ツールロール'], ['slant', 'スラント'], ['mini', 'ミニ']] },
    wheel: { label: 'ホイール', options: [['spoke', 'ワイヤースポーク'], ['cast', 'キャスト'], ['disc', 'ディッシュ'], ['mag', '5本マグ'], ['twist', 'ツイスト'],
      ['blade', 'ブレード'], ['mesh', 'メッシュ'], ['artillery', 'アーティラリー'], ['whitewall', 'ホワイトウォール'], ['lace', '72本スポーク']] },
    engine: { label: 'エンジン仕上げ', options: [['chrome', 'クローム'], ['black', 'ブラックアウト'], ['cut', 'ブラック＋切削'], ['twotone', 'ブラック＋クロームカバー'], ['bronze', 'ブロンズ'],
      ['gold', 'ゴールド'], ['raw', 'アルミ地'], ['red', 'レッドカバー'], ['copper', 'カッパー'], ['gunmetal', 'ガンメタ']] },
  },
  swatches: {
    main: PAINT,
    sub: PAINT,
    accent: [['#c9ced4', 'シルバー'], ['#f2f2f2', 'ホワイト'], ['#c79a2b', 'ゴールド'], ['#c4161c', 'レッド'], ['#e8dfc9', 'クリーム'], ['#111111', 'ブラック']],
    frameColor: [['#141416', 'ブラック'], ['#6e1420', 'ワインレッド'], ['#b8bec6', 'シルバー']],
    seatColor: [['#1b1b1d', 'ブラック'], ['#5a3420', 'ブラウン'], ['#9a6b3f', 'タン'], ['#6e1919', 'オックスブラッド']],
    rimColor: [['#d2d6db', 'クローム'], ['#1c1c1e', 'ブラック'], ['#c79a2b', 'ゴールド']],
  },
  colorLabels: {
    main: 'メインカラー', sub: 'サブカラー', accent: 'ピンストライプ・縁取り', frameColor: 'フレーム', seatColor: 'シート・バッグ', rimColor: 'リム・スポーク',
  },
  bools: [],
  defaults: {
    tank: 'teardrop', seat: 'step', sissy: 'none', bar: 'pullback', shield: 'none', light: 'round', livery: 'panel', exhaust: 'stagger',
    frontFender: 'deep', rearFender: 'deep', bags: 'none', wheel: 'spoke', engine: 'chrome',
    main: '#141416', sub: '#4d5560', accent: '#c9ced4', frameColor: '#141416', seatColor: '#1b1b1d', rimColor: '#d2d6db', lower: 0,
  },
  presets: [
    { name: 'ノーマル', spec: {} },
    { name: 'ボバー', spec: { tank: 'peanut', seat: 'solo', bar: 'drag', light: 'bullet', livery: 'solid', exhaust: 'drag', frontFender: 'none', rearFender: 'bobbed', engine: 'black',
      main: '#4f5a3a', sub: '#4f5a3a', accent: '#e8dfc9', seatColor: '#5a3420', rimColor: '#1c1c1e', lower: 12 } },
    { name: 'チョッパー', spec: { tank: 'peanut', seat: 'kq', sissy: 'tall', bar: 'ape', light: 'bullet', livery: 'flame', exhaust: 'fishtail', frontFender: 'none', rearFender: 'bobbed',
      main: '#6e1420', sub: '#c8571b', accent: '#c79a2b', rimColor: '#d2d6db', lower: 6 } },
    { name: 'ツーリング', spec: { tank: 'fat', sissy: 'short', shield: 'tall', light: 'twin', livery: 'pinstripe', bags: 'leather', wheel: 'cast',
      main: '#1d3a7a', sub: '#1d3a7a', accent: '#c9ced4', seatColor: '#5a3420' } },
    { name: 'ブラックアウト', spec: { tank: 'fat', livery: 'solid', wheel: 'disc', engine: 'black', frontFender: 'short', main: '#141416', sub: '#141416', accent: '#4d5560', rimColor: '#1c1c1e', lower: 16 } },
  ],
  constraints: [],
  shelf: [
    partSec('tank', 'タンク'),
    { id: 'sec-paint', title: '塗装', em: 'PAINT', items: [
      { kind: 'part', key: 'livery', label: 'グラフィック' },
      { kind: 'swatch', key: 'main', label: 'メインカラー' },
      { kind: 'swatch', key: 'sub', label: 'サブカラー（パネル・炎）' },
      { kind: 'swatch', key: 'accent', label: 'ピンストライプ・縁取り' },
    ] },
    partSec('seat', 'シート'),
    partSec('sissy', 'シーシーバー'),
    partSec('bar', 'ハンドル'),
    partSec('shield', 'ウインドシールド'),
    partSec('light', 'ヘッドライト'),
    partSec('exhaust', 'マフラー'),
    partSec('frontFender', 'フロントフェンダー'),
    partSec('rearFender', 'リアフェンダー'),
    partSec('bags', 'サドルバッグ'),
    { id: 'sec-wheel', title: 'ホイール', items: [{ kind: 'part', key: 'wheel' }, { kind: 'swatch', key: 'rimColor', label: 'リム・スポーク色' }] },
    partSec('engine', 'エンジン仕上げ'),
    { id: 'sec-frameColor', title: 'フレーム', items: [{ kind: 'swatch', key: 'frameColor', label: '' }] },
    { id: 'sec-seatColor', title: 'シート・バッグの革', items: [{ kind: 'swatch', key: 'seatColor', label: '' }] },
  ],
  partMap: {
    wheel: 'sec-wheel', frame: 'sec-frameColor', engine: 'sec-engine', exhaust: 'sec-exhaust', seat: 'sec-seat', paint: 'sec-paint', light: 'sec-light',
    bar: 'sec-bar', sissy: 'sec-sissy', bags: 'sec-bags', shield: 'sec-shield', frontFender: 'sec-frontFender', rearFender: 'sec-rearFender', fork: 'sec-light',
  },
  // 仮の参考価格(実在の製品価格ではない)
  prices: {
    tank: { fat: 68000, peanut: 54000, coffin: 72000, long: 64000, narrow: 52000, king: 88000, flat: 66000, cafe: 69800, round: 58000 },
    seat: { solo: 32800, kq: 45800, bench: 36800, gunfighter: 42800, tuck: 48800, pillion: 44800, touring: 58800, studded: 46800, lowrider: 34800 },
    sissy: { short: 18800, tall: 26800, mid: 22800, rack: 38800, loop: 16800, black: 19800, wide: 24800, curved: 27800, luggage: 42800 },
    bar: { ape: 24800, drag: 14800, zbar: 22800, tbar: 21800, beach: 16800, buckhorn: 18800, tracker: 16800, miniape: 21800, riser: 32800 },
    shield: { short: 24800, tall: 34800, mini: 14800, smoke: 26800, tint: 36800, wide: 38800, flip: 29800, fairing: 128000, quarter: 68000 },
    light: { bullet: 21800, twin: 38000, black: 24800, visor: 26800, yellow: 12800, led: 48000, cage: 18800, dual: 42000, spot: 54000 },
    livery: { solid: 30000, flame: 98000, pinstripe: 58000, scallop: 88000, stripe: 52000, twotone: 62000, tribal: 92000, gold: 118000, fade: 74000 },
    exhaust: { fishtail: 108000, drag: 86000, shotgun: 98000, turnout: 64000, slash: 104000, megaphone: 112000, black: 94000, twoone: 128000, upsweep: 99800 },
    frontFender: { short: 16800, none: 5000, mini: 14800, high: 24800, skirt: 34800, chrome: 42800, trim: 22800, sport: 18800, ornament: 26800 },
    rearFender: { bobbed: 29800, chopped: 26800, skirt: 44800, chrome: 54800, trim: 24800, ribbed: 32800, flat: 28800, long: 36800, rack: 46800 },
    bags: { leather: 64800, hard: 158000, fringe: 72800, studded: 78800, swingarm: 24800, canvas: 22800, toolroll: 12800, slant: 68800, mini: 19800 },
    wheel: { cast: 128000, disc: 158000, mag: 138000, twist: 168000, blade: 188000, mesh: 178000, artillery: 148000, whitewall: 118000, lace: 168000 },
    engine: { black: 78000, cut: 98000, twotone: 88000, bronze: 92000, gold: 128000, raw: 68000, red: 84000, copper: 96000, gunmetal: 82000 },
  },
  thumbs: {
    tank: '380 130 200 110', seat: '220 150 200 110', sissy: '190 90 130 180', bar: '450 20 130 150',
    shield: '520 40 110 170', light: '540 140 100 110', livery: '370 130 220 120', exhaust: '110 230 320 240',
    frontFender: '530 220 190 120', rearFender: '80 220 210 130', bags: '140 220 150 100', wheel: '540 240 180 180',
    engine: '340 200 190 180',
  },
  styleName(s) {
    if (s.bar === 'ape') return 'チョッパー';
    if (s.rearFender === 'bobbed' && s.seat === 'solo') return 'ボバー';
    if (s.bags === 'leather' && s.shield !== 'none') return 'ツーリングクルーザー';
    if (s.engine === 'black' && s.main === '#141416') return 'ダークカスタム';
    return 'アメリカン';
  },
  weight(s) {
    let w = 245;
    w += pick({ short: 1, tall: 2, mid: 1.5, rack: 4, loop: 0.8, black: 1, wide: 1.4, curved: 2, luggage: 5 }, s.sissy);
    w += pick({ short: 3, tall: 4.5, mini: 1.5, smoke: 3, tint: 4.5, wide: 5.5, flip: 3.4, fairing: 12, quarter: 6 }, s.shield);
    w += pick({ leather: 6, hard: 9, fringe: 6.4, studded: 6.8, swingarm: 2, canvas: 4.5, toolroll: 1.2, slant: 5.5, mini: 3 }, s.bags);
    w += pick({ fishtail: -1, drag: -4, shotgun: -2, turnout: -5, slash: -0.5, megaphone: 0.5, black: 0, twoone: -2.5, upsweep: 0 }, s.exhaust);
    w += pick({ bobbed: -3, chopped: -4, skirt: 1.5, chrome: 0.5, trim: 0.3, ribbed: 0.4, flat: -2, long: 0.8, rack: -1 }, s.rearFender);
    w += pick({ short: -1, none: -2, mini: -1.4, high: -0.5, skirt: 1, chrome: 0.3, trim: 0.2, sport: -0.8, ornament: 0.2 }, s.frontFender);
    w += pick({ disc: 2, mag: 1, twist: 0.5, blade: 0, mesh: 1.5, artillery: 2.5, whitewall: 0.4, lace: 0.8 }, s.wheel);
    w += pick({ twin: 2, dual: 1.5, spot: 2.6, visor: 0.2, cage: 0.4, led: -0.3 }, s.light);
    w += pick({ fat: 2, peanut: -1.5, coffin: 0.5, long: 1.5, narrow: -2, king: 3.5, flat: 0.5, cafe: 0, round: -0.5 }, s.tank);
    w += pick({ touring: 2, bench: 0.6, pillion: 0.8, gunfighter: 0.4, lowrider: -0.5 }, s.seat);
    return w;
  },
  sheet(s) {
    const lower = Number(s.lower);
    const rows = ['tank', 'seat', 'sissy', 'bar', 'shield', 'light', 'exhaust', 'frontFender', 'rearFender', 'bags', 'wheel', 'engine', 'livery'].map(
      (k): [string, string] => [this.parts[k].label, optLabel(this, k, s[k])],
    );
    const colors = ['main', 'sub', 'accent', 'frameColor', 'seatColor', 'rimColor'].map(
      (k): [string, string, string | null] => [this.colorLabels[k], colorName(this, k, s[k]), String(s[k])],
    );
    const seatH = seatHeightOf(String(s.seat));
    const specs: [string, string][] = [
      ['シート高', `${seatH - lower * 2} mm`],
      ['最低地上高', `${140 - lower * 2} mm`],
      ['車両重量', `${this.weight(s).toFixed(1)} kg`],
    ];
    return { rows, colors, specs };
  },
  draw(s) {
    return drawAmerican(s, this.wheelbase);
  },
};
