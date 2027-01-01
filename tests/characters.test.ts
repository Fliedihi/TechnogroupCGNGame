import { expect, test } from 'vitest';
import { CHARACTERS } from '../src/data/characters';
import { loadLast, saveLast } from '../src/rules/storage';

test('the three characters', () =>
  expect(CHARACTERS.map((c) => [c.id, c.name, c.heightCm, c.hairStyle])).toEqual([
    ['nadine', 'Nadine', 180, 'long'],
    ['nathalie', 'Nathalie', 175, 'short'],
    ['ric', 'Ric', 175, 'dreads'],
  ]));
test('remembers the last pick', () => {
  const data = new Map<string, string>();
  const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  saveLast('ric', store);
  expect(loadLast(store)).toBe('ric');
});
test('blocked storage never breaks the game', () => {
  const blocked = {
    getItem: (): string => { throw new Error('SecurityError'); },
    setItem: (): void => { throw new Error('QuotaExceededError'); },
  };
  expect(loadLast(blocked)).toBeNull();
  expect(() => saveLast('ric', blocked)).not.toThrow();
  expect(loadLast()).toBeNull(); // no window at all
});
