import { CLOAKROOM, MAX_STEP_SECONDS } from '../config';

/** Remember which hanger has which ticket, then hand the coats back. */
export type Cloakroom = { tickets: number[]; asks: number[]; answers: boolean[]; shown: number };

function pick<T>(from: T[], count: number, random: () => number): T[] {
  const left = [...from];
  return Array.from({ length: count }, () => left.splice(Math.floor(random() * left.length), 1)[0]);
}

export function newCloakroom(random: () => number = Math.random): Cloakroom {
  const tickets = pick(Array.from({ length: 90 }, (_, i) => i + 10), CLOAKROOM.hangers, random);
  return { tickets, asks: pick(tickets, CLOAKROOM.guests, random), answers: [], shown: 0 };
}

export const remembering = (c: Cloakroom): boolean => c.shown < CLOAKROOM.seconds;
export const isOver = (c: Cloakroom): boolean => c.answers.length >= c.asks.length;
export const correct = (c: Cloakroom): number => c.answers.filter(Boolean).length;

export const wait = (c: Cloakroom, dtSeconds: number): Cloakroom =>
  remembering(c) ? { ...c, shown: c.shown + Math.min(dtSeconds, MAX_STEP_SECONDS) } : c;

export function answer(c: Cloakroom, hanger: number): Cloakroom {
  if (remembering(c) || isOver(c)) return c;
  return { ...c, answers: [...c.answers, c.tickets[hanger] === c.asks[c.answers.length]] };
}
