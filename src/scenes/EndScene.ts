import * as Phaser from 'phaser';
import { onTap } from '../rules/tap';
import { label } from './text';

type Result = { over: 'morning' | 'exhausted'; visited: string[] };

export class EndScene extends Phaser.Scene {
  constructor() {
    super('End');
  }

  create(result: Result) {
    const { width, height } = this.scale;
    const title = result.over === 'morning' ? 'Feierabend! 08:00' : 'Keine Energie mehr';
    label(this, width / 2, height * 0.18, title, 22, '#ffd23f').setOrigin(0.5);
    const list = result.visited.length ? result.visited.join('\n') : 'No club tonight';
    label(this, width / 2, height * 0.5, `Clubs visited: ${result.visited.length}\n\n${list}`, 14).setOrigin(0.5);
    const button = this.add.rectangle(width / 2, height * 0.85, 240, 54, 0x9b5de5).setInteractive();
    label(this, width / 2, height * 0.85, 'Noch eine Nacht', 18).setOrigin(0.5);
    onTap(button, () => this.scene.start('Pick'));

    const redraw = () => this.scene.restart(result);
    this.scale.on('resize', redraw);
    this.events.once('shutdown', () => this.scale.off('resize', redraw));
  }
}
