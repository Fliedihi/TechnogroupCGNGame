import { GOOD_SECONDS, LEAD_IN_BEATS, MAX_STEP_SECONDS, PERFECT_SECONDS } from '../config';
import type { Judgement } from './game';

export type Rhythm = { bpm: number; notes: number[] };
export type Dance = { time: number; judged: Judgement[]; rhythm: Rhythm };

/** A tap this far ahead of the next note belongs to nothing. */
const TOO_EARLY = GOOD_SECONDS + 0.06;

export const newDance = (rhythm: Rhythm): Dance => ({ time: 0, judged: [], rhythm });
export const beatLength = (d: Dance): number => 60 / d.rhythm.bpm;
export const noteTime = (d: Dance, i: number): number => (LEAD_IN_BEATS + d.rhythm.notes[i]) * beatLength(d);
export const isDone = (d: Dance): boolean => d.judged.length >= d.rhythm.notes.length;

export function advance(d: Dance, dtSeconds: number): Dance {
  const time = d.time + Math.min(dtSeconds, MAX_STEP_SECONDS);
  const judged = [...d.judged];
  while (judged.length < d.rhythm.notes.length && time > noteTime(d, judged.length) + GOOD_SECONDS) judged.push('miss');
  return { ...d, time, judged };
}

export function hit(d: Dance): Dance {
  if (isDone(d)) return d;
  const off = d.time - noteTime(d, d.judged.length);
  if (off < -TOO_EARLY) return d; // count-in, a rest, or this note was already played
  const size = Math.abs(off);
  const judgement: Judgement = size <= PERFECT_SECONDS ? 'perfect' : size <= GOOD_SECONDS ? 'good' : 'miss';
  return { ...d, judged: [...d.judged, judgement] };
}
