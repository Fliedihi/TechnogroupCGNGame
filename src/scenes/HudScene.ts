import * as Phaser from 'phaser';
import { MAX_ENERGY, SOLD_PILL, STICK_RADIUS, WALK_SPEED } from '../config';
import { GERD } from '../data/people';
import { CLUBS } from '../data/clubs';
import { buyPill, score, type Game } from '../rules/game';
import { buildGrid, project } from '../rules/map';
import { distanceField, pathFrom, pathLength } from '../rules/route';
import type { Place } from '../data/clubs';
import { STOPS } from '../data/stops';
import { drag, idleStick, press, release, type Stick } from '../rules/joystick';
import { ENERGY_BAR_WIDTH, hudLayout, minimapPoint, minimapView, TRAM_BUTTON, type Hud } from '../rules/layout';
import { loadSide, loadSound, saveSound } from '../rules/storage';
import cologne from '../data/cologne.json';
import type { MapData, Point } from '../rules/map';
import { minimapTexture } from './mapTexture';
import { clockText } from '../rules/night';
import { onTap } from '../rules/tap';
import { rideMinutes } from '../rules/tram';
import type { MapScene } from './MapScene';
import { label } from './text';

const map = cologne as unknown as MapData;
const grid = buildGrid(map);

/** Everything that sits on top of the map and does not zoom with it. */
export class HudScene extends Phaser.Scene {
  stick: Stick = idleStick;
  menuOpen = false;
  ready = false;
  private layout!: Hud;
  private clock!: Phaser.GameObjects.Text;
  private energy!: Phaser.GameObjects.Rectangle;
  private banner!: Phaser.GameObjects.Text;
  private tramButton!: Phaser.GameObjects.Container;
  private base!: Phaser.GameObjects.Arc;
  private knob!: Phaser.GameObjects.Arc;
  private stop: Place | null = null;
  private here!: Phaser.GameObjects.Arc;
  private wallet!: Phaser.GameObjects.Text;
  private target!: Phaser.GameObjects.Arc;
  private mini!: Phaser.GameObjects.Image;
  private way!: Phaser.GameObjects.Graphics;
  private goalDot!: Phaser.GameObjects.Arc;
  private action!: Phaser.GameObjects.Container;
  private actionText!: Phaser.GameObjects.Text;
  private club: Place | null = null;
  private selling = false;

  constructor() {
    super('Hud');
  }

  create() {
    const { width, height } = this.scale;
    const l = (this.layout = hudLayout(width, height, loadSide()));
    this.stick = idleStick;
    this.menuOpen = false;
    this.stop = null;
    this.club = null;
    this.selling = false;

    this.clock = label(this, l.clock.x, l.clock.y, '22:00', 22);
    this.add.rectangle(l.energy.x, l.energy.y, ENERGY_BAR_WIDTH, 14, 0x100c1c).setOrigin(0, 0.5).setStrokeStyle(2, 0xf5f0ff);
    this.energy = this.add.rectangle(l.energy.x, l.energy.y, ENERGY_BAR_WIDTH, 10, 0x80ed99).setOrigin(0, 0.5);
    label(this, l.energy.x, l.energy.y + 10, 'Energie', 14);
    const m = l.minimap;
    this.mini = this.add.image(m.x, m.y, minimapTexture(this, map)).setOrigin(0).setAlpha(0.75);
    this.way = this.add.graphics();
    this.goalDot = this.add.circle(m.x, m.y, 5, 0xffd23f).setVisible(false);
    this.add.rectangle(m.x, m.y, m.width, m.height).setOrigin(0).setStrokeStyle(1, 0xf5f0ff, 0.5);
    this.target = this.add.circle(m.x, m.y, 6).setStrokeStyle(2, 0xffd23f).setVisible(false);
    // The + on the minimap's corner (or the minimap itself) opens the club list.
    const plus = this.add.rectangle(m.x + m.width - 16, m.y + 16, 32, 32, 0x9b5de5).setStrokeStyle(1, 0xf5f0ff);
    label(this, plus.x, plus.y, '+', 24).setOrigin(0.5);
    onTap(plus.setInteractive(), () => this.openClubs());
    onTap(this.mini.setInteractive(), () => this.openClubs());
    this.wallet = label(this, l.energy.x, l.energy.y + 32, '', 16, '#ffd23f');
    const act = this.add.rectangle(0, 0, TRAM_BUTTON.width, TRAM_BUTTON.height, 0x9b5de5).setInteractive();
    this.actionText = label(this, 0, 0, '', 16).setOrigin(0.5);
    this.action = this.add.container(l.action.x, l.action.y, [act, this.actionText]).setVisible(false);
    onTap(act, () => {
      const mapScene = this.scene.get('Map') as MapScene;
      if (this.club) mapScene.enterClub(this.club);
      else if (this.selling) this.openGerd();
    });
    this.here = this.add.circle(m.x, m.y, 4, 0xffffff).setStrokeStyle(2, 0xd90429).setVisible(false);
    this.banner = label(this, l.banner.x, l.banner.y, '', 18, '#ffd23f').setOrigin(0.5, 0).setBackgroundColor('#100c1c');
    label(this, l.credit.x, l.credit.y, '© OpenStreetMap contributors', 11, '#c9c1e6').setOrigin(1, 1);

    this.base = this.add.circle(0, 0, STICK_RADIUS, 0xf5f0ff, 0.15).setStrokeStyle(2, 0xf5f0ff, 0.5).setVisible(false);
    this.knob = this.add.circle(0, 0, 16, 0xf5f0ff, 0.6).setVisible(false);

    const button = this.add.rectangle(0, 0, TRAM_BUTTON.width, TRAM_BUTTON.height, 0xd90429).setInteractive();
    this.tramButton = this.add
      .container(l.tramButton.x, l.tramButton.y, [button, label(this, 0, 0, 'Tram', 18).setOrigin(0.5)])
      .setVisible(false);
    onTap(button, () => this.openMenu());

    this.input.addPointer(2);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const z = l.stickZone;
      if (this.menuOpen || p.x < z.x || p.x > z.x + z.width || p.y < z.y || p.y > z.y + z.height) return;
      this.setStick(press(this.stick, p.id, p));
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.setStick(drag(this.stick, p.id, p)));
    const lift = (p: Phaser.Input.Pointer) => this.setStick(release(this.stick, p.id));
    this.input.on('pointerup', lift);
    this.input.on('pointerupoutside', lift);

