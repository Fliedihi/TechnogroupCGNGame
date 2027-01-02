import type { Point } from './map';

export type Rect = { x: number; y: number; width: number; height: number };
export type Hud = { clock: Point; energy: Point; minimap: Rect; banner: Point; stickZone: Rect; tramButton: Point; action: Point; credit: Point };

export const ENERGY_BAR_WIDTH = 120;
export const TRAM_BUTTON = { width: 88, height: 56 };
const CITY_ASPECT = 1960 / 3227; // height / width of the city map

export type Side = 'left' | 'right';

/** `side` is where the joystick thumb goes; the buttons take the other one. */
export function hudLayout(w: number, h: number, side: Side = 'left'): Hud {
  const top = Math.round(h * 0.45);
  const mapWidth = Math.max(120, Math.min(170, Math.round(w * 0.4)));
  const minimap = { x: w - mapWidth - 8, y: 8, width: mapWidth, height: Math.round(mapWidth * CITY_ASPECT) };
  const stickWidth = Math.min(Math.round(w * 0.6), 400);
  const buttonX = side === 'left' ? w - TRAM_BUTTON.width / 2 - 12 : TRAM_BUTTON.width / 2 + 12;
  return {
    clock: { x: 12, y: 12 },
    energy: { x: 12, y: 50 },
    minimap,
    banner: { x: w / 2, y: minimap.y + minimap.height + 10 },
    stickZone: { x: side === 'left' ? 0 : w - stickWidth, y: top, width: stickWidth, height: h - top - 24 },
    tramButton: { x: buttonX, y: h - TRAM_BUTTON.height / 2 - 32 },
    action: { x: buttonX, y: h - TRAM_BUTTON.height * 1.5 - 42 }, // Enter / Gerd
    credit: { x: w - 6, y: h - 4 },
  };
}

export const MINIMAP_ZOOM = 2.4;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** The part of the city the minimap shows: around the player, stopping at the edges. */
export function minimapView(pos: Point, city: { width: number; height: number }): Rect {
  const width = city.width / MINIMAP_ZOOM;
  const height = city.height / MINIMAP_ZOOM;
  return { x: clamp(pos.x - width / 2, 0, city.width - width), y: clamp(pos.y - height / 2, 0, city.height - height), width, height };
}

/** Where a city point lands on the minimap. Points outside the view stick to the edge. */
export const minimapPoint = (pos: Point, box: Rect, view: Rect): Point => ({
  x: box.x + clamp((pos.x - view.x) / view.width, 0, 1) * box.width,
  y: box.y + clamp((pos.y - view.y) / view.height, 0, 1) * box.height,
});
