import { STICK_RADIUS } from '../config';
import type { Point } from './map';

export type Stick = { pointerId: number | null; origin: Point; dir: Point };

export const idleStick: Stick = { pointerId: null, origin: { x: 0, y: 0 }, dir: { x: 0, y: 0 } };

export const press = (s: Stick, id: number, p: Point): Stick =>
  s.pointerId === null ? { pointerId: id, origin: { x: p.x, y: p.y }, dir: { x: 0, y: 0 } } : s;

export function drag(s: Stick, id: number, p: Point): Stick {
  if (s.pointerId !== id) return s;
  const x = (p.x - s.origin.x) / STICK_RADIUS;
  const y = (p.y - s.origin.y) / STICK_RADIUS;
  const length = Math.max(1, Math.hypot(x, y));
  return { ...s, dir: { x: x / length, y: y / length } };
}

export const release = (s: Stick, id?: number): Stick =>
  id === undefined || s.pointerId === id ? idleStick : s;
