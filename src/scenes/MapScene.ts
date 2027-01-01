import * as Phaser from 'phaser';
import { CLUB_RANGE } from '../config';
import { CHARACTERS, type Character } from '../data/characters';
import { CLUBS, type Place } from '../data/clubs';
import cologne from '../data/cologne.json';
import { STOPS } from '../data/stops';
import { buildGrid, project, type MapData, type Point } from '../rules/map';
import { step } from '../rules/movement';
import { newNight, tick, type Night } from '../rules/night';
import { facing, walkFrame, type Facing } from '../rules/pose';
import { nearbyStop, ride } from '../rules/tram';
import { figureTexture } from './figure';
import type { HudScene } from './HudScene';
import { mapTexture } from './mapTexture';
import { label } from './text';

const map = cologne as unknown as MapData;
const grid = buildGrid(map);

export class MapScene extends Phaser.Scene {
  night: Night = newNight();
  pos: Point = { x: 0, y: 0 };
  visited = new Set<string>();
  private player!: Phaser.GameObjects.Image;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private walked = 0;
  private who!: Character;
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
    this.night = newNight();
    this.pos = project(start.lat, start.lon);
    this.visited = new Set();

    this.add.image(0, 0, mapTexture(this, map, grid)).setOrigin(0);
    for (const club of CLUBS) {
      const p = project(club.lat, club.lon);
      label(this, p.x, p.y - 44, club.name, 10).setOrigin(0.5).setBackgroundColor('#100c1c');
    }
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
    this.night = tick(this.night, dt, walking);

    const club = this.clubHere();
    if (club) this.visited.add(club.name);
    hud.show(this.night, club, nearbyStop(next), next);
    if (this.night.over) this.finish();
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
    this.night = ride(this.night, from, to);
    this.pos = project(to.lat, to.lon);
    this.walked = 0;
    this.pose(0);
    this.player.setPosition(this.pos.x, this.pos.y);
    this.cameras.main.centerOn(this.pos.x, this.pos.y);
    if (this.night.over) this.finish();
  }

  private finish() {
    this.scene.stop('Hud');
    this.scene.start('End', { over: this.night.over, visited: [...this.visited] });
  }
}
