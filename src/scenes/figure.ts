import * as Phaser from 'phaser';
import type { Character } from '../data/characters';
import type { Facing, Frame } from '../rules/pose';

const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const TROUSERS = 0x6c7fd1; // light enough to see the legs move on a dark street
const SHOES = 0xf5f0ff;
const EYES = 0x141021;

/** Draws one 16 px wide pose the first time it is needed and returns its texture key. Left is right, mirrored. */
export function figureTexture(
  scene: Phaser.Scene, who: Character, view: Facing = 'down', frame: Frame = 0,
): string {
  const side = view === 'left' || view === 'right';
  const key = `figure-${who.id}-${side ? 'side' : view}-${frame}`;
  if (scene.textures.exists(key)) return key;
  const height = Math.round(who.heightCm / 7); // 180 cm -> 26 px, 175 cm -> 25 px
  const texture = scene.textures.createCanvas(key, 16, height)!;
  const ctx = texture.getContext();
  const box = (x: number, y: number, w: number, h: number, color: number) => {
    ctx.fillStyle = css(color);
    ctx.fillRect(x, y, w, h);
  };
  const hip = height - 8;
  const leg = (x: number, lifted: boolean) => {
    const length = lifted ? 6 : 8;
    box(x, hip, 2, length, TROUSERS);
    box(x, hip + length - 1, 2, 1, SHOES);
  };
  // Arms swing against the legs.
  const arm = (x: number, y: number) => box(x, y, 2, 7, who.skin);

  if (side) {
    // Profile, looking right.
    const stride = frame === 0 ? 0 : 3;
    leg(7 - stride, frame === 2);
    leg(7 + stride, frame === 1);
    box(5, 2, 6, 6, who.skin);
    box(5, 8, 6, hip - 8, who.shirt);
    arm(frame === 0 ? 7 : frame === 1 ? 5 : 9, 9);
    box(9, 4, 1, 1, EYES);
    box(4, 0, 8, 3, who.hair);
    if (who.hairStyle === 'long') box(4, 2, 3, 12, who.hair);
    else if (who.hairStyle === 'short') box(4, 2, 2, 4, who.hair);
    else for (const x of [4, 6]) for (let y = 2; y < 13; y += 2) box(x - (y % 4 === 0 ? 1 : 0), y, 1, 2, who.hair);
  } else {
    leg(5, frame === 1);
    leg(9, frame === 2);
    box(5, 2, 6, 6, who.skin);
    box(4, 8, 8, hip - 8, who.shirt);
    arm(2, frame === 2 ? 8 : 9);
    arm(12, frame === 1 ? 8 : 9);
    box(4, 0, 8, 3, who.hair);
    if (view === 'down') {
      box(6, 4, 1, 1, EYES);
      box(9, 4, 1, 1, EYES);
    } else {
      // From behind the hair covers the head.
      box(5, 2, 6, who.hairStyle === 'short' ? 4 : 6, who.hair);
    }
    if (who.hairStyle === 'long') {
      box(3, 2, 2, 12, who.hair);
      box(11, 2, 2, 12, who.hair);
      if (view === 'up') box(5, 8, 6, 6, who.hair);
    } else if (who.hairStyle === 'short') {
      box(4, 2, 1, 4, who.hair);
      box(11, 2, 1, 4, who.hair);
    } else {
      if (view === 'up') for (const x of [3, 6, 9, 12]) box(x - (x > 8 ? 1 : 0), 2, 2, x === 3 || x === 12 ? 10 : 12, who.hair);
      else for (const x of [3, 11]) for (let y = 2; y < 13; y += 2) box(x + (y % 4 === 0 ? 1 : 0), y, 1, 2, who.hair);
    }
  }
  texture.refresh();
  return key;
}
