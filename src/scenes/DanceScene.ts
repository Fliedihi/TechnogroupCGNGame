import * as Phaser from 'phaser';
import { BEATS_PER_DANCE, LEAD_IN_BEATS } from '../config';
import type { Character } from '../data/characters';
import { MOVES, type Move } from '../data/moves';
import { advance, BEAT, beatTime, hit, isDone, newDance, type Dance } from '../rules/dance';
import { dance } from '../rules/game';
import type { Facing, Frame } from '../rules/pose';
import { button } from './button';
import { figureTexture } from './figure';
import type { MapScene } from './MapScene';
import { label } from './text';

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
  private d: Dance = newDance();
  private gained: number | null = null;
  private figure?: Phaser.GameObjects.Image;
  private ring?: Phaser.GameObjects.Arc;
  private feedback?: Phaser.GameObjects.Text;

  constructor() {
    super('Dance');
  }

  create() {
    this.who = this.map.who;
    this.move = null;
    this.d = newDance();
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
    this.figure = this.ring = this.feedback = undefined;
    const { width, height } = this.scale;
    const run = this.map.run;
    const wide = Math.min(width - 24, 340);
    this.add.rectangle(0, 0, width, height, 0x12071f).setOrigin(0);

    if (!this.move) {
      label(this, width / 2, 16, 'Which move?', 18, '#ffd23f').setOrigin(0.5, 0);
      const owned = MOVES.filter((m) => run.moves.includes(m.id));
      const row = Math.min(60, (height - 70) / (owned.length + 1));
      owned.forEach((m, i) =>
        button(this, width / 2, 56 + row * (i + 0.5), wide, row - 6, `${m.name}\n⚡${m.energy}  ★${m.points} per beat`, () => {
          this.move = m;
          this.d = newDance();
          this.draw();
        }, 0x9b5de5));
      button(this, width / 2, 56 + row * (owned.length + 0.5), wide, row - 6, 'Zurück / Back', () => this.close(), 0x2a2147);
      return;
    }

    label(this, width / 2, 12, this.move.name, 18, '#ffd23f').setOrigin(0.5, 0);
    this.figure = this.add.image(width / 2, height * 0.5, figureTexture(this, this.who)).setOrigin(0.5, 1)
      .setScale(Math.max(3, Math.min(6, Math.floor(height / 110))));

    if (this.gained === null) {
      const y = height * 0.72;
      this.add.circle(width / 2, y, 30).setStrokeStyle(4, 0xffd23f);
      this.ring = this.add.circle(width / 2, y, 30).setStrokeStyle(3, 0xf5f0ff);
      this.feedback = label(this, width / 2, height * 0.58, '', 16).setOrigin(0.5);
      label(this, width / 2, height - 14, 'Tap when the circles meet', 12).setOrigin(0.5, 1);
    } else {
      const count = (j: string) => this.d.judged.filter((x) => x === j).length;
      label(this, width / 2, height * 0.64,
        `★ +${this.gained}\nperfect ${count('perfect')}  good ${count('good')}  miss ${count('miss')}`, 15).setOrigin(0.5);
      button(this, width / 2, height * 0.85, 200, 52, 'Weiter', () => this.close(), 0x9b5de5);
    }
  }

  private beat() {
    if (this.dancing) this.d = hit(this.d);
  }

  update(_time: number, deltaMs: number) {
    if (!this.dancing) return;
    this.d = advance(this.d, deltaMs / 1000);
    const half = Math.floor(this.d.time / (BEAT / 2));
    const [view, frame, dx] = STEPS[this.move!.id](half);
    this.figure?.setTexture(figureTexture(this, this.who, view, frame)).setFlipX(view === 'left')
      .setX(this.scale.width / 2 + dx * 2);

    // The outer ring shrinks onto the inner one exactly on the beat.
    const next = beatTime(this.d.judged.length);
    const left = Math.max(0, next - this.d.time);
    this.ring?.setScale(1 + Math.min(left / BEAT, LEAD_IN_BEATS) * 1.5).setVisible(!isDone(this.d));
    const last = this.d.judged.at(-1);
    const count = Math.ceil((beatTime(0) - this.d.time) / BEAT);
    this.feedback?.setText(last ? `${last}  ${this.d.judged.length}/${BEATS_PER_DANCE}` : `${Math.max(1, count)}…`);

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
