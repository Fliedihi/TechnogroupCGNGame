import * as Phaser from 'phaser';
import { SOUND_LOOKAHEAD } from '../config';
import { GROOVES, type Groove } from '../data/grooves';
import type { Character } from '../data/characters';
import { MOVES, type Move } from '../data/moves';
import { advance, beatLength, hit, isDone, newDance, noteTime, type Dance } from '../rules/dance';
import { dance } from '../rules/game';
import type { Facing, Frame } from '../rules/pose';
import { button } from './button';
import { figureTexture } from './figure';
import type { MapScene } from './MapScene';
import { bass, clap, hat, kick } from './sound';
import { label } from './text';

const RING = 34; // radius of the target ring
const RINGS_AHEAD = 3; // how many coming beats are visible
const COLOURS = { perfect: 0x80ed99, good: 0xffd23f, miss: 0xef233c };

const TURN: Facing[] = ['down', 'left', 'up', 'right'];

/** What the figure does on each half beat. */
const STEPS: Record<string, (half: number) => [Facing, Frame, number]> = {
  twostep: (h) => ['down', h % 4 === 0 ? 1 : h % 4 === 2 ? 2 : 0, (h % 4 < 2 ? -1 : 1) * 4],
  shuffle: (h) => [h % 8 < 4 ? 'left' : 'right', h % 2 ? 1 : 2, (h % 8 < 4 ? -1 : 1) * 10],
  robot: (h) => [TURN[Math.floor(h / 2) % 2 ? 1 : 3], h % 2 ? 0 : 1, 0],
  kreisel: (h) => [TURN[h % 4], h % 2 ? 1 : 2, Math.round(Math.sin((h * Math.PI) / 4) * 16)],
};

export class DanceScene extends Phaser.Scene {
  private who!: Character;
  private move: Move | null = null;
  private groove!: Groove;
  private d!: Dance;
  private gained: number | null = null;
  private figure?: Phaser.GameObjects.Image;
  private rings: Phaser.GameObjects.Arc[] = [];
  private pad?: Phaser.GameObjects.Arc;
  private heard = 0;
  private feedback?: Phaser.GameObjects.Text;

  constructor() {
    super('Dance');
  }

  create() {
    this.who = this.map.who;
    this.move = null;
    this.groove = GROOVES[this.map.inside];
    this.d = newDance(this.groove);
    this.gained = null;

    const tap = () => this.beat();
    const redraw = () => this.draw();
    this.input.on('pointerdown', tap);
    this.input.keyboard!.on('keydown-SPACE', tap);
    this.scale.on('resize', redraw);
    this.events.once('shutdown', () => {
      this.input.keyboard!.off('keydown-SPACE', tap);
      this.scale.off('resize', redraw);
    });
    this.draw();
  }

  private get map() {
    return this.scene.get('Map') as MapScene;
  }

  private get dancing() {
    return this.move !== null && this.gained === null;
  }

  private draw() {
    for (const old of [...this.children.list]) old.destroy(); // removing alone leaves buttons tappable
    this.figure = this.pad = this.feedback = undefined;
    this.rings = [];
    const { width, height } = this.scale;
    const run = this.map.run;
    const wide = Math.min(width - 24, 340);
    this.add.rectangle(0, 0, width, height, 0x12071f).setOrigin(0);

    if (!this.move) {
      label(this, width / 2, 16, 'Which move?', 24, '#ffd23f').setOrigin(0.5, 0);
      const owned = MOVES.filter((m) => run.moves.includes(m.id));
      const row = Math.min(60, (height - 70) / (owned.length + 1));
      owned.forEach((m, i) =>
        button(this, width / 2, 56 + row * (i + 0.5), wide, row - 6, `${m.name}\n⚡${m.energy}  ★${m.points} per beat`, () => {
          this.move = m;
          this.d = newDance(this.groove);
          this.heard = 0;
          this.draw();
        }, 0x9b5de5));
      button(this, width / 2, 56 + row * (owned.length + 0.5), wide, row - 6, 'Zurück / Back', () => this.close(), 0x2a2147);
      return;
    }

    label(this, width / 2, 12, this.move.name, 24, '#ffd23f').setOrigin(0.5, 0);
    label(this, width / 2, 44, `${this.groove.bpm} BPM`, 14).setOrigin(0.5, 0);
    this.figure = this.add.image(width / 2, height * 0.5, figureTexture(this, this.who)).setOrigin(0.5, 1)
      .setScale(Math.max(3, Math.min(6, Math.floor(height / 110))));

    if (this.gained === null) {
      const y = height * 0.76;
      this.pad = this.add.circle(width / 2, y, RING, 0xffd23f, 0.15).setStrokeStyle(5, 0xffd23f);
      this.rings = Array.from({ length: RINGS_AHEAD }, () => this.add.circle(width / 2, y, RING).setVisible(false));
      this.feedback = label(this, width / 2, height * 0.54, '', 22).setOrigin(0.5);
      label(this, width / 2, height - 14, 'Tap when a ring hits the circle', 16).setOrigin(0.5, 1);
    } else {
      const count = (j: string) => this.d.judged.filter((x) => x === j).length;
      label(this, width / 2, height * 0.64,
        `★ +${this.gained}\nperfect ${count('perfect')}\ngood ${count('good')}\nmiss ${count('miss')}`, 20).setOrigin(0.5);
      button(this, width / 2, height * 0.85, 200, 52, 'Weiter', () => this.close(), 0x9b5de5);
    }
  }

