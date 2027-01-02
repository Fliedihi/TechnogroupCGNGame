import * as Phaser from 'phaser';
import type { Character } from '../data/characters';
import { figurePixels, lookKey, type Art } from '../rules/figurePixels';
import type { Facing, Frame } from '../rules/pose';

export const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

export function paint(ctx: CanvasRenderingContext2D, art: Art, dx = 0, dy = 0) {
  for (const [x, y, w, h, color] of art.boxes) {
    ctx.fillStyle = css(color);
    ctx.fillRect(x + dx, y + dy, w, h);
  }
}

/** Draws a pose the first time it is needed and returns its texture key. */
export function figureTexture(
  scene: Phaser.Scene, who: Character, view: Facing = 'down', frame: Frame = 0,
): string {
  const side = view === 'left' || view === 'right';
  const key = `figure-${who.id}-${lookKey(who)}-${side ? 'side' : view}-${frame}`;
  if (scene.textures.exists(key)) return key;
  const art = figurePixels(who, side ? 'right' : view, frame);
  const texture = scene.textures.createCanvas(key, art.width, art.height)!;
  paint(texture.getContext(), art);
  texture.refresh();
  return key;
}
