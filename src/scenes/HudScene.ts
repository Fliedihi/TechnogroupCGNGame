import * as Phaser from 'phaser';
import { MAX_ENERGY, SOLD_PILL, STICK_RADIUS } from '../config';
import { CLUBS } from '../data/clubs';
import { buyPill, score, type Game } from '../rules/game';
import { project } from '../rules/map';
import type { Place } from '../data/clubs';
import { STOPS } from '../data/stops';
import { drag, idleStick, press, release, type Stick } from '../rules/joystick';
import { ENERGY_BAR_WIDTH, hudLayout, minimapPoint, TRAM_BUTTON, type Hud } from '../rules/layout';
import cologne from '../data/cologne.json';
import type { MapData, Point } from '../rules/map';
import { minimapTexture } from './mapTexture';
import { clockText } from '../rules/night';
import { onTap } from '../rules/tap';
import { rideMinutes } from '../rules/tram';
import type { MapScene } from './MapScene';
import { label } from './text';

const map = cologne as unknown as MapData;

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
  private action!: Phaser.GameObjects.Container;
  private actionText!: Phaser.GameObjects.Text;
  private club: Place | null = null;
  private selling = false;

  constructor() {
    super('Hud');
  }

  create() {
    const { width, height } = this.scale;
    const l = (this.layout = hudLayout(width, height));
    this.stick = idleStick;
    this.menuOpen = false;
    this.stop = null;
    this.club = null;
    this.selling = false;

    this.clock = label(this, l.clock.x, l.clock.y, '22:00', 22);
    this.add.rectangle(l.energy.x, l.energy.y, ENERGY_BAR_WIDTH, 14, 0x100c1c).setOrigin(0, 0.5).setStrokeStyle(2, 0xf5f0ff);
    this.energy = this.add.rectangle(l.energy.x, l.energy.y, ENERGY_BAR_WIDTH, 10, 0x80ed99).setOrigin(0, 0.5);
    label(this, l.energy.x, l.energy.y + 10, 'Energie', 11);
    const m = l.minimap;
    this.add.image(m.x, m.y, minimapTexture(this, map)).setOrigin(0).setDisplaySize(m.width, m.height).setAlpha(0.7);
    this.add.rectangle(m.x, m.y, m.width, m.height).setOrigin(0).setStrokeStyle(1, 0xf5f0ff, 0.5);
    this.target = this.add.circle(m.x, m.y, 6).setStrokeStyle(2, 0xffd23f).setVisible(false);
    this.wallet = label(this, l.energy.x, l.energy.y + 28, '', 13, '#ffd23f');
    const act = this.add.rectangle(0, 0, TRAM_BUTTON.width, TRAM_BUTTON.height, 0x9b5de5).setInteractive();
    this.actionText = label(this, 0, 0, '', 13).setOrigin(0.5);
    this.action = this.add.container(l.action.x, l.action.y, [act, this.actionText]).setVisible(false);
    onTap(act, () => {
      const mapScene = this.scene.get('Map') as MapScene;
      if (this.club) mapScene.enterClub(this.club);
      else if (this.selling) mapScene.buyFromGerd();
    });
    this.here = this.add.circle(m.x, m.y, 4, 0xffffff).setStrokeStyle(2, 0xd90429).setVisible(false);
    this.banner = label(this, l.banner.x, l.banner.y, '', 16, '#ffd23f').setOrigin(0.5, 0).setBackgroundColor('#100c1c');
    label(this, l.credit.x, l.credit.y, '© OpenStreetMap contributors', 10, '#c9c1e6').setOrigin(1, 1);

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
    this.wallet.setText(`${run.money} €  ★${score(run)}`);
    this.action.setVisible(club !== null || selling);
    this.actionText.setText(club ? 'Rein' : `Pille +${SOLD_PILL.energy}⚡\n${SOLD_PILL.price} €`);
    // Dimmed when Gerd would not sell: too poor, or not tired enough.
    this.action.setAlpha(!club && buyPill(run) === run ? 0.4 : 1);
    const goal = CLUBS.find((c) => c.id === run.delivery);
    this.target.setVisible(goal !== undefined);
    if (goal) {
      const at = minimapPoint(project(goal.lat, goal.lon), this.layout.minimap, map);
      this.target.setPosition(at.x, at.y);
    }
    const dot = minimapPoint(pos, this.layout.minimap, map);
    this.here.setPosition(dot.x, dot.y).setVisible(true);
    this.clock.setText(clockText(night));
    const part = night.energy / MAX_ENERGY;
    this.energy.setDisplaySize(ENERGY_BAR_WIDTH * part, 10).setFillStyle(part > 0.25 ? 0x80ed99 : 0xef233c);
    const text = club ? `Du bist bei ${club.name}` : '';
    if (this.banner.text !== text) this.banner.setText(text).setPadding(text ? 6 : 0);
    this.tramButton.setVisible(stop !== null);
  }

  private openMenu() {
    const from = this.stop;
    if (!from || this.menuOpen) return;
    this.menuOpen = true;
    this.setStick(release(this.stick));
    const { width, height } = this.scale;
    const rows = STOPS.filter((s) => s.id !== from.id);
    const row = Math.min(48, (height - 60) / (rows.length + 2));
    const wide = Math.min(width - 24, 360);
    const top = (height - row * (rows.length + 2)) / 2;
    const menu = this.add.container(0, 0);
    menu.add(this.add.rectangle(0, 0, width, height, 0x100c1c, 0.92).setOrigin(0).setInteractive());
    menu.add(label(this, width / 2, top + row / 2, `Ab ${from.name}`, 14, '#ffd23f').setOrigin(0.5));
    const add = (i: number, text: string, color: number, pick: () => void) => {
      const y = top + row * (i + 1.5);
      const button = this.add.rectangle(width / 2, y, wide, row - 6, color).setInteractive();
      onTap(button, pick);
      menu.add([button, label(this, width / 2, y, text, 13).setOrigin(0.5)]);
    };
    const close = () => {
      menu.destroy();
      this.menuOpen = false;
    };
    rows.forEach((to, i) =>
      add(i, `${to.name}  ${rideMinutes(from, to)} Min`, 0x453a6e, () => {
        close();
        (this.scene.get('Map') as MapScene).takeTram(from, to);
      }),
    );
    add(rows.length, 'Zurück / Back', 0x2a2147, close);
  }
}
