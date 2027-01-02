import { expect, test } from 'vitest';
import { answer, correct, isOver, newCloakroom, remembering, round, wait, type Cloakroom } from '../src/rules/cloakroom';
import { OBJECTS } from '../src/data/objects';

let seed = 3;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const c = newCloakroom(random);
const ready = (s: Cloakroom) => {
  while (remembering(s)) s = wait(s, 0.25);
  return s;
};

test('four guests, each with a new set of four different things', () => {
  expect(c.rounds).toHaveLength(4);
  for (const r of c.rounds) {
    expect(new Set(r.items).size).toBe(4);
    for (const item of r.items) expect(Object.keys(OBJECTS)).toContain(item);
    expect([0, 1, 2, 3]).toContain(r.ask);
  }
  expect(new Set(c.rounds.map((r) => r.items.join())).size).toBe(4);
});
test('you cannot answer while the things are still showing', () => {
  expect(remembering(c)).toBe(true);
  expect(answer(c, 0)).toBe(c);
});
test('a locked phone does not use up the time to look', () => expect(remembering(wait(c, 60))).toBe(true));
test('every guest starts with a fresh look', () => {
  const s = answer(ready(c), 0);
  expect(remembering(s)).toBe(true);
  expect(round(s)).toBe(s.rounds[1]);
  expect(answer(s, 0)).toBe(s);
});
test('right hangers count and it ends after the fourth guest', () => {
  let s = c;
  for (const wrong of [false, true, false, false]) {
    s = ready(s);
    s = answer(s, (round(s).ask + (wrong ? 1 : 0)) % 4);
  }
  expect(correct(s)).toBe(3);
  expect(isOver(s)).toBe(true);
  expect(answer(s, 0)).toBe(s);
});
