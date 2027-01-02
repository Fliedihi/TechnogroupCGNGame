import { expect, test } from 'vitest';
import { MOVES } from '../src/data/moves';
import {
  buyMove, buyPill, collectBottles, collectPill, dance, deliver, drink, enter, newGame, score, shift,
  skillLevel, takeRecords, type Game, type Judgement,
} from '../src/rules/game';

const perfect: Judgement[] = Array(8).fill('perfect');
const rich = (over: Partial<Game> = {}): Game => ({ ...newGame(), money: 200, ...over });
const tired = (energy: number, over: Partial<Game> = {}) => rich({ night: { minutes: 0, energy, over: null }, ...over });

test('a new night: 10 euros and the Two-Step', () =>
  expect(newGame()).toMatchObject({ money: 10, moves: ['twostep'], dancePoints: 0 }));
test('remembered moves come along, unknown ones do not', () =>
  expect(newGame(['robot', 'hack']).moves).toEqual(['twostep', 'robot']));
test('harder moves cost and earn strictly more', () => {
  for (let i = 1; i < MOVES.length; i++) {
    for (const k of ['price', 'energy', 'points'] as const) expect(MOVES[i][k]).toBeGreaterThan(MOVES[i - 1][k]);
  }
});
test('the teacher sells a move once', () => {
  const g = buyMove(rich(), 'shuffle');
  expect(g).toMatchObject({ money: 180, moves: ['twostep', 'shuffle'] });
  expect(buyMove(g, 'shuffle')).toBe(g);
});
test('no money, no lesson; no such move, no charge', () => {
  const poor = newGame();
  expect(buyMove(poor, 'shuffle')).toBe(poor);
  const g = rich();
  expect(buyMove(g, 'moonwalk')).toBe(g);
});
test('dancing costs the move energy and 15 minutes and scores', () => {
  const g = dance(newGame(), 'twostep', perfect);
  expect(g.night).toMatchObject({ energy: 94, minutes: 15 });
  expect(g.dancePoints).toBe(80);
  expect(g.hits).toBe(8);
});
test('good is half, miss is nothing', () =>
  expect(dance(newGame(), 'twostep', ['good', 'good', 'miss']).dancePoints).toBe(10));
test('you cannot dance a move you do not know', () => {
  const g = newGame();
  expect(dance(g, 'robot', perfect)).toBe(g);
});
test('practice raises the level and adds 10 percent', () => {
  const g = rich({ hits: 80 });
  expect(skillLevel(g)).toBe(2);
  expect(dance(g, 'twostep', perfect).dancePoints).toBe(88);
  expect(skillLevel(rich({ hits: 9999 }))).toBe(5);
});
test('the last energy still scores, then the night is over', () => {
  const g = dance(tired(2), 'twostep', perfect);
  expect(g.dancePoints).toBe(80);
  expect(g.night.over).toBe('exhausted');
  expect(dance(g, 'twostep', perfect)).toBe(g);
  expect(buyPill(g)).toBe(g);
});
test('a drink costs, and the first one in a club meets someone', () => {
  const g = drink(rich(), 'fi');
  expect(g).toMatchObject({ money: 196, met: ['fi'] });
  expect(g.night).toMatchObject({ energy: 95, minutes: 5 });
  expect(drink(g, 'fi').met).toEqual(['fi']);
  const broke = rich({ money: 3 });
  expect(drink(broke, 'fi')).toBe(broke);
});
test('a cloakroom shift pays per right coat, once per club', () => {
  const g = shift(newGame(), 'fi', 3);
  expect(g.money).toBe(19);
  expect(g.night).toMatchObject({ energy: 94, minutes: 45 });
  expect(shift(g, 'fi', 4)).toBe(g);
  expect(shift(newGame(), 'fi', 0)).toMatchObject({ money: 10, shifts: ['fi'] });
  expect(shift(newGame(), 'fi', 99).money).toBe(22);
});
test('records: one case at a time, paid at the right club', () => {
  const g = takeRecords(newGame(), 'fi', 'odonien');
  expect(g.delivery).toBe('odonien');
  expect(takeRecords(g, 'fi', 'redcat')).toBe(g);
  expect(deliver(g, 'fi')).toBe(g);
  const done = deliver(g, 'odonien');
  expect(done).toMatchObject({ money: 28, delivery: null });
  expect(done.night.energy).toBe(96);
  const none = newGame();
  expect(takeRecords(none, 'fi', 'fi')).toBe(none);
});
test('bottles and pills', () => {
  expect(collectBottles(newGame()).money).toBe(12);
  expect(collectPill(tired(50)).night.energy).toBe(70);
  expect(collectPill(tired(95)).night.energy).toBe(100);
  const g = buyPill(tired(50));
  expect(g.money).toBe(185);
  expect(g.night.energy).toBe(80);
  const full = rich();
  expect(buyPill(full)).toBe(full);
});
test('score adds dancing, clubs, people and money', () => {
  const g = enter(enter(enter(rich(), 'fi'), 'fi'), 'odonien');
  expect(score({ ...g, dancePoints: 80, met: ['fi'] })).toBe(80 + 200 + 50 + 200);
});
test('Gerd does not sell a pill that would mostly be wasted', () => {
  for (const energy of [99.5, 94, 71]) {
    const g = tired(energy);
    expect(buyPill(g)).toBe(g);
  }
  expect(buyPill(tired(70)).night.energy).toBe(100);
});
