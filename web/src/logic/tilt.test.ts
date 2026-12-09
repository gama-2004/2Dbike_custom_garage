import { expect, test } from 'vitest';
import { VIEWS } from '../render/views';
import { TILT_LAYERS, TILT_THICKNESS, snapTheta, thetaFor, tiltBrightness, turnFromDrag, viewAt } from './tilt';

const ALL = VIEWS.map((v) => v.id);

test('右にドラッグすると前が奥へ回るので、右側面の次は背面、その次が左側面', () => {
  expect(ALL).toEqual(['right', 'rear', 'left', 'front']);
});

test('ドラッグした距離だけ回る', () => {
  expect(turnFromDrag(0, 100)).toBe(40);
  expect(turnFromDrag(90, -50)).toBe(70);
  expect(Object.is(turnFromDrag(0, -0.4), 0)).toBe(true);
});

test('90度ごとに次の向きになり、45度を境に切り替わる', () => {
  expect(viewAt(0, ALL)).toEqual({ view: 'right', local: 0 });
  expect(viewAt(30, ALL)).toEqual({ view: 'right', local: 30 });
  expect(viewAt(50, ALL)).toEqual({ view: 'rear', local: -40 });
  expect(viewAt(180, ALL).view).toBe('left');
  expect(viewAt(-90, ALL).view).toBe('front');
  expect(viewAt(360, ALL).view).toBe('right');
});

test('正面・背面のない車両は、右側面と左側面を交互に見る', () => {
  expect(viewAt(90, ['right', 'left']).view).toBe('left');
  expect(viewAt(180, ['right', 'left']).view).toBe('right');
});

test('指を離すと近い向きに戻り、ボタンでは近い回り方で目的の向きになる', () => {
  expect(snapTheta(40)).toBe(0);
  expect(snapTheta(50)).toBe(90);
  expect(thetaFor('rear', 0, ALL)).toBe(90);
  expect(thetaFor('front', 0, ALL)).toBe(-90);
  expect(thetaFor('left', 360, ALL)).toBe(540);
  expect(viewAt(thetaFor('left', 360, ALL), ALL).view).toBe('left');
});

test('真横がいちばん明るく、傾けるほど少し暗い', () => {
  expect(tiltBrightness(0)).toBe(1);
  expect(tiltBrightness(30)).toBe(tiltBrightness(-30));
  expect(tiltBrightness(45)).toBeGreaterThan(0.8);
});

test('厚みの図は奥ほど暗く、どれも手前の図より暗い', () => {
  const b = TILT_LAYERS.map((l) => l.brightness);
  expect(b).toEqual([...b].sort((x, y) => y - x));
  for (const x of b) expect(x).toBeLessThan(tiltBrightness(45));
  expect(TILT_LAYERS.at(-1)!.depth).toBe(TILT_THICKNESS);
});
