import {
  BOTTLE_PAY, CLOAKROOM, DANCE_MINUTES, DELIVERY, DRINK, HITS_PER_LEVEL, LEVEL_BONUS, MAX_ENERGY, MAX_LEVEL,
  SCORE_PER_CLUB, SCORE_PER_PERSON, SHIFT, SOLD_PILL, START_MONEY, STREET_PILL,
} from '../config';
import { MOVES } from '../data/moves';
import { newNight, spend, type Night } from './night';

export type Judgement = 'perfect' | 'good' | 'miss';

/** Everything about one night. Actions return the same object when they are not allowed. */
export type Game = {
  night: Night;
  money: number;
  moves: string[];
  hits: number;
  dancePoints: number;
  visited: string[];
  met: string[];
  shifts: string[];
  delivery: string | null;
};

export function newGame(remembered: string[] = []): Game {
  const moves = MOVES.filter((m) => m.price === 0 || remembered.includes(m.id)).map((m) => m.id);
  return {
    night: newNight(), money: START_MONEY, moves, hits: 0, dancePoints: 0,
    visited: [], met: [], shifts: [], delivery: null,
  };
}

export const skillLevel = (g: Game): number => Math.min(MAX_LEVEL, 1 + Math.floor(g.hits / HITS_PER_LEVEL));

export const score = (g: Game): number =>
  g.dancePoints + g.visited.length * SCORE_PER_CLUB + g.met.length * SCORE_PER_PERSON + g.money;

export function enter(g: Game, club: string): Game {
  return g.night.over || g.visited.includes(club) ? g : { ...g, visited: [...g.visited, club] };
}

export function buyMove(g: Game, id: string): Game {
  const move = MOVES.find((m) => m.id === id);
  if (g.night.over || !move || g.moves.includes(id) || g.money < move.price) return g;
  return { ...g, money: g.money - move.price, moves: [...g.moves, id] };
}

export function dance(g: Game, id: string, judged: Judgement[]): Game {
  const move = MOVES.find((m) => m.id === id);
  if (g.night.over || !move || !g.moves.includes(id)) return g;
  const worth = { perfect: 1, good: 0.5, miss: 0 };
  const beats = judged.reduce((sum, j) => sum + worth[j], 0);
  const bonus = 1 + LEVEL_BONUS * (skillLevel(g) - 1);
  return {
    ...g,
    night: spend(g.night, DANCE_MINUTES, move.energy),
    dancePoints: g.dancePoints + Math.round(beats * move.points * bonus),
    hits: g.hits + judged.filter((j) => j !== 'miss').length,
  };
}

export function drink(g: Game, club: string): Game {
  if (g.night.over || g.money < DRINK.price) return g;
  return {
    ...g,
    money: g.money - DRINK.price,
    night: spend(g.night, DRINK.minutes, DRINK.energy),
    met: g.met.includes(club) ? g.met : [...g.met, club],
  };
}

export function shift(g: Game, club: string, coats: number): Game {
  if (g.night.over || g.shifts.includes(club)) return g;
  const pay = Math.min(coats, CLOAKROOM.guests) * SHIFT.payPerCoat;
  return { ...g, money: g.money + pay, night: spend(g.night, SHIFT.minutes, SHIFT.energy), shifts: [...g.shifts, club] };
}

export function takeRecords(g: Game, from: string, to: string): Game {
  return g.night.over || g.delivery || from === to ? g : { ...g, delivery: to };
}

export function deliver(g: Game, club: string): Game {
  if (g.night.over || g.delivery !== club) return g;
  return { ...g, money: g.money + DELIVERY.pay, night: spend(g.night, 0, DELIVERY.energy), delivery: null };
}

export const collectBottles = (g: Game): Game => (g.night.over ? g : { ...g, money: g.money + BOTTLE_PAY });

export const collectPill = (g: Game): Game =>
  g.night.over ? g : { ...g, night: spend(g.night, 0, -STREET_PILL.energy) };

export function buyPill(g: Game): Game {
  if (g.night.over || g.money < SOLD_PILL.price || g.night.energy > MAX_ENERGY - SOLD_PILL.energy) return g;
  return { ...g, money: g.money - SOLD_PILL.price, night: spend(g.night, 0, -SOLD_PILL.energy) };
}
