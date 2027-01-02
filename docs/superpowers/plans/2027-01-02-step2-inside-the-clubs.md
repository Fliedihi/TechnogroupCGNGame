# Inside the Clubs (build step 2 of 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Enter a club, dance to a beat, buy moves from a teacher, drink, meet people, earn money, use made-up pills and get a score.

**Architecture:** All rules are pure functions over one `Game` value. Scenes show it and call actions. `MapScene` owns the `Game`.

**Tech Stack:** as step 1.

**Spec:** `docs/superpowers/specs/2027-01-01-one-night-in-cologne-design.md`

## Global Constraints

- Pills are made up ("Funkelpillen", glowing stars). No club sells or gives them; none lie within 60 px of a club.
- No real substance names, real people, or anything negative about a real club.
- Each move: own price, own energy cost, own score. Harder costs more and earns more.
- Phone first. Buttons act only on a tap that starts and ends on them (`onTap`).
- All numbers in `src/config.ts` or `src/data/`. Text English with a little German.

## Numbers

| Move | Price | Energy per dance | Points per perfect beat |
|---|---|---|---|
| Two-Step | 0 | 6 | 10 |
| Shuffle | 20 | 9 | 18 |
| Robot | 45 | 12 | 28 |
| Kölner Kreisel | 80 | 16 | 40 |

Dance: 8 beats at 130 BPM, takes 15 game minutes. Perfect within 0.08 s, good within 0.16 s (half points). Skill level 1 + hits/40, max 5, +10 % points per level above 1. Start money 10. Drink 4 €, 5 energy, 5 min; the first drink per club meets its character (+50). Cloakroom shift +12 €, 45 min, 6 energy, once per club. Record case: pick up in a club, deliver to another named club, +18 €, 4 energy. Bottle bags: 25 on streets, +2 € each. Street pills: 5, +20 energy. Seller "Glitzer-Gerd": 15 €, +30 energy. Score = dance points + 100 per club visited + 50 per person met + money.

## Review Focus

1. Phone locked or app switched mid-dance: no beats are lost or skipped on return.
2. Rotation during a dance or in a club menu: the night and the dance survive.
3. Double tap or two thumbs on a buy button: charged once.
4. The last energy goes in a dance, drink or shift: points count, then the night ends once.
5. Blocked storage: moves and records are simply not remembered.

---

### Task 1: Game rules
Create `src/data/moves.ts` (`MOVES: {id,name,price,energy,points}[]`, ids `twostep, shuffle, robot, kreisel`), `src/rules/game.ts`, `tests/game.test.ts`.
`Game = {night, money, moves: string[], hits, dancePoints, visited: string[], met: string[], shifts: string[], delivery: string|null}`.
`newGame(moves?)`, `enter(g, club)`, `buyMove(g, id)`, `dance(g, id, judgements)`, `drink(g, club)`, `shift(g, club)`, `takeRecords(g, from, to)`, `deliver(g, club)`, `collectBottles(g)`, `collectPill(g)`, `buyPill(g)`, `skillLevel(g)`, `score(g)`. Actions return the same object when not allowed (too poor, owned, already done, night over).
Tests: each number in the table; every "not allowed" case; harder moves strictly cost and earn more; last energy still scores.

### Task 2: Beat judging
Create `src/rules/dance.ts`, `tests/dance.test.ts`.
`newDance()`, `advance(d, dt)` (dt capped at MAX_STEP_SECONDS), `hit(d)`, `isDone(d)`; `d = {time, judged: ('perfect'|'good'|'miss')[]}`. Lead-in of 4 beats. One judgement per beat; an unplayed beat becomes a miss; taps in the lead-in are ignored.

### Task 3: Street items and storage
Create `src/rules/items.ts` (`spawnItems(map, grid, random)` → 25 bottle and 5 pill points on reachable road, pills >60 px from clubs; `SELLER` position), extend `src/rules/storage.ts` with `loadMoves/saveMoves`, create `src/rules/records.ts` (`addRecord(record, store)`, `loadRecords(store)`, best 5, `{nickname, character, score, date, version}`). Tests for counts, distances, seller >60 px from clubs, blocked and corrupt storage.

### Task 4: Club screen
Create `src/scenes/ClubScene.ts`, `src/scenes/button.ts`, `src/data/people.ts` (eight invented characters, one line each). Map shows a `Rein` button near a club; the map and clock pause inside. Rooms: Tanzen, Bar, Tanzlehrer, Jobs, Raus. Redraws on resize without losing the `Game`.

### Task 5: Dance screen
Create `src/scenes/DanceScene.ts`: pick an owned move (shows energy and points), a ring closes on each beat, tap anywhere, figure hops per move, result shown. Resize keeps the dance.

### Task 6: Streets, HUD, results
`MapScene`: draw and collect bottles and pills, seller with buy button, money under the energy bar, record target marked on the minimap. `EndScene`: score breakdown, best five on this phone, change name.

### Task 7: Phone test, review, publish
Extend `scripts/smoke.cjs`: enter a club, dance, buy a move, drink, finish the night, see the score. One fresh reviewer on the whole step, one fix pass, push to `main`, smoke test the live URL.
