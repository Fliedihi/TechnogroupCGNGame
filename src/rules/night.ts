import {
  IDLE_DRAIN, MAX_ENERGY, MAX_STEP_SECONDS, MINUTES_PER_SECOND, NIGHT_MINUTES, START_HOUR, WALK_DRAIN,
} from '../config';

export type Night = { minutes: number; energy: number; over: null | 'morning' | 'exhausted' };

export const newNight = (): Night => ({ minutes: 0, energy: MAX_ENERGY, over: null });

export function spend(n: Night, minutes: number, energy: number): Night {
  if (n.over) return n;
  const next: Night = {
    minutes: Math.min(NIGHT_MINUTES, n.minutes + minutes),
    energy: Math.max(0, Math.min(MAX_ENERGY, n.energy - energy)),
    over: null,
  };
  if (next.energy <= 0) next.over = 'exhausted';
  else if (next.minutes >= NIGHT_MINUTES) next.over = 'morning';
  return next;
}

export function tick(n: Night, dtSeconds: number, walking: boolean): Night {
  const dt = Math.min(dtSeconds, MAX_STEP_SECONDS);
  return spend(n, dt * MINUTES_PER_SECOND, dt * (walking ? WALK_DRAIN : IDLE_DRAIN));
}

export function clockText(n: Night): string {
  const total = START_HOUR * 60 + Math.floor(n.minutes);
  const two = (v: number) => String(v).padStart(2, '0');
  return `${two(Math.floor(total / 60) % 24)}:${two(total % 60)}`;
}
