import { expect, test } from 'vitest';
import { BUILTIN_VEHICLES as VEHICLES } from '../catalog';
import { VIEWS, drawView, hasView } from './views';

const VEHICLE_IDS = Object.keys(VEHICLES);

test.each(VEHICLE_IDS)('%s: すべてのプリセットが描画でき、クリックできる部位が棚に対応している', (id) => {
  const v = VEHICLES[id];
  const sections = new Set(v.shelf.map((s) => s.id));
  for (const p of v.presets) {
    const svg = v.draw({ ...v.defaults, ...p.spec });
    expect(svg).not.toContain('undefined');
    for (const part of svg.matchAll(/data-part="(\w+)"/g)) {
      expect(sections.has(v.partMap[part[1]]), `${part[1]} の移動先`).toBe(true);
    }
  }
});

test.each(VEHICLE_IDS)('%s: 見られる向きでは、すべてのパーツが描けて、クリックできる部位が棚に対応している', (id) => {
  const v = VEHICLES[id];
  const sections = new Set(v.shelf.map((s) => s.id));
  const views = VIEWS.map((x) => x.id).filter((x) => hasView(v, x));
  for (const view of views) {
    for (const [slot, p] of Object.entries(v.parts)) {
      for (const [code] of p.options) {
        const svg = drawView(v, { ...v.defaults, [slot]: code }, view);
        expect(svg, `${view} ${slot}.${code}`).not.toMatch(/undefined|NaN/);
        for (const part of svg.matchAll(/data-part="(\w+)"/g)) expect(sections.has(v.partMap[part[1]]), `${view} ${part[1]}`).toBe(true);
      }
    }
  }
});

test('スーパースポーツは4方向、アメリカンは側面だけ見られる。左側面ではマフラー(右側に付く)を描かない', () => {
  expect(VIEWS.every((x) => hasView(VEHICLES.V001, x.id))).toBe(true);
  expect(hasView(VEHICLES.V002, 'front')).toBe(false);
  expect(hasView(VEHICLES.V002, 'left')).toBe(true);
  for (const v of [VEHICLES.V001, VEHICLES.V002]) expect(drawView(v, v.defaults, 'left')).not.toContain('data-part="exhaust"><path');
});
