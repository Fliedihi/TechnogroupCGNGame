import * as Phaser from 'phaser';
import type { Character } from '../data/characters';

const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Draws a 16 px wide pixel figure once and returns its texture key. */
export function figureTexture(scene: Phaser.Scene, who: Character): string {
  const key = `figure-${who.id}`;
  if (scene.textures.exists(key)) return key;
  const height = Math.round(who.heightCm / 7); // 180 cm -> 26 px, 175 cm -> 25 px
  const texture = scene.textures.createCanvas(key, 16, height)!;
  const ctx = texture.getContext();
  const box = (x: number, y: number, w: number, h: number, color: number) => {
    ctx.fillStyle = css(color);
    ctx.fillRect(x, y, w, h);
  };
  const legs = height - 8;
  box(5, 2, 6, 6, who.skin); // head
  box(4, 8, 8, legs - 8, who.shirt); // body
  box(2, 9, 2, 7, who.skin); // arms
  box(12, 9, 2, 7, who.skin);
  box(5, legs, 2, 8, 0x2a2440); // legs
  box(9, legs, 2, 8, 0x2a2440);
  box(4, 0, 8, 3, who.hair);
  box(6, 4, 1, 1, 0x141021); // eyes
  box(9, 4, 1, 1, 0x141021);
  if (who.hairStyle === 'long') {
    box(3, 2, 2, 12, who.hair);
    box(11, 2, 2, 12, who.hair);
  } else if (who.hairStyle === 'short') {
    box(4, 2, 1, 4, who.hair);
    box(11, 2, 1, 4, who.hair);
  } else {
    for (const x of [3, 11]) for (let y = 2; y < 13; y += 2) box(x + (y % 4 === 0 ? 1 : 0), y, 1, 2, who.hair);
  }
  texture.refresh();
  return key;
}
