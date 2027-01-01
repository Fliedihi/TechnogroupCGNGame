// Builds src/data/cologne.json from OpenStreetMap. Run: node scripts/build-map.mjs
// OVERPASS_URL picks another server; OSM_FILE reads a saved Overpass answer instead. Map data © OpenStreetMap contributors (ODbL).
import { readFileSync, writeFileSync } from 'node:fs';
import { runnerImport } from 'vite';

const load = async (path) => (await runnerImport(path)).module;
const { project, buildGrid, reachable } = await load('./src/rules/map.ts');
const { BBOX } = await load('./src/config.ts');
const { CLUBS } = await load('./src/data/clubs.ts');
const { STOPS } = await load('./src/data/stops.ts');

const box = `(${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east})`;
const query = `[out:json][timeout:80];(way[highway~"^(primary|secondary|tertiary)$"]${box};way[waterway=river]${box};);out geom;`;
const url = process.env.OVERPASS_URL ?? 'https://overpass-api.de/api/interpreter';
async function download() {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'User-Agent': 'game-map-build/0.1' },
    body: new URLSearchParams({ data: query }),
  });
  if (!res.ok) throw new Error(`Overpass answered ${res.status}`);
  return res.json();
}
const { elements } = process.env.OSM_FILE ? JSON.parse(readFileSync(process.env.OSM_FILE, 'utf8')) : await download();

const corner = project(BBOX.south, BBOX.east);
const width = Math.ceil(corner.x);
const height = Math.ceil(corner.y);
const inside = (p) => p.x >= 0 && p.y >= 0 && p.x <= width && p.y <= height;

/** Cuts a line into the runs that touch the map, keeping one point beyond the edge. */
function clip(points) {
  const runs = [];
  let run = [];
  points.forEach((p, i) => {
    if (inside(p) || (points[i - 1] && inside(points[i - 1])) || (points[i + 1] && inside(points[i + 1]))) run.push(p);
    else if (run.length) {
      runs.push(run);
      run = [];
    }
  });
  if (run.length) runs.push(run);
  return runs.filter((r) => r.length > 1);
}

/** Douglas-Peucker */
function simplify(pts, tolerance) {
  if (pts.length < 3) return pts;
  const a = pts[0];
  const b = pts[pts.length - 1];
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  let far = 0;
  let index = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const d = length
      ? Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / length
      : Math.hypot(p.x - a.x, p.y - a.y);
    if (d > far) [far, index] = [d, i];
  }
  if (far <= tolerance) return [a, b];
  return [...simplify(pts.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(pts.slice(index), tolerance)];
}

const round = (line) => simplify(line, 3).map((p) => [Math.round(p.x), Math.round(p.y)]);
const map = { width, height, roads: [], river: [] };
for (const way of elements.filter((e) => e.type === 'way')) {
  for (const line of clip(way.geometry.map((g) => project(g.lat, g.lon)))) {
    if (way.tags.waterway) map.river.push(round(line));
    else map.roads.push({ kind: way.tags.highway, pts: round(line) });
  }
}

/** Nearest point on any road that `ok` accepts. */
function nearest(p, ok) {
  let best = null;
  for (const { pts } of map.roads) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const len = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = len ? Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / len)) : 0;
      const q = { x: ax + t * (bx - ax), y: ay + t * (by - ay) };
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if ((!best || d < best.d) && ok(q)) best = { ...q, d };
    }
  }
  return best;
}

// Join every club and stop to the street network around Club Ehrenfeld.
const home = CLUBS.find((c) => c.id === 'ehrenfeld');
const homeRoad = nearest(project(home.lat, home.lon), () => true);
for (const place of [home, ...CLUBS, ...STOPS]) {
  const p = project(place.lat, place.lon);
  const can = reachable(buildGrid(map), homeRoad);
  if (can(p)) continue;
  const q = nearest(p, can);
  map.roads.push({ kind: 'path', pts: [[Math.round(p.x), Math.round(p.y)], [Math.round(q.x), Math.round(q.y)]] });
  console.log(`path to ${place.name}: ${Math.round(q.d)} px`);
}

writeFileSync('src/data/cologne.json', JSON.stringify(map));
console.log(`${map.roads.length} road pieces, ${map.river.length} river pieces, ${width}x${height}`);
