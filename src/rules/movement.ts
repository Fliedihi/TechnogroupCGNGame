import { MAX_STEP_SECONDS, WALK_SPEED } from '../config';
import { isWalkable, type Grid, type Point } from './map';

export function step(g: Grid, pos: Point, dir: Point, dtSeconds: number): Point {
  const length = Math.max(1, Math.hypot(dir.x, dir.y));
  const distance = WALK_SPEED * Math.min(dtSeconds, MAX_STEP_SECONDS);
  const dx = (dir.x / length) * distance;
  const dy = (dir.y / length) * distance;
  // Full move first, then slide along whichever axis is free.
  const moves = [{ x: pos.x + dx, y: pos.y + dy }, { x: pos.x + dx, y: pos.y }, { x: pos.x, y: pos.y + dy }];
  return moves.find((p) => isWalkable(g, p)) ?? pos;
}
