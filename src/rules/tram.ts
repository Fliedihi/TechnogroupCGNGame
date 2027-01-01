import { METRES_PER_PX, STOP_RANGE, TRAM_ENERGY, TRAM_METRES_PER_MINUTE, TRAM_WAIT_MINUTES } from '../config';
import type { Place } from '../data/clubs';
import { STOPS } from '../data/stops';
import { project, type Point } from './map';
import { spend, type Night } from './night';

export function nearbyStop(pos: Point): Place | null {
  return (
    STOPS.find((s) => {
      const p = project(s.lat, s.lon);
      return Math.hypot(p.x - pos.x, p.y - pos.y) <= STOP_RANGE;
    }) ?? null
  );
}

export function rideMinutes(a: Place, b: Place): number {
  const from = project(a.lat, a.lon);
  const to = project(b.lat, b.lon);
  const metres = Math.hypot(to.x - from.x, to.y - from.y) * METRES_PER_PX;
  return TRAM_WAIT_MINUTES + Math.ceil(metres / TRAM_METRES_PER_MINUTE);
}

export const ride = (n: Night, a: Place, b: Place): Night => spend(n, rideMinutes(a, b), TRAM_ENERGY);
