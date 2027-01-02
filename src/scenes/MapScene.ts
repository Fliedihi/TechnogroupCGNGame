import * as Phaser from 'phaser';
import { CLUB_RANGE, PICKUP_RANGE, SELLER_RANGE, GAME_VERSION, TILE } from '../config';
import { CHARACTERS, type Character } from '../data/characters';
import { GERD } from '../data/people';
import { onTap } from '../rules/tap';
import { CLUBS, type Place } from '../data/clubs';
import cologne from '../data/cologne.json';
import { STOPS } from '../data/stops';
import { buildGrid, project, type MapData, type Point } from '../rules/map';
import { step } from '../rules/movement';
import { buyPill, collectBottles, collectPill, enter, newGame, score, skillLevel, type Game } from '../rules/game';
import { sellerSpot, spawnItems, type Item } from '../rules/items';
import { tick } from '../rules/night';
import { addRecord, type ScoreRecord } from '../rules/records';
import { loadMoves, loadName } from '../rules/storage';
import { itemTexture } from './itemTexture';
import { facing, walkFrame, type Facing } from '../rules/pose';
import { distanceField, pathFrom } from '../rules/route';
import { nearbyStop, ride } from '../rules/tram';
import { figureTexture } from './figure';
import type { HudScene } from './HudScene';
import { mapTexture } from './mapTexture';
import { label } from './text';

const map = cologne as unknown as MapData;
const grid = buildGrid(map);

export class MapScene extends Phaser.Scene {
  run: Game = newGame();
  who!: Character;
  private items: (Item & { image: Phaser.GameObjects.Image })[] = [];
  pos: Point = { x: 0, y: 0 };
  private player!: Phaser.GameObjects.Image;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private walked = 0;
  private ended = false;
  /** The club the player asked the way to, and the way there from where they stand. */
  destination: Place | null = null;
  route: Point[] = [];
  private field?: Float64Array;
  private routeFrom = '';
  private pin!: Phaser.GameObjects.Triangle;
  /** The club the player is in, if any. */
  inside = '';
  private line!: Phaser.GameObjects.Graphics;
  private view: Facing = 'down';

  constructor() {
    super('Map');
  }

  create({ characterId }: { characterId: string }) {
    const who = CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0];
    const start = STOPS.find((s) => s.id === 'venloer')!;
    this.who = who;
    this.view = 'down';
    this.walked = 0;
    this.ended = false;
    this.destination = null;
    this.route = [];
    this.field = undefined; // or last night's way is drawn again
    this.routeFrom = '';
    this.run = newGame(loadMoves());
    this.pos = project(start.lat, start.lon);