  private beat() {
    if (!this.dancing) return;
    const before = this.d.judged.length;
    this.d = hit(this.d);
    const judged = this.d.judged[before];
    if (!judged) return;
    // Something to feel: the target jumps and takes the colour of the hit.
    this.pad?.setFillStyle(COLOURS[judged], 0.8).setScale(1.35);
    if (judged !== 'miss') {
      clap(this);
      navigator.vibrate?.(25);
    }
  }

  update(_time: number, deltaMs: number) {
    if (!this.dancing) return;
    // Phaser's smoothed delta runs ahead of or behind the real clock after a hiccup; the beat must not.
    this.d = advance(this.d, this.game.loop.rawDelta / 1000);
    const beat = beatLength(this.d);
    const half = Math.floor(this.d.time / (beat / 2));
    const [view, frame, dx] = STEPS[this.move!.id](half);
    this.figure?.setTexture(figureTexture(this, this.who, view, frame)).setFlipX(view === 'left')
      .setX(this.scale.width / 2 + dx * 2);

    // The club's own beat: kick on the beat, bass and hat between. Each sound is booked a
    // little ahead on the audio clock, so a late frame cannot make the drums stumble.
    while ((this.heard + 1) * (beat / 2) <= this.d.time + SOUND_LOOKAHEAD) {
      const step = ++this.heard;
      const delay = Math.max(0, step * (beat / 2) - this.d.time);
      if (step % 2 === 0) kick(this, delay);
      else {
        bass(this, this.groove.bass[Math.floor(step / 2) % this.groove.bass.length], delay);
        if (this.groove.hats) hat(this, delay);
      }
    }

    // Each coming note is a ring that closes in on the target.
    const next = this.d.judged.length;
    const total = this.groove.notes.length;
    this.rings.forEach((ring, i) => {
      const show = next + i < total && (noteTime(this.d, next + i) - this.d.time) / beat <= RINGS_AHEAD;
      ring.setVisible(show);
      if (!show) return;
      const left = Math.max(0, (noteTime(this.d, next + i) - this.d.time) / beat);
      ring.setRadius(RING + left * 28).setStrokeStyle(i ? 3 : 5, 0xf5f0ff, i ? 0.45 : 1);
    });
    const pad = this.pad;
    if (pad) {
      pad.setScale(Math.max(1, pad.scale - deltaMs / 400));
      if (pad.scale === 1) pad.setFillStyle(0xffd23f, 0.15);
    }

    const last = this.d.judged.at(-1);
    const count = Math.ceil((noteTime(this.d, 0) - this.d.time) / beat);
    this.feedback?.setText(last ? `${last}!  ${this.d.judged.length}/${total}` : `${Math.max(1, count)}…`);

    if (isDone(this.d)) {
      const before = this.map.run;
      this.map.run = dance(before, this.move!.id, this.d.judged);
      this.gained = this.map.run.dancePoints - before.dancePoints;
      this.draw();
    }
  }

  private close() {
    this.scene.stop();
    if (this.map.run.night.over) this.map.leaveClub();
    else this.scene.wake('Club');
  }
}
