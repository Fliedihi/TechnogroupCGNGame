import { expect, test } from 'vitest';
import { buildGrid, isWalkable, project, reachable, type MapData } from '../src/rules/map';

const road = (...pts: [number, number][]) => ({ kind: 'primary' as const, pts });
const map = (...roads: MapData['roads']): MapData => ({ width: 400, height: 400, roads, river: [] });

test('north-west corner is the origin', () => expect(project(50.962, 6.88)).toEqual({ x: 0, y: 0 }));
test('south-east corner', () => {
  const p = project(50.918, 6.995);
  expect(Math.abs(p.x - 3226.7)).toBeLessThan(1);
  expect(Math.abs(p.y - 1959.2)).toBeLessThan(1);
});
test('only roads are walkable', () => {
  const g = buildGrid(map(road([20, 100], [300, 100])));
  expect(isWalkable(g, { x: 150, y: 100 })).toBe(true);
  expect(isWalkable(g, { x: 150, y: 200 })).toBe(false);
  expect(isWalkable(g, { x: -4, y: 100 })).toBe(false);
  expect(isWalkable(g, { x: 150, y: 401 })).toBe(false);
});
test('diagonal roads have no gaps', () => {
  const g = buildGrid(map(road([0, 0], [300, 200])));
  const can = reachable(g, { x: 0, y: 0 });
  expect(can({ x: 300, y: 200 })).toBe(true);
});
test('reachable only along connected roads', () => {
  const a = road([20, 100], [100, 100]);
  const b = road([200, 100], [300, 100]);
  expect(reachable(buildGrid(map(a, b)), { x: 20, y: 100 })({ x: 300, y: 100 })).toBe(false);
  const join = road([100, 100], [200, 100]);
  expect(reachable(buildGrid(map(a, b, join)), { x: 20, y: 100 })({ x: 300, y: 100 })).toBe(true);
});
