import { statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CLUBS } from '../src/data/clubs';
import cologne from '../src/data/cologne.json';
import { STOPS } from '../src/data/stops';
import { buildGrid, isWalkable, project, reachable, type MapData } from '../src/rules/map';

const map = cologne as unknown as MapData;
const grid = buildGrid(map);
const places = [...CLUBS, ...STOPS];
const at = (p: { lat: number; lon: number }) => project(p.lat, p.lon);

test('the eight clubs', () =>
  expect(CLUBS.map((c) => c.name).sort()).toEqual(
    ['Bootshaus', 'Club Ehrenfeld', 'Ehrenfeld Garagen', 'Fi', 'Odonien', 'Red Cat', 'Schrotty', 'Zimmermanns'],
  ));
test('seven tram stops', () => expect(STOPS).toHaveLength(7));
test.each(places)('$name is on a street you can walk to', (place) => {
  const p = at(place);
  expect(p.x).toBeGreaterThan(0);
  expect(p.x).toBeLessThan(map.width);
  expect(p.y).toBeGreaterThan(0);
  expect(p.y).toBeLessThan(map.height);
  expect(isWalkable(grid, p)).toBe(true);
  const home = at(CLUBS.find((c) => c.id === 'ehrenfeld')!);
  expect(reachable(grid, home)(p)).toBe(true);
});
test('the Rhine is there and the file is small', () => {
  expect(map.river.length).toBeGreaterThan(0);
  expect(statSync('src/data/cologne.json').size).toBeLessThan(400_000);
});
