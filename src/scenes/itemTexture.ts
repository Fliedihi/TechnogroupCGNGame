import * as Phaser from 'phaser';
import type { Item } from '../rules/items';

/** A glowing cartoon star for the made-up pills, a bag of bottles for Pfand. */
export function itemTexture(scene: Phaser.Scene, kind: Item['kind']): string {
  const key = `item-${kind}`;
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, 14, 14)!;
  const ctx = texture.getContext();
  if (kind === 'pill') {
    ctx.fillStyle = 'rgba(255, 210, 63, 0.35)';
    ctx.beginPath();
    ctx.arc(7, 7, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 2.5 : 6;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      ctx.lineTo(7 + r * Math.cos(a), 7 + r * Math.sin(a));
    }
    ctx.fill();
  } else {
    ctx.fillStyle = '#c9c1e6';
    ctx.fillRect(3, 6, 8, 7);
    ctx.fillStyle = '#3bceac';
    for (const x of [3, 6, 9]) ctx.fillRect(x, 2, 2, 5);
  }
  texture.refresh();
  return key;
}
