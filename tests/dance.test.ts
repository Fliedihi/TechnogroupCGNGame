import { expect, test } from 'vitest';
import { advance, BEAT, beatTime, hit, isDone, newDance, type Dance } from '../src/rules/dance';

/** Moves the clock in small frames, like the game does. */
const to = (d: Dance, time: number) => {
  while (d.time < time - 1e-9) d = advance(d, Math.min(0.05, time - d.time));
  return d;
};

test('a relaxed 96 beats per minute with a lead-in of four', () => {
  expect(BEAT).toBeCloseTo(60 / 96);
  expect(beatTime(0)).toBeCloseTo(4 * BEAT);
});
test('on the beat is perfect, a little off is good, far off is a miss', () => {
  expect(hit(to(newDance(), beatTime(0) + 0.05)).judged).toEqual(['perfect']);
  expect(hit(to(newDance(), beatTime(0) - 0.12)).judged).toEqual(['good']);
  expect(hit(to(newDance(), beatTime(0) + 0.25)).judged).toEqual(['miss']);
});
test('tapping during the count-in costs nothing', () =>
  expect(hit(to(newDance(), BEAT)).judged).toEqual([]));
test('one judgement per beat', () => {
  const d = hit(to(newDance(), beatTime(0)));
  expect(hit(d)).toBe(d);
});
test('a beat nobody tapped is a miss, and the dance ends after sixteen', () => {
  expect(to(newDance(), beatTime(0) + 0.21).judged).toEqual(['miss']);
  const end = to(newDance(), beatTime(15) + 0.21);
  expect(end.judged).toHaveLength(16);
  expect(isDone(end)).toBe(true);
  expect(hit(end)).toBe(end);
});
test('a phone that was locked does not skip beats', () => expect(advance(newDance(), 60).time).toBe(0.25));
