import { BOTTLE_COUNT, PILL_CLUB_DISTANCE, STREET_PILL } from '../config';
import { CLUBS } from '../data/clubs';
import { STOPS } from '../data/stops';
import { project, reachable, type Grid, type MapData, type Point } from './map';

export type Item = Point & { kind: 'bottles' | 'pill' };

/** Glitzer-Gerd waits by the Friesenplatz stop, well away from any club. */
export function sellerSpot(): Point {
  const stop = STOPS.find((s) => s.id === 'friesen')!;
  return project(stop.lat, stop.lon);
}

export function spawnItems(map: MapData, grid: Grid, random: () => number = Math.random): Item[] {
  const clubs = CLUBS.map((c) => project(c.lat, c.lon));
  const can = reachable(grid, clubs[0]);
  const onStreet = (): Point => {
    const { pts } = map.roads[Math.floor(random() * map.roads.length)];
    const i = Math.floor(random() * (pts.length - 1));
    const t = random();
    return { x: pts[i][0] + t * (pts[i + 1][0] - pts[i][0]), y: pts[i][1] + t * (pts[i + 1][1] - pts[i][1]) };
  };
  const place = (kind: Item['kind'], count: number): Item[] => {
    const found: Item[] = [];
    while (found.length < count) {
      const p = onStreet();
      const nearClub = clubs.some((c) => Math.hypot(c.x - p.x, c.y - p.y) <= PILL_CLUB_DISTANCE);
      if (can(p) && !(kind === 'pill' && nearClub)) found.push({ ...p, kind });
    }
    return found;
  };
  return [...place('bottles', BOTTLE_COUNT), ...place('pill', STREET_PILL.count)];
}