    // A call, a lock screen or an app switch can swallow the lift, so let go of everything.
    const letGo = () => {
      this.setStick(release(this.stick));
      this.scene.get('Map').input.keyboard?.resetKeys();
    };
    const redraw = () => this.rebuild();
    this.game.events.on('blur', letGo);
    this.game.events.on('hidden', letGo);
    this.input.on('gameout', letGo);
    this.scale.on('resize', redraw);
    this.events.once('shutdown', () => {
      this.ready = false;
      this.game.events.off('blur', letGo);
      this.game.events.off('hidden', letGo);
      this.scale.off('resize', redraw);
    });
    this.ready = true;
  }

  /** Lays the controls out again after rotating the phone. The night itself lives in MapScene. */
  private rebuild() {
    this.scene.restart();
  }

  private setStick(next: Stick) {
    this.stick = next;
    const held = next.pointerId !== null;
    this.base.setVisible(held).setPosition(next.origin.x, next.origin.y);
    this.knob
      .setVisible(held)
      .setPosition(next.origin.x + next.dir.x * STICK_RADIUS, next.origin.y + next.dir.y * STICK_RADIUS);
  }

  show(run: Game, club: Place | null, stop: Place | null, selling: boolean, pos: Point) {
    const night = run.night;
    this.stop = stop;
    this.club = club;
    this.selling = selling;
    const box = this.layout.minimap;
    const view = minimapView(pos, map);
    this.wallet.setText(`${run.money} €  ★${score(run)}`);
    this.action.setVisible(club !== null || selling);
    this.actionText.setText(club ? 'Enter' : 'Gerd');
    const goal = CLUBS.find((c) => c.id === run.delivery);
    this.target.setVisible(goal !== undefined);
    if (goal) {
      const at = minimapPoint(project(goal.lat, goal.lon), box, view);
      this.target.setPosition(at.x, at.y);
    }
    this.frame(view);
    const dot = minimapPoint(pos, box, view);
    this.here.setPosition(dot.x, dot.y).setVisible(true);
    this.clock.setText(clockText(night));
    const part = night.energy / MAX_ENERGY;
    this.energy.setDisplaySize(ENERGY_BAR_WIDTH * part, 10).setFillStyle(part > 0.25 ? 0x80ed99 : 0xef233c);
    const text = club ? `Du bist bei ${club.name}` : selling ? `Du bist bei ${GERD.name}` : '';
    if (this.banner.text !== text) this.banner.setText(text).setPadding(text ? 6 : 0);
    this.tramButton.setVisible(stop !== null);
  }

  /** Crops the city picture to the view and stretches that part over the minimap box. */
  private frame(view: { x: number; y: number; width: number; height: number }) {
    const box = this.layout.minimap;
    const perCity = this.mini.width / map.width; // texture pixels per city unit
    const zoom = box.width / (view.width * perCity);
    this.mini
      .setCrop(view.x * perCity, view.y * perCity, view.width * perCity, view.height * perCity)
      .setScale(zoom)
      .setPosition(box.x - view.x * perCity * zoom, box.y - view.y * perCity * zoom);
    // Only the visible part takes taps.
    this.mini.input!.hitArea.setTo(view.x * perCity, view.y * perCity, view.width * perCity, view.height * perCity);

    const mapScene = this.scene.get('Map') as MapScene;
    const goal = mapScene.destination;
    this.way.clear();
    this.goalDot.setVisible(goal !== null);
    if (!goal) return;
    const at = minimapPoint(project(goal.lat, goal.lon), box, view);
    this.goalDot.setPosition(at.x, at.y);
    this.way.lineStyle(2, 0xffd23f);
    this.way.beginPath();
    const coarse = mapScene.route.filter((_, i) => i % 3 === 0 || i === mapScene.route.length - 1);
    coarse.forEach((p, i) => {
      const at = minimapPoint(p, box, view);
      if (i) this.way.lineTo(at.x, at.y);
      else this.way.moveTo(at.x, at.y);
    });
    this.way.strokePath();
  }

  /** Full-screen list of choices with a close button; the night waits while it is open. */
  private list(title: string, rows: [string, () => void, number?][]) {
    this.menuOpen = true;
    this.setStick(release(this.stick));
    const { width, height } = this.scale;
    const row = Math.min(52, (height - 40) / (rows.length + 2));
    const wide = Math.min(width - 24, 360);
    const top = (height - row * (rows.length + 2)) / 2 + 12; // room for a two or three line title
    const menu = this.add.container(0, 0);
    menu.add(this.add.rectangle(0, 0, width, height, 0x100c1c, 0.94).setOrigin(0).setInteractive());
    menu.add(label(this, width / 2, top + row - 6, title, 17, '#ffd23f').setOrigin(0.5, 1).setWordWrapWidth(width - 24));
    const close = () => {
      menu.destroy();
      this.menuOpen = false;
    };
    [...rows, ['Zurück / Back', () => {}, 0x2a2147] as const].forEach(([text, pick, color], i) => {
      const y = top + row * (i + 1.5);
      const box = this.add.rectangle(width / 2, y, wide, row - 6, color ?? 0x453a6e).setInteractive();
      onTap(box, () => {
        close();
        pick();
      });
      menu.add([box, label(this, width / 2, y, text, row < 40 ? 14 : 16).setOrigin(0.5)]);
    });
  }

  /** Gerd always answers, and says why when he will not sell. */
  openGerd() {
    if (this.menuOpen) return;
    const mapScene = this.scene.get('Map') as MapScene;
    const { money, night } = mapScene.run;
    const canBuy = buyPill(mapScene.run) !== mapScene.run;
    const answer = canBuy
      ? GERD.line
      : money < SOLD_PILL.price
        ? `No cash, no stardust:\nyou have ${money} of ${SOLD_PILL.price} €`
        : `You look fresh (⚡${Math.round(night.energy)}).\nCome back at ⚡${MAX_ENERGY - SOLD_PILL.energy} or less.`;
    this.list(
      `${GERD.name}\n${answer}`,
      canBuy ? [[`Funkelpille +${SOLD_PILL.energy}⚡  ${SOLD_PILL.price} €`, () => mapScene.buyFromGerd(), 0x9b5de5]] : [],
    );
  }

  private openClubs() {
    if (this.menuOpen) return;
    const mapScene = this.scene.get('Map') as MapScene;
    const fromHere = distanceField(grid, mapScene.pos); // one search answers all eight clubs
    const rows: [string, () => void, number?][] = CLUBS.map((club) => {
      const way = pathLength(pathFrom(grid, fromHere, project(club.lat, club.lon)));
      return [`${club.name}  ${Math.max(1, Math.round(way / WALK_SPEED))} Min`, () => mapScene.navigate(club),
        mapScene.destination?.id === club.id ? 0x9b5de5 : undefined];
    });
    if (mapScene.destination) rows.push(['Route aus / off', () => mapScene.navigate(null), 0x2a2147]);
    const sound = loadSound();
    rows.push([`Sound: ${sound ? 'an / on' : 'aus / off'}`, () => saveSound(!sound), 0x2a2147]);
    this.list('Wohin? / Where to?', rows);
  }

  private openMenu() {
    const from = this.stop;
    if (!from || this.menuOpen) return;
    const mapScene = this.scene.get('Map') as MapScene;
    this.list(
      `Ab ${from.name}`,
      STOPS.filter((s) => s.id !== from.id).map((to) => [`${to.name}  ${rideMinutes(from, to)} Min`, () => mapScene.takeTram(from, to)]),
    );
  }
}
