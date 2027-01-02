import * as Phaser from 'phaser';
import { SCORE_PER_CLUB, SCORE_PER_PERSON } from '../config';
import type { Game } from '../rules/game';
import { loadRecords, renameRecord, type ScoreRecord } from '../rules/records';
import { saveName } from '../rules/storage';
import { button } from './button';
import { label } from './text';

type Result = { run: Game; level: number; record: ScoreRecord };

export class EndScene extends Phaser.Scene {
  constructor() {
    super('End');
  }

  create(result: Result) {
    const { run, level, record } = result;
    const { width, height } = this.scale;
    const title = run.night.over === 'morning' ? 'Feierabend! 08:00' : 'Keine Energie mehr';
    label(this, width / 2, 10, title, 20, '#ffd23f').setOrigin(0.5, 0);
    const best = loadRecords().map((r, i) => `${i + 1}. ${r.nickname}  ${r.score}`);
    const text = [
      `Score ${record.score}`,
      '',
      `Dancing ${run.dancePoints}  (level ${level})`,
      `Clubs ${run.visited.length} × ${SCORE_PER_CLUB}`,
      `People ${run.met.length} × ${SCORE_PER_PERSON}`,
      `Money left ${run.money}`,
      '',
      'Best nights on this phone',
      ...best,
    ].join('\n');
    // Shrink on short screens so the buttons stay free.
    const body = label(this, width / 2, 40, text, 13).setOrigin(0.5, 0);
    body.setScale(Math.min(1, (height - 160) / body.height));

    button(this, width / 2, height - 90, 240, 42, `Name: ${record.nickname}`, () => {
      const name = window.prompt('Your name for the score list', record.nickname)?.trim().slice(0, 16);
      if (!name) return;
      saveName(name);
      renameRecord(record, name);
      this.scene.restart({ run, level, record: { ...record, nickname: name } });
    }, 0x2a2147);
    button(this, width / 2, height - 36, 240, 50, 'Noch eine Nacht', () => this.scene.start('Pick'), 0x9b5de5);

    const redraw = () => this.scene.restart(result);
    this.scale.on('resize', redraw);
    this.events.once('shutdown', () => this.scale.off('resize', redraw));
  }
}
