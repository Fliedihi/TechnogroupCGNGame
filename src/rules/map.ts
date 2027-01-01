import { BBOX, METRES_PER_PX, ROAD_RADIUS_TILES, TILE } from '../config';

export type Point = { x: number; y: number };
export type RoadKind = 'primary' | 'secondary' | 'tertiary' | 'path';
export type MapData = {
  width: number;
  height: number;
  roads: { kind: RoadKind; pts: [number, number][] }[];
  river: [number, number][][];
};
export type Grid = { cols: number; rows: number; walkable: Uint8Array };

const M_PER_LAT = 111320;
const M_PER_LON = 111320 * Math.cos((50.94 * Math.PI) / 180);

export function project(lat: number, lon: number): Point {
  return {
    x: ((lon - BBOX.west) * M_PER_LON) / METRES_PER_PX,
    y: ((BBOX.north - lat) * M_PER_LAT) / METRES_PER_PX,
  };
}

export function buildGrid(map: MapData): Grid {
  const cols = Math.ceil(map.width / TILE);
  const rows = Math.ceil(map.height / TILE);
  const walkable = new Uint8Array(cols * rows);
  const mark = (x: number, y: number) => {
    const c = Math.floor(x / TILE);
    const r = Math.floor(y / TILE);
    for (let dr = -ROAD_RADIUS_TILES; dr <= ROAD_RADIUS_TILES; dr++) {
      for (let dc = -ROAD_RADIUS_TILES; dc <= ROAD_RADIUS_TILES; dc++) {
        const cc = c + dc;
        const rr = r + dr;
        if (cc >= 0 && rr >= 0 && cc < cols && rr < rows) walkable[rr * cols + cc] = 1;
      }
    }
  };
  for (const { pts } of map.roads) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (TILE / 2)));
      for (let s = 0; s <= steps; s++) mark(ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps);
    }
  }
  return { cols, rows, walkable };
}

const tileIndex = (g: Grid, p: Point): number => {
  const c = Math.floor(p.x / TILE);
  const r = Math.floor(p.y / TILE);
  return c < 0 || r < 0 || c >= g.cols || r >= g.rows ? -1 : r * g.cols + c;
};

export function isWalkable(g: Grid, p: Point): boolean {
  const i = tileIndex(g, p);
  return i >= 0 && g.walkable[i] === 1;
}

export function reachable(g: Grid, from: Point): (p: Point) => boolean {
  const seen = new Uint8Array(g.walkable.length);
  const start = tileIndex(g, from);
  const queue: number[] = [];
  const visit = (i: number) => {
    if (g.walkable[i] && !seen[i]) {
      seen[i] = 1;
      queue.push(i);
    }
  };
  if (start >= 0) visit(start);
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    const c = i % g.cols;
    if (c > 0) visit(i - 1);
    if (c < g.cols - 1) visit(i + 1);
    if (i >= g.cols) visit(i - g.cols);
    if (i < g.walkable.length - g.cols) visit(i + g.cols);
  }
  return (p) => {
    const i = tileIndex(g, p);
    return i >= 0 && seen[i] === 1;
  };
}
