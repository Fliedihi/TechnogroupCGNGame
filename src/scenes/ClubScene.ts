import * as Phaser from 'phaser';
import { CLOAKROOM, DELIVERY, DRINK, SHIFT } from '../config';
import { answer, correct, isOver, newCloakroom, remembering, round, wait, type Cloakroom } from '../rules/cloakroom';
import { objectTexture } from './objectTexture';
import { CLUBS, type Place } from '../data/clubs';
import { MOVES } from '../data/moves';
import { PEOPLE, TEACHER, type Person } from '../data/people';
import { buyMove, deliver, drink, shift, takeRecords, type Game } from '../rules/game';
import { clockText } from '../rules/night';
import { saveMoves } from '../rules/storage';
import { button } from './button';
import { figureTexture } from './figure';
import type { MapScene } from './MapScene';
import { label } from './text';

type Room = 'floor' | 'teacher' | 'jobs' | 'coats';

export class ClubScene extends Phaser.Scene {
  private club!: Place;
  private room: Room = 'floor';
  private message = '';
  private target!: Place;
  private coats!: Cloakroom;
  /** Set once a tap has asked for another screen; later taps in the same frame are ignored. */
  private leaving = false;

  constructor() {
    super('Club');
  }

  create({ club }: { club: Place }) {
    this.club = club;
    this.room = 'floor';
    this.leaving = false;
    const others = CLUBS.filter((c) => c.id !== club.id);
    this.target = Phaser.Utils.Array.GetRandom(others);

    const before = this.map.run;
    this.map.run = deliver(before, club.id);
    this.message = this.map.run === before ? '' : `Record case delivered: +${DELIVERY.pay} €`;

    const redraw = () => this.draw();
    const back = () => {
      this.leaving = false;
      this.draw();
    };
    this.scale.on('resize', redraw);
    this.events.on('wake', back);
    this.events.once('shutdown', () => {
      this.scale.off('resize', redraw);
      this.events.off('wake', back);
    });
    this.draw();
    // Handing over the record case can take the last energy.
    if (this.map.run.night.over) this.leave();
  }

  private get map() {
    return this.scene.get('Map') as MapScene;
  }

  /** Runs a rule, then shows what happened. A night that just ended leaves the club. */
  private act(rule: (g: Game) => Game, done: string) {
    if (this.leaving) return;
    const before = this.map.run;
    this.map.run = rule(before);
    if (this.map.run !== before) this.message = done;
    if (this.map.run.night.over) return this.leave();
    this.draw();
  }

  private person(who: Person, y: number) {
    const { width } = this.scale;
    this.add.image(width / 2, y, figureTexture(this, who.look)).setOrigin(0.5, 1).setScale(3);
    label(this, width / 2, y + 6, who.name, 17, '#ffd23f').setOrigin(0.5, 0);
    label(this, width / 2, y + 30, who.line, 15).setOrigin(0.5, 0).setWordWrapWidth(Math.min(width - 24, 340));
  }

