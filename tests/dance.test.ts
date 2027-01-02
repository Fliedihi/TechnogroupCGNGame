import { expect, test } from 'vitest';
import { advance, beatLength, hit, isDone, newDance, noteTime, type Dance } from '../src/rules/dance';

const groove = { bpm: 96, notes: [0, 1, 2, 3, 4, 4.5, 5, 7] };
const start = () => newDance(groove);
/** Moves the clock in small frames, like the game does. */
const to = (d: Dance, time: number) => {
  while (d.time < time - 1e-9) d = advance(d, Math.min(0.05, time - d.time));
  return d;
};
const at = (i: number) => noteTime(start(), i);

test('notes follow the club tempo after a count-in of four', () => {
  expect(beatLength(start())).toBeCloseTo(60 / 96);
  expect(at(0)).toBeCloseTo(4 * (60 / 96));
  expect(at(5)).toBeCloseTo(8.5 * (60 / 96));
});
test('on the beat is perfect, a little off is good, far off is a miss', () => {
  expect(hit(to(start(), at(0) + 0.05)).judged).toEqual(['perfect']);
  expect(hit(to(start(), at(0) - 0.12)).judged).toEqual(['good']);
  expect(hit(to(start(), at(0) - 0.24)).judged).toEqual(['miss']);
});
test('tapping during the count-in or into a rest costs nothing', () => {
  expect(hit(to(start(), 0.6)).judged).toEqual([]);
  const rest = to(start(), at(6) + 0.3);
  expect(hit(rest)).toBe(rest);
});
test('quick double taps both count', () => {
  let d = to(start(), at(4));
  d = hit(d);
  d = hit(to(d, at(5)));
  expect(d.judged.slice(-2)).toEqual(['perfect', 'perfect']);
});
test('one judgement per note', () => {
  const d = hit(to(start(), at(0)));
  expect(hit(d)).toBe(d);
});
test('untapped notes are misses and the dance ends after the last one', () => {
  expect(to(start(), at(0) + 0.21).judged).toEqual(['miss']);
  const end = to(start(), at(7) + 0.21);
  expect(end.judged).toHaveLength(8);
  expect(isDone(end)).toBe(true);
  expect(hit(end)).toBe(end);
});
test('a phone that was locked does not skip notes', () => expect(advance(start(), 60).time).toBe(0.25));
