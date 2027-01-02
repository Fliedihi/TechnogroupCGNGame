import { expect, test } from 'vitest';
import { hudLayout, minimapPoint, minimapView } from '../src/rules/layout';

const city = { width: 3227, height: 1960 };

test.each([[320, 568], [390, 844], [844, 390]])('minimap sits top right on %i x %i', (w, h) => {
  const l = hudLayout(w, h);
  const m = l.minimap;
  expect(m.x + m.width).toBe(w - 8);
  expect(m.y).toBe(8);
  expect(m.width / m.height).toBeCloseTo(city.width / city.height, 1);
  expect(m.y + m.height).toBeLessThan(l.stickZone.y);
  expect(l.banner.y).toBeGreaterThan(m.y + m.height);
});
test.each([[320, 568], [390, 844]])('energy sits under the clock, clear of the minimap on %i x %i', (w, h) => {
  const l = hudLayout(w, h);
  expect(l.energy.x).toBe(l.clock.x);
  expect(l.energy.y).toBeGreaterThan(l.clock.y + 22);
  expect(l.energy.x + 120).toBeLessThan(l.minimap.x);
});
test('places the player dot in proportion', () => {
  const m = { x: 100, y: 8, width: 160, height: 97 };
  const whole = { x: 0, y: 0, ...city };
  expect(minimapPoint({ x: 0, y: 0 }, m, whole)).toEqual({ x: 100, y: 8 });
  expect(minimapPoint({ x: 3227, y: 1960 }, m, whole)).toEqual({ x: 260, y: 105 });
});

test('the minimap shows the neighbourhood, not the whole city', () => {
  const view = minimapView({ x: 1600, y: 1000 }, city);
  expect(view.width).toBeLessThan(city.width / 2);
  expect(view.width / view.height).toBeCloseTo(city.width / city.height, 2);
  expect(view.x + view.width / 2).toBeCloseTo(1600);
});
test('the view stops at the city edge', () => {
  expect(minimapView({ x: 0, y: 0 }, city)).toMatchObject({ x: 0, y: 0 });
  const v = minimapView({ x: 3227, y: 1960 }, city);
  expect(v.x + v.width).toBeCloseTo(3227);
  expect(v.y + v.height).toBeCloseTo(1960);
});
test('a far-away goal sits on the edge of the minimap', () => {
  const box = { x: 100, y: 8, width: 160, height: 97 };
  const view = minimapView({ x: 0, y: 0 }, city);
  expect(minimapPoint({ x: 3000, y: 1900 }, box, view)).toEqual({ x: 260, y: 105 });
});
