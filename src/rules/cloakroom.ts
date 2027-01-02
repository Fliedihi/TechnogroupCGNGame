import { CLOAKROOM, MAX_STEP_SECONDS } from '../config';
import { OBJECTS } from '../data/objects';

/** Each guest: look at what hangs where, then fetch the one thing they ask for. */
export type Round = { items: string[]; ask: number };
export type Cloakroom = { rounds: Round[]; answers: boolean[]; shown: number };

export function newCloakroom(random: () => number = Math.random): Cloakroom {
  const rounds = Array.from({ length: CLOAKROOM.guests }, () => {
    const left = Object.keys(OBJECTS);
    const items = Array.from({ length: CLOAKROOM.hangers }, () => left.splice(Math.floor(random() * left.length), 1)[0]);
    return { items, ask: Math.floor(random() * CLOAKROOM.hangers) };
  });
  return { rounds, answers: [], shown: 0 };
}

export const round = (c: Cloakroom): Round => c.rounds[Math.min(c.answers.length, c.rounds.length - 1)];
export const remembering = (c: Cloakroom): boolean => c.shown < CLOAKROOM.seconds;
export const isOver = (c: Cloakroom): boolean => c.answers.length >= c.rounds.length;
export const correct = (c: Cloakroom): number => c.answers.filter(Boolean).length;

export const wait = (c: Cloakroom, dtSeconds: number): Cloakroom =>
  remembering(c) ? { ...c, shown: c.shown + Math.min(dtSeconds, MAX_STEP_SECONDS) } : c;

export function answer(c: Cloakroom, hanger: number): Cloakroom {
  if (remembering(c) || isOver(c)) return c;
  return { ...c, answers: [...c.answers, hanger === round(c).ask], shown: 0 };
}
