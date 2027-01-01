import { expect, test } from 'vitest';
import { clockText, newNight, spend, tick } from '../src/rules/night';

test('clock runs one game minute per second', () => {
  let n = newNight();
  for (let i = 0; i < 360; i++) n = tick(n, 0.25, false);
  expect(clockText(n)).toBe('23:30');
});
test('a long pause counts as one short step', () => expect(tick(newNight(), 120, true).minutes).toBe(0.25));
test('ends in the morning', () => {
  const n = spend(newNight(), 600, 0);
  expect(n).toMatchObject({ over: 'morning', minutes: 600 });
  expect(clockText(n)).toBe('08:00');
});
test('ends exhausted, never below zero', () =>
  expect(spend(newNight(), 1, 150)).toMatchObject({ over: 'exhausted', energy: 0 }));
test('a finished night stays finished', () => {
  const e = spend(newNight(), 600, 0);
  expect(tick(e, 0.25, true)).toEqual(e);
});
test('walking costs more than standing', () =>
  expect(tick(newNight(), 0.25, true).energy).toBeLessThan(tick(newNight(), 0.25, false).energy));
