import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { BACKGROUNDS, useBackground, type BackgroundId } from './background';

const st = () => useBackground.getState();

test('背景は最初は方眼で、選び直せる。一覧にない値は無視する', () => {
  expect(st().bg).toBe('grid');
  st().setBg('night');
  expect(st().bg).toBe('night');
  st().setBg('nothing' as BackgroundId);
  expect(st().bg).toBe('night');
});

test('方眼(標準)以外のすべての背景に、見た目の定義がある', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  for (const b of BACKGROUNDS.filter((x) => x.id !== 'grid')) expect(css, b.id).toContain(`.stage[data-bg="${b.id}"]`);
});
