import { expect, test } from 'vitest';
import { BOTTLE_COUNT, BOTTLE_PAY, SOLD_PILL, STREET_PILL } from '../src/config';
import { MOVES } from '../src/data/moves';
import { HELP, STREET_FINDS } from '../src/data/help';

const text = JSON.stringify({ HELP, STREET_FINDS });

test('explains the goal, how to play and what lies in the streets', () => {
  expect(HELP.map((s) => s.title)).toEqual(['Goal', 'How to play', 'Earning money', 'Energy', 'Score']);
  expect(STREET_FINDS.map((f) => f.kind)).toEqual(['pill', 'bottles']);
});
test('the numbers are the ones the game really uses', () => {
  expect(text).toContain(`${STREET_PILL.count} in the streets, +${STREET_PILL.energy} energy`);
  expect(text).toContain(`${BOTTLE_COUNT} in the streets, +${BOTTLE_PAY} €`);
  expect(text).toContain(`${SOLD_PILL.price} € for +${SOLD_PILL.energy} energy`);
  for (const move of MOVES.filter((m) => m.price)) expect(text).toContain(`${move.name} ${move.price} €`);
});
