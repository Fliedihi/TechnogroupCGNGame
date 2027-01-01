import { expect, test } from 'vitest';
import { drag, idleStick, press, release } from '../src/rules/joystick';
import { buildGrid, type MapData } from '../src/rules/map';
import { step } from '../src/rules/movement';

const grid = (...pts: [number, number][][]) =>
  buildGrid({ width: 400, height: 400, river: [], roads: pts.map((p) => ({ kind: 'primary', pts: p })) } as MapData);
const open = grid(...Array.from({ length: 51 }, (_, i): [number, number][] => [[0, i * 8], [400, i * 8]]));
const street = grid([[0, 100], [400, 100]]); // walkable y from 88 up to 112

test('walks 90 px per second', () =>
  expect(step(open, { x: 100, y: 100 }, { x: 1, y: 0 }, 0.25)).toEqual({ x: 122.5, y: 100 }));
test('diagonal is not faster', () => {
  const p = step(open, { x: 100, y: 100 }, { x: 1, y: 1 }, 0.25);
  expect(Math.hypot(p.x - 100, p.y - 100)).toBeCloseTo(22.5);
});
test('a long frame is capped', () => expect(step(open, { x: 100, y: 100 }, { x: 1, y: 0 }, 9).x).toBe(122.5));
test('stops at a wall', () =>
  expect(step(street, { x: 100, y: 110 }, { x: 0, y: 1 }, 0.25)).toEqual({ x: 100, y: 110 }));
test('slides along a wall', () => {
  const p = step(street, { x: 100, y: 110 }, { x: 1, y: 1 }, 0.25);
  expect(p.y).toBe(110);
  expect(p.x).toBeGreaterThan(100);
});

const held = drag(press(idleStick, 1, { x: 50, y: 50 }), 1, { x: 70, y: 50 });
test('drag sets the direction, capped at 1', () => {
  expect(held.dir).toEqual({ x: 0.5, y: 0 });
  expect(drag(held, 1, { x: 50, y: 250 }).dir).toEqual({ x: 0, y: 1 });
});
test('a second finger changes nothing', () => {
  expect(press(held, 2, { x: 300, y: 300 })).toBe(held);
  expect(drag(held, 2, { x: 300, y: 300 })).toBe(held);
  expect(release(held, 2)).toBe(held);
});
test('lifting or losing the finger stops the character', () => {
  expect(release(held, 1).dir).toEqual({ x: 0, y: 0 });
  expect(release(held).dir).toEqual({ x: 0, y: 0 });
});
