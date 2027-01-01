# Walkable Cologne (build step 1 of 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A phone player opens a link, picks Nadine, Nathalie or Ric, walks a drawn Cologne, takes the tram between eight clubs, while the clock runs and energy drains.

**Architecture:** Game rules are pure TypeScript in `src/rules/` with no Phaser import. Map data is built once from OpenStreetMap into a committed JSON file. Phaser scenes in `src/scenes/` only draw and forward input.

**Tech Stack:** Phaser ^4.3, TypeScript ^7, Vite ^8, Vitest ^5, Node 22, GitHub Pages. Phaser 4 differs from Phaser 3: check APIs against the installed package, not memory.

**Spec:** `docs/superpowers/specs/2027-01-01-one-night-in-cologne-design.md`

Steps 2 (clubs, dancing, money, pills, results) and 3 (music, unlocks) get their own plans.

## Global Constraints

- Phone first: portrait, touch controls, small download. Keyboard also works.
- Clock 22:00 to 08:00, one game minute per real second. Night ends at 08:00 or at zero energy. Energy 0 to 100, starts at 100.
- Club names exactly: Odonien, Fi, Zimmermanns, Red Cat, Schrotty, Bootshaus, Club Ehrenfeld, Ehrenfeld Garagen. No logos, photos or real staff.
- No personal data, no surnames. All art is drawn in code for this game.
- `© OpenStreetMap contributors` visible on the map screen. No map service is called while playing.
- Tram has no fare. Game text is English with a little German.
- All tunable numbers live in `src/config.ts`.

## Review Focus

1. Phone locked or tab in background: the clock must not jump on return (Task 1).
2. Finger leaves the screen or a second finger touches: the character must not keep walking (Task 4).
3. Landscape or very small screen: controls stay on screen (Task 7).
4. Storage blocked (chat-app browser, private mode): the game still starts (Task 6).
5. Tram ride that crosses 08:00 or uses the last energy: the night ends cleanly (Task 5).

## Files

| Path | Holds |
|---|---|
| `src/config.ts` | All numbers |
| `src/rules/{night,map,movement,joystick,tram,layout,storage}.ts` | Pure logic |
| `src/data/{clubs,stops,characters}.ts`, `src/data/cologne.json` | Content |
| `src/scenes/{PickScene,MapScene,EndScene}.ts`, `src/main.ts` | Drawing and input |
| `scripts/build-map.mjs`, `scripts/smoke.cjs` | Tools |
| `tests/*.test.ts` | Vitest |

Every task ends with `npm test` and `npx tsc --noEmit` passing, then a commit of that task's files.

---

### Task 1: Project setup and the night

**Files:** Create `package.json` (scripts `dev`, `build`, `test` = `vitest run`), `tsconfig.json` (strict, `resolveJsonModule`), `vite.config.ts` (`base: '/TechnogroupCGNGame/'`), `.gitignore`, `index.html` (viewport with `user-scalable=no`, `touch-action: none`), `src/config.ts`, `src/rules/night.ts`, `tests/night.test.ts`

**Produces:**
```ts
type Night = { minutes: number; energy: number; over: null | 'morning' | 'exhausted' };
newNight(): Night                                   // minutes 0, energy 100
tick(n: Night, dtSeconds: number, walking: boolean): Night
spend(n: Night, minutes: number, energy: number): Night
clockText(n: Night): string                         // "22:00"
// config: NIGHT_MINUTES = 600, MAX_STEP_SECONDS = 0.25, IDLE_DRAIN = 0.02, WALK_DRAIN = 0.1 (energy per second)
```

- [ ] Write failing tests:
```ts
test('clock runs one game minute per second', () => {
  let n = newNight(); for (let i = 0; i < 360; i++) n = tick(n, 0.25, false);
  expect(clockText(n)).toBe('23:30');
});
test('a long pause counts as one short step', () => expect(tick(newNight(), 120, true).minutes).toBe(0.25));
test('ends in the morning', () => expect(spend(newNight(), 600, 0)).toMatchObject({ over: 'morning', minutes: 600 }));
test('ends exhausted, never below zero', () => expect(spend(newNight(), 1, 150)).toMatchObject({ over: 'exhausted', energy: 0 }));
test('a finished night stays finished', () => { const e = spend(newNight(), 600, 0); expect(tick(e, 0.25, true)).toEqual(e); });
test('walking costs more than standing', () => expect(tick(newNight(), 0.25, true).energy).toBeLessThan(tick(newNight(), 0.25, false).energy));
```
- [ ] Run `npm test`, expect FAIL. Implement; `spend` never exceeds 600 minutes. Run, expect PASS. Commit.

