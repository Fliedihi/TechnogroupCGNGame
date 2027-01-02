import type { Character } from '../data/characters';
import type { Facing, Frame } from './pose';

export type Box = [x: number, y: number, width: number, height: number, color: number];
export type Art = { width: number; height: number; boxes: Box[] };

const EYES = 0x141021;
const HEADROOM = 3; // room above the head for a bun, a crest or an afro

export const lookKey = (who: Character): string =>
  [who.heightCm, who.hairStyle, who.skin, who.hair, who.shirt, who.trousers, who.shoes].join('-');

/** One 16 px wide pose as coloured boxes. Left is right, mirrored by whoever draws it. */
export function figurePixels(who: Character, view: Facing, frame: Frame): Art {
  const tall = Math.round(who.heightCm / 7); // 180 cm -> 26 px, 175 cm -> 25 px
  const boxes: Box[] = [];
  // Hair and body are drawn with y = 0 at the top of the head.
  const box = (x: number, y: number, w: number, h: number, color: number) => boxes.push([x, y + HEADROOM, w, h, color]);
  const hair = (x: number, y: number, w: number, h: number) => box(x, y, w, h, who.hair);
  const strands = (columns: number[], shift: number) => {
    for (const x of columns) for (let y = 2; y < 13; y += 2) hair(x + (y % 4 === 0 ? shift : 0), y, 1, 2);
  };
  const hip = tall - 8;
  const leg = (x: number, lifted: boolean) => {
    const length = lifted ? 6 : 8;
    box(x, hip, 2, length, who.trousers);
    box(x, hip + length - 1, 2, 1, who.shoes);
  };
  const arm = (x: number, y: number) => box(x, y, 2, 7, who.skin); // arms swing against the legs
  const style = who.hairStyle;
  const side = view === 'left' || view === 'right';

  if (side) {
    // Profile, looking right.
    const stride = frame === 0 ? 0 : 3;
    leg(7 - stride, frame === 2);
    leg(7 + stride, frame === 1);
    box(5, 2, 6, 6, who.skin);
    box(5, 8, 6, hip - 8, who.shirt);
    arm(frame === 0 ? 7 : frame === 1 ? 5 : 9, 9);
    box(9, 4, 1, 1, EYES);
    if (style === 'bald') box(5, 1, 6, 1, who.skin);
    else if (style === 'buzz') { hair(5, 1, 6, 2); hair(5, 3, 1, 2); }
    else if (style === 'mohawk') { hair(5, -2, 6, 4); box(5, 1, 1, 1, who.skin); }
    else if (style === 'afro') { hair(2, -2, 10, 4); hair(2, 2, 4, 5); }
    else {
      hair(4, 0, 8, 3);
      if (style === 'long') hair(4, 2, 3, 12);
      else if (style === 'bob') hair(4, 2, 3, 7);
      else if (style === 'short') hair(4, 2, 2, 4);
      else if (style === 'ponytail') { hair(3, 3, 2, 2); hair(2, 4, 2, 8); }
      else if (style === 'bun') hair(4, -3, 4, 3);
      else strands([4, 6], -1);
    }
  } else {
    leg(5, frame === 1);
    leg(9, frame === 2);
    box(5, 2, 6, 6, who.skin);
    box(4, 8, 8, hip - 8, who.shirt);
    arm(2, frame === 2 ? 8 : 9);
    arm(12, frame === 1 ? 8 : 9);
    const back = view === 'up';
    if (!back) { box(6, 4, 1, 1, EYES); box(9, 4, 1, 1, EYES); }
    if (style === 'bald') box(5, 1, 6, 1, who.skin);
    else if (style === 'buzz') hair(5, 1, 6, back ? 4 : 2);
    else if (style === 'mohawk') hair(7, -3, 2, back ? 9 : 5);
    else if (style === 'afro') {
      hair(3, -2, 10, back ? 8 : 4);
      hair(2, 0, 3, back ? 7 : 5);
      hair(11, 0, 3, back ? 7 : 5);
    } else {
      hair(4, 0, 8, 3);
      if (back) hair(5, 2, 6, style === 'long' || style === 'bob' || style === 'dreads' ? 6 : 4); // hair covers the head
      if (style === 'long') {
        hair(3, 2, 2, 12);
        hair(11, 2, 2, 12);
        if (back) hair(5, 8, 6, 6);
      } else if (style === 'bob') {
        hair(3, 2, 2, 7);
        hair(11, 2, 2, 7);
        if (back) hair(5, 8, 6, 2);
      } else if (style === 'short') {
        hair(4, 2, 1, 4);
        hair(11, 2, 1, 4);
      } else if (style === 'ponytail') {
        if (back) hair(7, 4, 2, 10);
        else { hair(11, 2, 2, 3); hair(12, 4, 2, 8); }
      } else if (style === 'bun') hair(6, -3, 4, 3);
      else if (back) for (const x of [3, 6, 9, 12]) hair(x - (x > 8 ? 1 : 0), 2, 2, x === 3 || x === 12 ? 10 : 12);
      else strands([3, 11], 1);
    }
  }
  return { width: 16, height: tall + HEADROOM, boxes };
}
