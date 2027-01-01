import type { Point } from './map';

export type Rect = { x: number; y: number; width: number; height: number };
export type Hud = { clock: Point; energy: Point; stickZone: Rect; tramButton: Point; credit: Point };

export const ENERGY_BAR_WIDTH = 120;
export const TRAM_BUTTON = { width: 88, height: 56 };

export function hudLayout(w: number, h: number): Hud {
  const top = Math.round(h * 0.45);
  return {
    clock: { x: 12, y: 12 },
    energy: { x: w - ENERGY_BAR_WIDTH - 12, y: 20 },
    stickZone: { x: 0, y: top, width: Math.min(Math.round(w * 0.6), 400), height: h - top - 24 },
    tramButton: { x: w - TRAM_BUTTON.width / 2 - 12, y: h - TRAM_BUTTON.height / 2 - 32 },
    credit: { x: w - 6, y: h - 4 },
  };
}