  private draw() {
    for (const old of [...this.children.list]) old.destroy(); // removing alone leaves buttons tappable
    const { width, height } = this.scale;
    const run = this.map.run;
    if (this.room === 'coats') return this.drawCoats();
    const wide = Math.min(width - 24, 340);
    const short = height < 520;

    this.add.rectangle(0, 0, width, height, 0x1a1030).setOrigin(0);
    label(this, width / 2, 8, this.club.name, 22, '#ffd23f').setOrigin(0.5, 0);
    label(this, width / 2, 34, `${clockText(run.night)}  ⚡${Math.round(run.night.energy)}  ${run.money} €`, 14)
      .setOrigin(0.5, 0);

    const rows: [string, () => void, boolean, number?][] = [];
    if (this.room === 'floor') {
      if (!short) this.person(run.met.includes(this.club.id) ? PEOPLE[this.club.id] : { ...PEOPLE[this.club.id], name: '???', line: 'Buy a drink to say hello.' }, height * 0.25);
      rows.push(
        ['Tanzen / Dance', () => this.dance(), true, 0x9b5de5],
        [`Bar: drink ${DRINK.price} €`, () => this.act((g) => drink(g, this.club.id), `Prost! ${PEOPLE[this.club.id].name} says hi.`), run.money >= DRINK.price],
        ['Tanzlehrer / Teacher', () => this.go('teacher'), true],
        ['Jobs', () => this.go('jobs'), true],
        ['Ausgang / Exit', () => this.leave(), true, 0x2a2147],
      );
    } else if (this.room === 'teacher') {
      if (!short) this.person(TEACHER, height * 0.22);
      for (const move of MOVES.filter((m) => m.price > 0)) {
        const owned = run.moves.includes(move.id);
        rows.push([
          `${move.name}  ${owned ? '✓ learned' : `${move.price} €`}\n⚡${move.energy} per dance  ★${move.points} per beat`,
          () => this.learn(move.id, move.name),
          !owned && run.money >= move.price,
        ]);
      }
      rows.push(['Zurück / Back', () => this.go('floor'), true, 0x2a2147]);
    } else {
      const carrying = CLUBS.find((c) => c.id === run.delivery);
      rows.push(
        [`Cloakroom: up to +${SHIFT.payPerCoat * CLOAKROOM.guests} €\nremember the tickets  ⚡${SHIFT.energy}`,
          () => this.startShift(), !run.shifts.includes(this.club.id)],
        [carrying ? `Carrying records to\n${carrying.name}` : `Records to ${this.target.name}\n+${DELIVERY.pay} €  ⚡${DELIVERY.energy}`,
          () => this.takeCase(), !carrying],
        ['Zurück / Back', () => this.go('floor'), true, 0x2a2147],
      );
    }

    const row = Math.min(62, (height - (short ? 90 : height * 0.25 + 100)) / rows.length);
    const top = height - row * rows.length - 8;
    label(this, width / 2, top - 6, this.message, 17, '#80ed99').setOrigin(0.5, 1).setWordWrapWidth(width - 20);
    rows.forEach(([text, action, enabled, color], i) =>
      button(this, width / 2, top + row * (i + 0.5), wide, row - 6, text, action, color, enabled));
  }

  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    this.map.leaveClub();
  }

  private dance() {
    if (this.leaving) return;
    this.leaving = true;
    this.map.openDance();
  }

  private learn(id: string, name: string) {
    this.act((g) => buyMove(g, id), `You learned the ${name}!`);
    saveMoves(this.map.run.moves);
  }

  private takeCase() {
    this.act((g) => takeRecords(g, this.club.id, this.target.id), `Take it to ${this.target.name}.\nFollow the yellow dots.`);
    if (this.map.run.delivery === this.target.id) this.map.navigate(this.target);
  }

  private startShift() {
    if (this.leaving || this.map.run.shifts.includes(this.club.id)) return;
    this.coats = newCloakroom();
    this.go('coats');
  }

  /** No way out until the last guest has their coat, so a bad round cannot be restarted. */
  private drawCoats() {
    for (const old of [...this.children.list]) old.destroy();
    const { width, height } = this.scale;
    const c = this.coats;
    this.add.rectangle(0, 0, width, height, 0x1a1030).setOrigin(0);
    label(this, width / 2, 12, 'Garderobe', 24, '#ffd23f').setOrigin(0.5, 0);
    const look = remembering(c);
    const { items, ask } = round(c);
    label(this, width / 2, 50, `Guest ${c.answers.length + 1}/${c.rounds.length}`, 18).setOrigin(0.5, 0);
    label(this, width / 2, 76, look ? `Look! ${Math.ceil(CLOAKROOM.seconds - c.shown)}` : 'Where was this?', 18).setOrigin(0.5, 0);
    label(this, width / 2, 104, this.message, 17, '#80ed99').setOrigin(0.5, 0);

    const size = Math.max(60, Math.min((width - 30) / 2, (height - 232) / 2, 130));
    items.forEach((item, i) => {
      const x = width / 2 + (i % 2 ? 1 : -1) * (size / 2 + 4);
      const y = 132 + size / 2 + Math.floor(i / 2) * (size + 8);
      const hanger = button(this, x, y, size, size, look ? '' : '?', () => this.handOver(i));
      (hanger.list[1] as Phaser.GameObjects.Text).setFontSize(32);
      if (look) this.add.image(x, y, objectTexture(this, item)).setScale(Math.floor((size - 16) / 10));
    });
    // The thing this guest wants, shown only once the hangers are covered.
    if (!look) this.add.image(width / 2, height - 46, objectTexture(this, items[ask])).setScale(7);
  }

  private handOver(hanger: number) {
    const before = this.coats;
    this.coats = answer(before, hanger);
    if (this.coats === before) return;
    this.message = this.coats.answers.at(-1) ? 'Richtig!' : 'Wrong coat!';
    if (!isOver(this.coats)) return this.drawCoats();
    const right = correct(this.coats);
    this.room = 'jobs';
    this.act((g) => shift(g, this.club.id, right), `${right} of ${CLOAKROOM.guests} coats right: +${right * SHIFT.payPerCoat} €`);
  }

  update(_time: number, deltaMs: number) {
    if (this.room !== 'coats' || !remembering(this.coats)) return;
    const before = Math.ceil(CLOAKROOM.seconds - this.coats.shown);
    this.coats = wait(this.coats, deltaMs / 1000);
    // Only repaint when the countdown or the hangers change.
    if (!remembering(this.coats) || Math.ceil(CLOAKROOM.seconds - this.coats.shown) !== before) this.drawCoats();
  }

  private go(room: Room) {
    this.room = room;
    this.message = '';
    this.draw();
  }
}
