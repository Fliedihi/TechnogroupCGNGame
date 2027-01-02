import type { Point } from './map';

export type Rect = { x: number; y: number; width: number; height: number };
export type Hud = { clock: Point; energy: Point; minimap: Rect; banner: Point; stickZone: Rect; tramButton: Point; action: Point; credit: Point };

export const ENERGY_BAR_WIDTH = 120;
export const TRAM_BUTTON = { width: 88, height: 56 };
const CITY_ASPECT = 1960 / 3227; // height / width of the city map

export function hudLayout(w: number, h: number): Hud {
  const top = Math.round(h * 0.45);
  const mapWidth = Math.max(120, Math.min(170, Math.round(w * 0.4)));
  const minimap = { x: w - mapWidth - 8, y: 8, width: mapWidth, height: Math.round(mapWidth * CITY_ASPECT) };
  return {
    clock: { x: 12, y: 12 },
    energy: { x: 12, y: 50 },
    minimap,
    banner: { x: w / 2, y: minimap.y + minimap.height + 10 },
    stickZone: { x: 0, y: top, width: Math.min(Math.round(w * 0.6), 400), height: h - top - 24 },
    tramButton: { x: w - TRAM_BUTTON.width / 2 - 12, y: h - TRAM_BUTTON.height / 2 - 32 },
    action: { x: w - TRAM_BUTTON.width / 2 - 12, y: h - TRAM_BUTTON.height * 1.5 - 42 }, // Rein / buy
    credit: { x: w - 6, y: h - 4 },
  };
}

export const minimapPoint = (pos: Point, box: Rect, city: { width: number; height: number }): Point => ({
  x: box.x + (pos.x / city.width) * box.width,
  y: box.y + (pos.y / city.height) * box.height,
});
