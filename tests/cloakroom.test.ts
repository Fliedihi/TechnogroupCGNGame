import { expect, test } from 'vitest';
import { answer, correct, isOver, newCloakroom, remembering, wait } from '../src/rules/cloakroom';

let seed = 3;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const c = newCloakroom(random);
const ready = () => {
  let s = c;
  while (remembering(s)) s = wait(s, 0.25);
  return s;
};
const right = (s: typeof c) => s.tickets.indexOf(s.asks[s.answers.length]);

test('six different tickets and four guests asking for four of them', () => {
  expect(new Set(c.tickets).size).toBe(6);
  expect(new Set(c.asks).size).toBe(4);
  for (const a of c.asks) expect(c.tickets).toContain(a);
});
test('you cannot answer while the numbers are still showing', () => {
  expect(remembering(c)).toBe(true);
  expect(answer(c, 0)).toBe(c);
});
test('a locked phone does not use up the time to remember', () => expect(remembering(wait(c, 60))).toBe(true));
test('right coats count', () => {
  let s = ready();
  s = answer(s, right(s));
  s = answer(s, (right(s) + 1) % 6);
  s = answer(s, right(s));
  s = answer(s, right(s));
  expect(correct(s)).toBe(3);
  expect(isOver(s)).toBe(true);
  expect(answer(s, 0)).toBe(s);
});
