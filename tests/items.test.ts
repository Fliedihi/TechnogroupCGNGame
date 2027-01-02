import { expect, test } from 'vitest';
import { CLUBS } from '../src/data/clubs';
import cologne from '../src/data/cologne.json';
import { buildGrid, isWalkable, project, reachable, type MapData, type Point } from '../src/rules/map';
import { sellerSpot, spawnItems } from '../src/rules/items';
import { addRecord, loadRecords, renameRecord } from '../src/rules/records';
import { loadMoves, loadName, loadSound, saveMoves, saveName, saveSound, loadSide, saveSide } from '../src/rules/storage';

const map = cologne as unknown as MapData;
const grid = buildGrid(map);
const clubs = CLUBS.map((c) => project(c.lat, c.lon));
const fromClubs = (p: Point) => Math.min(...clubs.map((c) => Math.hypot(c.x - p.x, c.y - p.y)));
let seed = 1;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const can = reachable(grid, clubs[0]);

test('25 bottle bags and 5 pills on streets you can reach', () => {
  const items = spawnItems(map, grid, random);
  expect(items.filter((i) => i.kind === 'bottles')).toHaveLength(25);
  expect(items.filter((i) => i.kind === 'pill')).toHaveLength(5);
  for (const i of items) expect(isWalkable(grid, i) && can(i)).toBe(true);
  for (const i of items.filter((x) => x.kind === 'pill')) expect(fromClubs(i)).toBeGreaterThan(60);
});
test('the seller stands on a street, away from every club', () => {
  const s = sellerSpot();
  expect(isWalkable(grid, s) && can(s)).toBe(true);
  expect(fromClubs(s)).toBeGreaterThan(60);
});

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};
const blocked = {
  getItem: (): string => { throw new Error('blocked'); },
  setItem: (): void => { throw new Error('blocked'); },
};
const record = (score: number) => ({ nickname: 'Ric', character: 'ric', score, date: '2027-01-02', version: '0.2.0' });

test('learned moves are remembered', () => {
  const store = memory();
  saveMoves(['twostep', 'robot'], store);
  expect(loadMoves(store)).toEqual(['twostep', 'robot']);
});
test('the best five records are kept, best first', () => {
  const store = memory();
  for (const s of [10, 60, 30, 50, 20, 40]) addRecord(record(s), store);
  expect(loadRecords(store).map((r) => r.score)).toEqual([60, 50, 40, 30, 20]);
});
test('blocked or broken storage gives empty lists', () => {
  expect(loadMoves(blocked)).toEqual([]);
  expect(() => saveMoves(['robot'], blocked)).not.toThrow();
  expect(loadRecords(blocked)).toEqual([]);
  expect(() => addRecord(record(1), blocked)).not.toThrow();
  const broken = { getItem: () => '{"not":"a list"', setItem: () => {} };
  expect(loadMoves(broken)).toEqual([]);
  expect(loadRecords({ getItem: () => '{"a":1}' })).toEqual([]);
});
test('a new name is put on the record just made', () => {
  const store = memory();
  addRecord(record(10), store);
  const mine = record(20);
  addRecord(mine, store);
  renameRecord(mine, 'Mats', store);
  expect(loadRecords(store).map((r) => r.nickname)).toEqual(['Mats', 'Ric']);
  saveName('Mats', store);
  expect(loadName(store)).toBe('Mats');
  expect(loadName(blocked)).toBeNull();
});
test('sound is on until switched off', () => {
  const store = memory();
  expect(loadSound(store)).toBe(true);
  saveSound(false, store);
  expect(loadSound(store)).toBe(false);
  expect(loadSound(blocked)).toBe(true);
});

test('the joystick sits left unless the player chose right', () => {
  const store = memory();
  expect(loadSide(store)).toBe('left');
  saveSide('right', store);
  expect(loadSide(store)).toBe('right');
  expect(loadSide(blocked)).toBe('left');
});
