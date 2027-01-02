import { expect, test } from 'vitest';
import { hudLayout } from '../src/rules/layout';

test.each([[320, 568], [390, 844], [844, 390]])('a right-hand joystick mirrors the controls on %i x %i', (w, h) => {
  const l = hudLayout(w, h, 'right');
  const z = l.stickZone;
  expect(z.x + z.width).toBe(w);
  for (const t of [l.tramButton, l.action]) {
    expect(t.x).toBeGreaterThan(0);
    expect(t.x).toBeLessThan(z.x);
  }
});

test.each([[320, 568], [390, 844], [844, 390]])('controls stay on a %i x %i screen', (w, h) => {
  const l = hudLayout(w, h);
  const z = l.stickZone;
  for (const p of [l.clock, l.energy, l.tramButton, l.action, l.credit, { x: z.x, y: z.y }, { x: z.x + z.width, y: z.y + z.height }]) {
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.x).toBeLessThanOrEqual(w);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeLessThanOrEqual(h);
  }
  for (const t of [l.tramButton, l.action]) {
    expect(t.x >= z.x && t.x <= z.x + z.width && t.y >= z.y && t.y <= z.y + z.height).toBe(false);
  }
});
