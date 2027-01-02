import * as Phaser from 'phaser';
import { OBJECTS } from '../data/objects';

export function objectTexture(scene: Phaser.Scene, id: string): string {
  const key = `object-${id}`;
  if (scene.textures.exists(key)) return key;
  const { color, art } = OBJECTS[id];
  const texture = scene.textures.createCanvas(key, 10, 10)!;
  const ctx = texture.getContext();
  ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  art.forEach((row, y) => [...row].forEach((cell, x) => cell === '#' && ctx.fillRect(x, y, 1, 1)));
  texture.refresh();
  return key;
}