### Task 2: Map geometry and walkability

**Files:** Create `src/rules/map.ts`, `tests/map.test.ts`

**Produces:**
```ts
type Point = { x: number; y: number };
const BBOX = { south: 50.918, west: 6.880, north: 50.962, east: 6.995 };
const METRES_PER_PX = 2.5, TILE = 8, ROAD_RADIUS_TILES = 1;
project(lat: number, lon: number): Point            // equirectangular, y grows southward, origin at north-west
type MapData = { width: number; height: number; roads: { kind: 'primary'|'secondary'|'tertiary'|'path'; pts: [number, number][] }[]; river: [number, number][][]; };
type Grid = { cols: number; rows: number; walkable: Uint8Array };
buildGrid(map: MapData): Grid                       // marks tiles within ROAD_RADIUS_TILES of any road segment
isWalkable(g: Grid, p: Point): boolean              // false outside the map
reachable(g: Grid, from: Point): (p: Point) => boolean   // 4-neighbour flood fill
```
River is drawn under roads, so bridges are simply roads.

- [ ] Write failing tests: `project(50.962, 6.880)` equals `{x:0,y:0}`; `project(50.918, 6.995)` is within 5 px of `{x:3230,y:1956}` (use 111320 m per degree latitude and `111320*cos(50.94°)` per degree longitude; if the formula gives other values, fix the expected numbers once and keep them); on a one-road map a point on the road is walkable, 100 px away and negative coordinates are not; `reachable` is false between two roads that do not touch and true once a third joins them.
- [ ] Run, expect FAIL. Implement. Run, expect PASS. Commit.

### Task 3: Real Cologne data, clubs and tram stops

**Files:** Create `scripts/build-map.mjs`, `src/data/cologne.json`, `src/data/clubs.ts`, `src/data/stops.ts`, `tests/data.test.ts`

**Consumes:** `project`, `MapData`, `buildGrid`, `reachable`.
**Produces:** `CLUBS: {id, name, lat, lon}[]`, `STOPS: {id, name, lat, lon}[]`

Clubs (lat, lon): Fi 50.94777, 6.89218 · Schrotty 50.95435, 6.88914 · Zimmermanns 50.94231, 6.93507 · Club Ehrenfeld 50.95184, 6.91706 · Ehrenfeld Garagen 50.94971, 6.90723 · Red Cat 50.92620, 6.93815 · Odonien 50.95475, 6.93835 · Bootshaus 50.95061, 6.98257.

Stops (coordinates from the download, by OSM name): Maarweg, Leyendeckerstraße, Venloer Straße/Gürtel, Liebigstraße, Friesenplatz, Barbarossaplatz, Bf Deutz/Messe.

Overpass query over `BBOX`: ways `highway~"^(primary|secondary|tertiary)$"`, ways `waterway=river`, nodes `railway=tram_stop`, `out geom`. Endpoint from `OVERPASS_URL`, default `https://overpass-api.de/api/interpreter`; from the cloud container use `https://maps.mail.ru/osm/tools/overpass/api/interpreter`. Send only a generic User-Agent.

The script simplifies lines (Douglas-Peucker, 3 px), rounds to integers, and connects every club and stop that is off the road grid with a straight `path` road to the nearest road point.

- [ ] Write failing tests: 8 clubs with exactly the names in Global Constraints; 7 stops; every club and stop lies inside the map, is walkable, and is `reachable` from Club Ehrenfeld; `river` is not empty; `cologne.json` is under 400 kB.
- [ ] Run, expect FAIL. Write the script, run `node scripts/build-map.mjs`, commit its output. Run tests, expect PASS. If Bootshaus is unreachable, add `trunk` and bridge `footway` ways to the query. Commit.

### Task 4: Walking and the joystick

**Files:** Create `src/rules/movement.ts`, `src/rules/joystick.ts`, `tests/movement.test.ts`

**Produces:**
```ts
step(g: Grid, pos: Point, dir: Point, dtSeconds: number): Point   // WALK_SPEED = 90 px/s; dir length capped at 1; slides along one axis when the diagonal is blocked; dt capped at MAX_STEP_SECONDS
type Stick = { pointerId: number | null; origin: Point; dir: Point };
const idleStick: Stick;
press(s: Stick, id: number, p: Point): Stick
drag(s: Stick, id: number, p: Point): Stick      // dir = (p - origin) / 40 px, capped at length 1
release(s: Stick, id?: number): Stick            // no id = release whatever is held
```

- [ ] Write failing tests: open ground moves 22.5 px in 0.25 s; diagonal is not faster; into a wall stays; diagonal along a wall slides; a second pointer's `press`, `drag` and `release` change nothing; `release(s)` and `release(s, heldId)` give `dir {0,0}`.
- [ ] Run, expect FAIL. Implement. Run, expect PASS. Commit.

