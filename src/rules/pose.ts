import type { Point } from './map';

export type Facing = 'down' | 'up' | 'left' | 'right';
export type Frame = 0 | 1 | 2; // standing, left foot, right foot

const STEP_SECONDS = 0.15;
const TURN_MARGIN = 1.2; // the other axis must clearly win before the figure turns

export function facing(dir: Point, previous: Facing): Facing {
  const ax = Math.abs(dir.x);
  const ay = Math.abs(dir.y);
  if (!ax && !ay) return previous;
  const wasSideways = previous === 'left' || previous === 'right';
  const sideways = wasSideways ? ay <= ax * TURN_MARGIN : ax > ay * TURN_MARGIN;
  if (sideways && ax) return dir.x > 0 ? 'right' : 'left';
  return dir.y > 0 ? 'down' : 'up';
}

export function walkFrame(walkedSeconds: number): Frame {
  if (walkedSeconds <= 0) return 0;
  return ([1, 0, 2, 0] as const)[Math.floor(walkedSeconds / STEP_SECONDS) % 4];
}
