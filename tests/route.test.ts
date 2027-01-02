import { expect, test } from 'vitest';
import { buildGrid, isWalkable, type MapData, type Point } from '../src/rules/map';
import { distanceField, pathFrom, pathLength } from '../src/rules/route';

const grid = (...pts: [number, number][][]) =>
  buildGrid({ width: 400, height: 400, river: [], roads: pts.map((p) => ({ kind: 'primary', pts: p })) } as MapData);
// An L-shaped street: right along y=100, then down along x=300.
const bend = grid([[20, 100], [300, 100]], [[300, 100], [300, 300]]);
const goal = { x: 300, y: 300 };
const field = distanceField(bend, goal);

test('the way follows the streets to the goal', () => {
  const path = pathFrom(bend, field, { x: 20, y: 100 });
  for (const p of path) expect(isWalkable(bend, p)).toBe(true);
  const end = path.at(-1)!;
  expect(Math.hypot(end.x - goal.x, end.y - goal.y)).toBeLessThan(8);
  expect(path.some((p: Point) => p.x > 280 && p.y < 120)).toBe(true); // goes round the corner
});
test('the way is about as long as the streets', () => {
  const length = pathLength(pathFrom(bend, field, { x: 20, y: 100 }));
  expect(length).toBeGreaterThan(430);
  expect(length).toBeLessThan(490);
});
test('no way, no line', () => {
  const split = grid([[20, 100], [100, 100]], [[200, 300], [300, 300]]);
  expect(pathFrom(split, distanceField(split, goal), { x: 20, y: 100 })).toEqual([]);
  expect(pathFrom(bend, field, { x: 20, y: 390 })).toEqual([]);
});