    this.add.image(0, 0, mapTexture(this, map, grid)).setOrigin(0);
    for (const club of CLUBS) {
      const p = project(club.lat, club.lon);
      label(this, p.x, p.y - 44, club.name, 12).setOrigin(0.5).setBackgroundColor('#100c1c');
    }
    this.items = spawnItems(map, grid).map((item) => ({
      ...item,
      image: this.add.image(item.x, item.y, itemTexture(this, item.kind)).setDepth(5),
    }));
    const gerd = sellerSpot();
    const seller = this.add.image(gerd.x - 14, gerd.y, figureTexture(this, GERD.look)).setOrigin(0.5, 0.9).setDepth(5);
    this.add.image(gerd.x - 14, gerd.y - 30, itemTexture(this, 'pill')).setDepth(5);
    onTap(seller.setInteractive(), () => {
      if (this.atSeller()) this.hud.openGerd();
    });
    label(this, gerd.x - 14, gerd.y + 18, 'Glitzer-Gerd', 11).setOrigin(0.5).setBackgroundColor('#100c1c').setDepth(5);
    this.line = this.add.graphics().setDepth(4);
    this.pin = this.add.triangle(0, 0, 0, 0, 20, 0, 10, 16, 0xffd23f).setStrokeStyle(2, 0x100c1c).setDepth(11).setVisible(false);
    this.player = this.add.image(this.pos.x, this.pos.y, figureTexture(this, who)).setOrigin(0.5, 0.9).setDepth(10);
    this.cameras.main.setBounds(0, 0, map.width, map.height).setZoom(2).startFollow(this.player, true);
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
    this.scene.launch('Hud');
  }

  private get hud() {
    return this.scene.get('Hud') as HudScene;
  }

  update(_time: number, deltaMs: number) {
    const hud = this.hud;
    if (!hud.ready || hud.menuOpen) return;
    const dt = deltaMs / 1000;
    const k = this.keys;
    const keys = {
      x: Number(k.D.isDown || k.RIGHT.isDown) - Number(k.A.isDown || k.LEFT.isDown),
      y: Number(k.S.isDown || k.DOWN.isDown) - Number(k.W.isDown || k.UP.isDown),
    };
    const dir = keys.x || keys.y ? keys : hud.stick.dir;
    const next = step(grid, this.pos, dir, dt);
    const walking = next.x !== this.pos.x || next.y !== this.pos.y;
    this.pos = next;
    this.walked = walking ? this.walked + dt : 0;
    this.player.setPosition(next.x, next.y);
    // Turns even when a wall is in the way.
    this.view = facing(dir, this.view);
    this.pose(walkFrame(this.walked));
    this.run = { ...this.run, night: tick(this.run.night, dt, walking) };
    this.pickUp();

    const club = this.clubHere();
    if (club && club.id === this.destination?.id) this.navigate(null);
    this.trace();
    hud.show(this.run, club, nearbyStop(next), this.atSeller(), next);
    if (this.run.night.over) this.finish();
  }

  navigate(club: Place | null) {
    this.destination = club;
    this.field = club ? distanceField(grid, project(club.lat, club.lon)) : undefined;
    this.routeFrom = '';
    this.line.clear();
    this.route = [];
    this.tweens.killTweensOf(this.pin);
    this.pin.setVisible(club !== null);
    if (club) {
      const p = project(club.lat, club.lon);
      this.pin.setPosition(p.x, p.y - 64);
      this.tweens.add({ targets: this.pin, y: p.y - 56, duration: 450, yoyo: true, repeat: -1 });
    }
    this.trace();
  }

  /** Draws the way as dots from the player to the club. */
  private trace() {
    if (!this.field) return;
    // Only work it out again after stepping onto another tile.
    const tile = `${Math.floor(this.pos.x / TILE)},${Math.floor(this.pos.y / TILE)}`;
    if (tile === this.routeFrom) return;
    this.routeFrom = tile;
    this.route = pathFrom(grid, this.field, this.pos);
    this.line.clear().fillStyle(0xffd23f);
    this.route.forEach((p, i) => i % 2 === 0 && this.line.fillCircle(p.x, p.y, 2));
  }

  private atSeller() {
    const s = sellerSpot();
    return Math.hypot(s.x - this.pos.x, s.y - this.pos.y) <= SELLER_RANGE;
  }

  private pickUp() {
    this.items = this.items.filter((item) => {
      if (this.run.night.over || Math.hypot(item.x - this.pos.x, item.y - this.pos.y) > PICKUP_RANGE) return true;
      this.run = item.kind === 'pill' ? collectPill(this.run) : collectBottles(this.run);
      item.image.destroy();
      return false;
    });
  }

  buyFromGerd() {
    if (this.atSeller()) this.run = buyPill(this.run);
  }

  enterClub(club: Place) {
    if (this.run.night.over) return;
    this.run = enter(this.run, club.id);
    this.inside = club.id;
    this.scene.stop('Hud');
    this.scene.pause();
    this.scene.launch('Club', { club });
  }

  openDance() {
    this.scene.sleep('Club');
    this.scene.launch('Dance');
  }

  leaveClub() {
    this.scene.stop('Dance');
    this.scene.stop('Club');
    this.input.keyboard?.resetKeys();
    this.scene.resume();
    if (this.run.night.over) this.finish();
    else this.scene.launch('Hud');
  }

  private pose(frame: 0 | 1 | 2) {
    this.player.setTexture(figureTexture(this, this.who, this.view, frame)).setFlipX(this.view === 'left');
  }

  private clubHere(): Place | null {
    return (
      CLUBS.find((c) => {
        const p = project(c.lat, c.lon);
        return Math.hypot(p.x - this.pos.x, p.y - this.pos.y) <= CLUB_RANGE;
      }) ?? null
    );
  }

  takeTram(from: Place, to: Place) {
    this.run = { ...this.run, night: ride(this.run.night, from, to) };
    this.pos = project(to.lat, to.lon);
    this.walked = 0;
    this.pose(0);
    this.player.setPosition(this.pos.x, this.pos.y);
    this.cameras.main.centerOn(this.pos.x, this.pos.y);
    if (this.run.night.over) this.finish();
  }

  private finish() {
    // Scene changes land a frame later, so a second thumb can still get here.
    if (this.ended) return;
    this.ended = true;
    this.scene.stop('Hud');
    const record: ScoreRecord = {
      nickname: loadName() ?? this.who.name,
      character: this.who.id,
      score: score(this.run),
      date: new Date().toISOString().slice(0, 10),
      version: GAME_VERSION,
    };
    addRecord(record);
    this.scene.start('End', { run: this.run, level: skillLevel(this.run), record });
  }
}
