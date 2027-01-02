import { expect, test } from 'vitest';
import { CLUBS } from '../src/data/clubs';
import { GROOVES } from '../src/data/grooves';

test('every club has its own beat', () => {
  expect(Object.keys(GROOVES).sort()).toEqual(CLUBS.map((c) => c.id).sort());
  const own = Object.values(GROOVES).map((g) => `${g.bpm}|${g.notes}`);
  expect(new Set(own).size).toBe(8);
  expect(new Set(Object.values(GROOVES).map((g) => `${g.notes}`)).size).toBe(8);
});
test('all beats are fair: sixteen taps, in order, never closer than half a beat, relaxed tempo', () => {
  for (const g of Object.values(GROOVES)) {
    expect(g.notes).toHaveLength(16);
    for (let i = 1; i < 16; i++) expect(g.notes[i] - g.notes[i - 1]).toBeGreaterThanOrEqual(0.5);
    expect(g.bpm).toBeGreaterThanOrEqual(86);
    expect(g.bpm).toBeLessThanOrEqual(106);
  }
});
