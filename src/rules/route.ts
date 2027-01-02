import { TILE } from '../config';
import { isWalkable, type Grid, type Point } from './map';

const STEPS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const centre = (g: Grid, i: number): Point => ({ x: ((i % g.cols) + 0.5) * TILE, y: (Math.floor(i / g.cols) + 0.5) * TILE });
const index = (g: Grid, p: Point) => Math.floor(p.y / TILE) * g.cols + Math.floor(p.x / TILE);

function neighbours(g: Grid, i: number): number[] {
  const c = i % g.cols;
  const r = Math.floor(i / g.cols);
  const open = (cc: number, rr: number) => cc >= 0 && rr >= 0 && cc < g.cols && rr < g.rows && g.walkable[rr * g.cols + cc] === 1;
  // Diagonals only where both sides are street, so the way never cuts a corner.
  return STEPS.filter(([dc, dr]) => open(c + dc, r + dr) && open(c + dc, r) && open(c, r + dr))
    .map(([dc, dr]) => (r + dr) * g.cols + c + dc);
}

/** Distance from every street tile to the goal. Worked out once per destination. */
export function distanceField(g: Grid, goal: Point): Float64Array {
  const dist = new Float64Array(g.walkable.length).fill(Infinity);
  if (!isWalkable(g, goal)) return dist;
  // Dijkstra with a binary heap of [distance, tile].
  const heap: [number, number][] = [];
  const push = (item: [number, number]) => {
    let i = heap.push(item) - 1;
    for (; i > 0 && heap[(i - 1) >> 1][0] > item[0]; i = (i - 1) >> 1) heap[i] = heap[(i - 1) >> 1];
    heap[i] = item;
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let child = i * 2 + 1;
        if (child >= heap.length) break;
        if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
        if (heap[child][0] >= last[0]) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return top;
  };
  const start = index(g, goal);
  dist[start] = 0;
  push([0, start]);
  while (heap.length) {
    const [d, i] = pop();
    if (d > dist[i]) continue;
    for (const n of neighbours(g, i)) {
      const diagonal = i % g.cols !== n % g.cols && Math.floor(i / g.cols) !== Math.floor(n / g.cols);
      const next = d + (diagonal ? Math.SQRT2 : 1) * TILE;
      if (next < dist[n]) {
        dist[n] = next;
        push([next, n]);
      }
    }
  }
  return dist;
}

/** Walks downhill from `from` to the goal. Empty when there is no way. */
export function pathFrom(g: Grid, dist: Float64Array, from: Point): Point[] {
  if (!isWalkable(g, from)) return [];
  let i = index(g, from);
  if (!Number.isFinite(dist[i])) return [];
  const path = [centre(g, i)];
  while (dist[i] > 0) {
    i = neighbours(g, i).reduce((best, n) => (dist[n] < dist[best] ? n : best), i);
    path.push(centre(g, i));
  }
  return path;
}

export const pathLength = (path: Point[]): number =>
  path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - path[i].x, p.y - path[i].y), 0);
