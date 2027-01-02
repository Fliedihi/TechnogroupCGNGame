import * as Phaser from 'phaser';
import { CHARACTERS } from '../data/characters';
import { loadLast, loadSide, saveLast, saveSide } from '../rules/storage';
import { button } from './button';
import { onTap } from '../rules/tap';
import { figureTexture } from './figure';
import { label } from './text';

export class PickScene extends Phaser.Scene {
  constructor() {
    super('Pick');
  }

  create() {
    const { width, height } = this.scale;
    const last = loadLast();
    label(this, width / 2, height * 0.12, 'One Night\nin Cologne', 30, '#ffd23f').setOrigin(0.5);
    label(this, width / 2, height * 0.28, 'Wer bist du heute?', 20).setOrigin(0.5);

    const column = Math.min(width / CHARACTERS.length, 160);
    const scale = Math.max(3, Math.min(5, Math.floor(column / 24)));
    const feet = height * 0.68;
    CHARACTERS.forEach((who, i) => {
      const x = width / 2 + (i - (CHARACTERS.length - 1) / 2) * column;
      const card = this.add
        .rectangle(x, feet - scale * 10, column - 10, scale * 38, 0x2a2147)
        .setStrokeStyle(3, who.id === last ? 0xffd23f : 0x453a6e)
        .setInteractive();
      this.add.image(x, feet, figureTexture(this, who)).setOrigin(0.5, 1).setScale(scale);
      label(this, x, feet + 12, who.name, 18).setOrigin(0.5);
      onTap(card, () => {
        saveLast(who.id);
        this.scene.start('Map', { characterId: who.id });
      });
    });

    const side = loadSide();
    const text = side === 'left' ? 'Joystick: links / left' : 'Joystick: rechts / right';
    button(this, width / 2, height * 0.86, Math.min(width - 24, 300), 46, text, () => {
      saveSide(side === 'left' ? 'right' : 'left');
      this.scene.restart();
    });

    const redraw = () => this.scene.restart();
    this.scale.on('resize', redraw);
    this.events.once('shutdown', () => this.scale.off('resize', redraw));
  }
}
