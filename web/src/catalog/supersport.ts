import { drawSupersport, seatHeightOf } from '../render/supersport';
import { drawSupersportFront, drawSupersportRear } from '../render/supersportViews';
import { colorName, optLabel, pick } from './helpers';
import type { Option, Vehicle } from './types';

const PAINT: Option[] = [
  ['#c4161c', 'キャンディレッド'], ['#e9ecef', 'パールホワイト'], ['#25262a', 'マットブラック'], ['#4d5560', 'ガンメタ'],
  ['#1d2f6b', 'ミッドナイトブルー'], ['#0f6e6c', 'ディープティール'], ['#e2611b', 'ブレイズオレンジ'], ['#b8bec6', 'シルバー'],
];

export const supersport: Vehicle = {
  id: 'V001',
  label: 'スーパースポーツ',
  wheelbase: '1,370',
  lowerMax: 20,
  aria: 'カスタムしたスーパースポーツのサイドビュー',
  parts: {
    cowl: { label: 'カウル', options: [['full', 'フルカウル'], ['half', 'ハーフカウル'], ['naked', 'ネイキッド化'], ['winglet', 'ウイングレット付きフル'], ['carbon', 'カーボンアンダー付きフル'],
      ['rocket', 'ロケットカウル'], ['tourer', 'ツアラーカウル'], ['bikini', 'ビキニカウル'], ['duct', 'ダクト付きフル'], ['under', 'ハーフ＋アンダーカウル']] },
    screen: { label: 'スクリーン', options: [['low', 'ロー'], ['std', 'スタンダード'], ['tall', 'ロング'], ['mini', 'ミニスモーク'], ['double', 'ダブルバブル'],
      ['smoke', 'ダークスモーク'], ['clear', 'クリア'], ['iridium', 'イリジウム'], ['spoiler', 'スポイラー付き'], ['touring', 'ツーリング']] },
    light: { label: 'ヘッドライト', options: [['slit', 'シャープ2眼'], ['round', '丸目LED'], ['square', '角目LED'], ['projector', 'プロジェクター2灯'], ['quad', '4眼LED'],
      ['hex', 'ヘキサゴン'], ['eyebrow', 'アイライン付き'], ['yellow', 'イエローバルブ'], ['hid', 'ホワイトHID'], ['cyclops', 'センター1眼']] },
    livery: { label: 'グラフィック', options: [['solid', 'ソリッド'], ['twotone', '2トーン'], ['stripe', 'ストライプ'], ['racing', 'レーシング'], ['tricolor', 'トリコロール'],
      ['checker', 'チェッカー'], ['gradient', 'グラデーション'], ['lightning', 'ライトニング'], ['pinline', 'ピンライン'], ['camo', 'カモフラージュ']] },
    bar: { label: 'ハンドル', options: [['clip', 'セパハン'], ['bar', 'バーハンドル'], ['clipup', 'アップセパハン'], ['clipdown', 'ローセパハン'], ['superbike', 'スーパーバイクハン'],
      ['tracker', 'トラッカーバー'], ['drag', 'ドラッグバー'], ['miniape', 'ミニエイプ'], ['conti', 'コンチハン'], ['taper', 'テーパーハン（ゴールド）']] },
    mirror: { label: 'ミラー', options: [['stock', 'ノーマル'], ['barend', 'バーエンド'], ['none', 'なし（サーキット）'], ['round', '丸型'], ['carbon', 'カーボン'],
      ['wing', 'ウイング型'], ['fold', '可倒式'], ['tall', 'ロングステー'], ['blue', 'ブルーレンズ'], ['square', '角型']] },
    exhaust: { label: 'マフラー', options: [['stock', 'ノーマル'], ['slipon', 'スリップオン（チタン）'], ['short', 'ショートサイレンサー'], ['centerup', 'センターアップ'], ['carbon', 'カーボンスリップオン'],
      ['triangle', 'トライアングル'], ['under', 'アンダーマフラー'], ['dual', 'センターアップ2本出し'], ['megaphone', 'メガホン'], ['burnt', '焼き色チタン']] },
    tail: { label: 'テール', options: [['stock', 'ノーマル'], ['fenderless', 'フェンダーレス'], ['short', 'ショートフェンダー'], ['led', 'LEDテール付き'], ['swing', 'スイングアームマウント'],
      ['side', 'サイドナンバー'], ['long', 'ロングフェンダー'], ['hugger', 'リアハガー付き'], ['seq', 'シーケンシャルウインカー'], ['carbon', 'カーボンフェンダーレス']] },
    seat: { label: 'シート', options: [['tandem', 'タンデム'], ['single', 'シングルシートカウル'], ['gel', 'ゲル入りコンフォート'], ['stitch', 'ダイヤステッチ'], ['low', 'ローシート'],
      ['high', 'ハイシート'], ['race', 'レーシングパッド'], ['twotone', '2トーン'], ['cover', 'カーボンシートカウル'], ['step', '段付きシート']] },
    wheel: { label: 'ホイール', options: [['y5', '5本Yスポーク'], ['ten', '10本スポーク'], ['forged', '鍛造7本'], ['six', '6本スポーク'], ['mesh', 'メッシュ'],
      ['wire', 'ワイヤースポーク'], ['three', '3本スポーク'], ['twin', 'ツイン5本'], ['carbon', 'カーボン'], ['star', 'スター8本']] },
  },
  swatches: {
    main: PAINT,
    sub: PAINT,
    accent: [['#f2f2f2', 'ホワイト'], ['#111111', 'ブラック'], ['#c79a2b', 'ゴールド'], ['#e2611b', 'オレンジ'], ['#c4161c', 'レッド'], ['#33c3d6', 'シアン']],
    frameColor: [['#1c1c1e', 'ブラック'], ['#b8bec6', 'アルミシルバー'], ['#4d5560', 'ガンメタ'], ['#a3121c', 'レッド']],
    seatColor: [['#1b1b1d', 'ブラック'], ['#55585e', 'グレー'], ['#5a3420', 'ブラウン']],
    rimColor: [['#1c1c1e', 'ブラック'], ['#c9ced4', 'シルバー'], ['#c79a2b', 'ゴールド'], ['#8a5a2b', 'ブロンズ'], ['#c4161c', 'レッド']],
    forkColor: [['#c9a227', 'ゴールド'], ['#8c8fa6', 'チタン'], ['#2b2d31', 'ブラック'], ['#c9ced4', 'シルバー']],
    caliperColor: [['#c9a227', 'ゴールド'], ['#c4161c', 'レッド'], ['#2b2d31', 'ブラック'], ['#2a62c9', 'ブルー']],
  },
  colorLabels: {
    main: 'メインカラー', sub: 'サブカラー', accent: 'ライン', frameColor: 'フレーム', seatColor: 'シート表皮',
    rimColor: 'リム', forkColor: 'フロントフォーク', caliperColor: 'キャリパー',
  },
  bools: ['rimStripe', 'zekken'],
  defaults: {
    cowl: 'full', screen: 'std', light: 'slit', livery: 'twotone', bar: 'clip', mirror: 'stock', exhaust: 'stock', tail: 'stock', seat: 'tandem', wheel: 'y5',
    main: '#c4161c', sub: '#25262a', accent: '#f2f2f2', frameColor: '#1c1c1e', seatColor: '#1b1b1d', rimColor: '#1c1c1e', forkColor: '#c9a227', caliperColor: '#c9a227',
    rimStripe: false, zekken: false, number: 27, lower: 0,
  },
  presets: [
    { name: 'ノーマル', spec: {} },
    { name: 'サーキット仕様', spec: { cowl: 'full', screen: 'low', light: 'slit', livery: 'racing', bar: 'clip', mirror: 'none', exhaust: 'short', tail: 'fenderless', seat: 'single', wheel: 'forged',
      main: '#e9ecef', sub: '#e2611b', accent: '#111111', rimColor: '#1c1c1e', forkColor: '#c9a227', caliperColor: '#c9a227', rimStripe: true, zekken: true, number: 27 } },
    { name: 'ストリートファイター', spec: { cowl: 'naked', light: 'round', livery: 'stripe', bar: 'bar', mirror: 'barend', exhaust: 'slipon', tail: 'fenderless', wheel: 'ten',
      main: '#25262a', sub: '#4d5560', accent: '#e2611b', rimColor: '#8a5a2b', forkColor: '#2b2d31', caliperColor: '#c4161c', lower: 8 } },
    { name: 'スポーツツアラー', spec: { screen: 'tall', livery: 'twotone', bar: 'bar', main: '#1d2f6b', sub: '#b8bec6', accent: '#f2f2f2', rimColor: '#c9ced4', forkColor: '#c9ced4', caliperColor: '#2b2d31' } },
    { name: 'ナイトシャドウ', spec: { livery: 'solid', exhaust: 'centerup', tail: 'fenderless', seat: 'single', main: '#25262a', sub: '#25262a', accent: '#4d5560', forkColor: '#2b2d31', caliperColor: '#2b2d31', rimColor: '#1c1c1e', lower: 10 } },
  ],
  constraints: [
    { when: { key: 'cowl', value: 'naked' }, disables: 'screen', message: 'ネイキッド化するとスクリーンは外れます。' },
    { when: { key: 'cowl', value: 'bikini' }, disables: 'screen', message: 'ビキニカウルにはスクリーンが付きません。' },
  ],
  shelf: [
    { id: 'sec-cowl', title: 'カウル', items: [{ kind: 'part', key: 'cowl' }] },
    { id: 'sec-screen', title: 'スクリーン', items: [{ kind: 'part', key: 'screen' }] },
    { id: 'sec-light', title: 'ヘッドライト', items: [{ kind: 'part', key: 'light' }] },
    { id: 'sec-paint', title: '塗装', em: 'PAINT', items: [
      { kind: 'part', key: 'livery', label: 'グラフィック' },
      { kind: 'swatch', key: 'main', label: 'メインカラー' },
      { kind: 'swatch', key: 'sub', label: 'サブカラー' },
      { kind: 'swatch', key: 'accent', label: 'ライン' },
      { kind: 'number', key: 'number', label: 'ゼッケン', toggleKey: 'zekken', min: 0, max: 99 },
    ] },
    { id: 'sec-bar', title: 'ハンドル', items: [{ kind: 'part', key: 'bar' }] },
    { id: 'sec-mirror', title: 'ミラー', items: [{ kind: 'part', key: 'mirror' }] },
    { id: 'sec-exhaust', title: 'マフラー', items: [{ kind: 'part', key: 'exhaust' }] },
    { id: 'sec-tail', title: 'テール', items: [{ kind: 'part', key: 'tail' }] },
    { id: 'sec-seat', title: 'シート', items: [{ kind: 'part', key: 'seat' }] },
    { id: 'sec-wheel', title: 'ホイール', items: [
      { kind: 'part', key: 'wheel' },
      { kind: 'swatch', key: 'rimColor', label: 'リム色' },
      { kind: 'toggle', key: 'rimStripe', label: 'リムストライプ（ライン色）' },
    ] },
    { id: 'sec-fork', title: '足まわり', items: [
      { kind: 'swatch', key: 'forkColor', label: 'フロントフォーク' },
      { kind: 'swatch', key: 'caliperColor', label: 'ブレーキキャリパー' },
    ] },
    { id: 'sec-frameColor', title: 'フレーム・スイングアーム', items: [{ kind: 'swatch', key: 'frameColor', label: '' }] },
    { id: 'sec-seatColor', title: 'シート表皮', items: [{ kind: 'swatch', key: 'seatColor', label: '' }] },
  ],
  partMap: {
    wheel: 'sec-wheel', caliper: 'sec-fork', fork: 'sec-fork', frame: 'sec-frameColor', engine: 'sec-cowl', exhaust: 'sec-exhaust',
    seat: 'sec-seat', paint: 'sec-paint', light: 'sec-light', bar: 'sec-bar', mirror: 'sec-mirror', tail: 'sec-tail', screen: 'sec-screen',
  },
  // 仮の参考価格(実在の製品価格ではない)
  prices: {
    cowl: { half: 38000, naked: 52000, winglet: 128000, carbon: 168000, rocket: 74000, tourer: 98000, bikini: 34800, duct: 88000, under: 56000 },
    screen: { low: 14800, tall: 19800, mini: 12800, double: 21800, smoke: 17800, clear: 16800, iridium: 24800, spoiler: 19800, touring: 22800 },
    light: { round: 28000, square: 26000, projector: 42000, quad: 48000, hex: 38000, eyebrow: 36000, yellow: 9800, hid: 24800, cyclops: 32000 },
    livery: { solid: 30000, stripe: 45000, racing: 68000, tricolor: 72000, checker: 64000, gradient: 58000, lightning: 62000, pinline: 28000, camo: 54000 },
    bar: { bar: 32000, clipup: 26800, clipdown: 24800, superbike: 29800, tracker: 34800, drag: 22800, miniape: 36800, conti: 19800, taper: 38800 },
    mirror: { barend: 6800, none: 3000, round: 5800, carbon: 14800, wing: 12800, fold: 8800, tall: 5800, blue: 7800, square: 5800 },
    exhaust: { slipon: 89800, short: 64800, centerup: 128000, carbon: 98000, triangle: 84800, under: 118000, dual: 168000, megaphone: 72800, burnt: 104000 },
    tail: { fenderless: 19800, short: 14800, led: 26800, swing: 32800, side: 29800, long: 12800, hugger: 22800, seq: 24800, carbon: 34800 },
    seat: { single: 24800, gel: 32800, stitch: 28800, low: 22800, high: 24800, race: 18800, twotone: 26800, cover: 44800, step: 27800 },
    wheel: { ten: 98000, forged: 248000, six: 108000, mesh: 168000, wire: 138000, three: 198000, twin: 148000, carbon: 598000, star: 158000 },
  },
  thumbs: {
    cowl: '380 110 260 250', screen: '480 50 150 130', light: '520 130 120 100', livery: '170 100 480 280',
    bar: '450 95 112 84', mirror: '445 72 148 111', exhaust: '235 190 264 198', tail: '170 130 210 170',
    seat: '230 140 200 110', wheel: '505 240 170 170',
  },
  styleName(s) {
    if (s.cowl === 'naked' || s.cowl === 'bikini') return 'ストリートファイター';
    if (s.zekken && s.mirror === 'none') return 'サーキット仕様';
    if (s.screen === 'tall' && s.bar === 'bar') return 'スポーツツアラー';
    if (s.cowl === 'half') return 'ハーフカウル スポーツ';
    return 'スーパースポーツ';
  },
  weight(s) {
    let w = 166;
    w += pick({ full: 0, half: -2, naked: -5, winglet: 0.4, carbon: -1.5, rocket: -2.5, tourer: 1.5, bikini: -4.2, duct: 0.2, under: -1.2 }, s.cowl);
    w += pick({ tall: 0.2, touring: 0.4, mini: -0.1, double: 0.1 }, s.screen);
    w += pick({ quad: 0.2, cyclops: 0.3 }, s.light);
    w += pick({ superbike: 0.3, tracker: 0.5, miniape: 0.6, taper: 0.2 }, s.bar);
    w += pick({ stock: 0, slipon: -3.2, short: -4, centerup: -1, carbon: -3.8, triangle: -3, under: -1.5, dual: 0.8, megaphone: -2.4, burnt: -3.2 }, s.exhaust);
    w += pick({ fenderless: -1.2, short: -0.6, led: -1.1, swing: -0.4, side: -0.5, long: 0.3, hugger: 0.4, seq: -1.1, carbon: -1.4 }, s.tail);
    w += pick({ none: -0.8, carbon: -0.3, wing: -0.1, fold: 0.1, tall: 0.1 }, s.mirror);
    w += pick({ single: 0.3, gel: 0.6, high: 0.3, low: -0.3, race: -0.2, cover: 0.1 }, s.seat);
    w += pick({ forged: -2.5, six: 0.3, mesh: 0.5, wire: 1.5, three: -1.5, twin: -0.5, carbon: -3.5, star: -1 }, s.wheel);
    return w;
  },
  sheet(s) {
    const lower = Number(s.lower);
    const rows = ['cowl', 'screen', 'light', 'bar', 'mirror', 'exhaust', 'tail', 'seat', 'wheel', 'livery'].map(
      (k): [string, string] => [this.parts[k].label, k === 'screen' && (s.cowl === 'naked' || s.cowl === 'bikini') ? '—' : optLabel(this, k, s[k])],
    );
    const colors = ['main', 'sub', 'accent', 'frameColor', 'rimColor', 'forkColor', 'caliperColor', 'seatColor'].map(
      (k): [string, string, string | null] => [this.colorLabels[k], colorName(this, k, s[k]), String(s[k])],
    );
    colors.push(['ゼッケン', s.zekken ? `#${s.number}` : 'なし', null]);
    const specs: [string, string][] = [
      ['シート高', `${795 + seatHeightOf(String(s.seat)) - lower * 2} mm`],
      ['最低地上高', `${148 - lower * 2} mm`],
      ['車両重量', `${this.weight(s).toFixed(1)} kg`],
    ];
    return { rows, colors, specs };
  },
  randomExtra(s, rand) {
    s.rimStripe = rand() < 0.5;
    s.zekken = rand() < 0.3;
    s.number = Math.floor(rand() * 99) + 1;
  },
  draw(s) {
    return drawSupersport(s, this.wheelbase);
  },
  drawView(s, view) {
    return view === 'front' ? drawSupersportFront(s) : drawSupersportRear(s);
  },
};
