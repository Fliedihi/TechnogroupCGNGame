import { BEATS_PER_DANCE, BPM, GOOD_SECONDS, LEAD_IN_BEATS, MAX_STEP_SECONDS, PERFECT_SECONDS } from '../config';
import type { Judgement } from './game';

export type Dance = { time: number; judged: Judgement[] };

export const BEAT = 60 / BPM;
export const beatTime = (i: number): number => (LEAD_IN_BEATS + i) * BEAT;
export const newDance = (): Dance => ({ time: 0, judged: [] });
export const isDone = (d: Dance): boolean => d.judged.length >= BEATS_PER_DANCE;

export function advance(d: Dance, dtSeconds: number): Dance {
  const time = d.time + Math.min(dtSeconds, MAX_STEP_SECONDS);
  const judged = [...d.judged];
  while (judged.length < BEATS_PER_DANCE && time > beatTime(judged.length) + GOOD_SECONDS) judged.push('miss');
  return { time, judged };
}

export function hit(d: Dance): Dance {
  if (isDone(d)) return d;
  const off = d.time - beatTime(d.judged.length);
  if (off < -BEAT / 2) return d; // count-in, or this beat was already played
  const size = Math.abs(off);
  const judgement: Judgement = size <= PERFECT_SECONDS ? 'perfect' : size <= GOOD_SECONDS ? 'good' : 'miss';
  return { ...d, judged: [...d.judged, judgement] };
}