### Task 5: Tram

**Files:** Create `src/rules/tram.ts`, `tests/tram.test.ts`

**Consumes:** `Night`, `spend`, `project`, `STOPS`.
**Produces:**
```ts
nearbyStop(pos: Point): Stop | null                // within 20 px
rideMinutes(a: Stop, b: Stop): number              // 4 waiting + ceil(straight-line metres / 300)
ride(n: Night, a: Stop, b: Stop): Night            // spend(n, rideMinutes, TRAM_ENERGY = 3)
```

- [ ] Write failing tests: `nearbyStop` finds a stop 10 px away and not 40 px; Maarweg to Bf Deutz/Messe takes between 20 and 30 minutes; a ride starting at minute 595 ends with `over: 'morning'`; a ride with energy 2 ends `exhausted`.
- [ ] Run, expect FAIL. Implement. Run, expect PASS. Commit.

### Task 6: Characters and picker

**Files:** Create `src/data/characters.ts`, `src/rules/storage.ts`, `src/scenes/PickScene.ts`, `src/main.ts`, `tests/characters.test.ts`

**Produces:**
```ts
type Character = { id: 'nadine'|'nathalie'|'ric'; name: string; heightCm: number; skin: number; hair: number; hairStyle: 'long'|'short'|'dreads'; shirt: number };
CHARACTERS: Character[]      // Nadine 180 blond long, Nathalie 175 blond short, Ric 175 dreads
loadLast(store?: Pick<Storage,'getItem'>): string | null
saveLast(id: string, store?: Pick<Storage,'setItem'>): void   // both swallow every error, including accessing window.localStorage
```
PickScene: three tappable figures drawn with Phaser shapes (all athletic; no caricature), name under each, last pick highlighted, then starts `MapScene` with `{ characterId }`.

- [ ] Write failing tests: three characters with those ids, names, heights and hair styles; `loadLast` returns null and `saveLast` does not throw when the store throws.
- [ ] Run, expect FAIL. Implement data, storage, scene. Run tests, expect PASS; `npm run build` succeeds. Commit.

### Task 7: The map screen

**Files:** Create `src/rules/layout.ts`, `src/scenes/MapScene.ts`, `src/scenes/EndScene.ts`, `tests/layout.test.ts`

**Consumes:** everything above.
**Produces:** `hudLayout(w: number, h: number): { clock: Point; energy: Point; stickZone: Rect; tramButton: Point; credit: Point }` with `Rect = {x,y,width,height}`.

MapScene: river, roads, club buildings with name labels, stop signs; camera follows the player at zoom 2; floating joystick in the lower-left zone plus arrow keys and WASD; `release` on pointerup, pointerupoutside, game blur and hidden; HUD with clock, energy bar and credit. Within 24 px of a club a banner reads `Du bist bei <name>` (interiors are step 2). Near a stop a `Tram` button lists the other six stops with ride minutes, and can be closed; walking and the clock pause while it is open. When `over` is set, EndScene shows `Feierabend! 08:00` or `Keine Energie mehr`, clubs visited, and `Noch eine Nacht` back to PickScene. Start position: the Venloer Straße/Gürtel stop.

- [ ] Write failing test: for sizes 320×568, 390×844 and 844×390 every `hudLayout` point and the whole `stickZone` lie inside the screen, and `tramButton` is outside `stickZone`.
- [ ] Run, expect FAIL. Implement layout and scenes (Phaser scale mode RESIZE). Run tests and `npm run build`, expect PASS. Commit.

### Task 8: Play it on a phone, then publish

**Files:** Create `scripts/smoke.cjs`, `.github/workflows/pages.yml`, `README.md`

- [ ] `smoke.cjs` (uses the preinstalled `playwright`, device `iPhone 13`, against `npm run preview`): fails on any console error; picks Ric; holds a touch drag for 2 s and asserts the player moved; screenshots picker, map, tram list and landscape. Expose `window.__game` only when the URL has `?test`.
- [ ] Run it, expect exit 0. Look at the four screenshots and fix what is unreadable or off screen.
- [ ] Workflow: on push to `main` and manual run; `npm ci`, `npm test`, `npm run build`, deploy `dist` with the official Pages actions. README: how to run, `© OpenStreetMap contributors`, map data under ODbL, everything in the game is fiction.
- [ ] Commit and push. Publishing needs Mats's yes to create `main`, and Pages source set to "GitHub Actions" in the repository settings. Then open the published URL and repeat the smoke test against it.
