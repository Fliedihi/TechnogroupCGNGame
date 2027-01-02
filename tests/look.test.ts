import { expect, test } from 'vitest';
import { CHARACTERS, HAIR_STYLES, PALETTES } from '../src/data/characters';
import { figurePixels, lookKey } from '../src/rules/figurePixels';
import { defaultLook, loadLook, saveLook } from '../src/rules/storage';

const memory = (start?: string) => {
  let value = start ?? null;
  return { getItem: () => value, setItem: (_: string, v: string) => void (value = v) };
};

test('ten hairstyles that all look different from the front, back and side', () => {
  expect(HAIR_STYLES).toHaveLength(10);
  for (const view of ['down', 'up', 'right'] as const) {
    const seen = HAIR_STYLES.map(({ id }) => JSON.stringify(figurePixels({ ...CHARACTERS[0], hairStyle: id }, view, 0)));
    expect(new Set(seen).size).toBe(10);
  }
});
test('every pixel stays inside the picture, for every style and walk frame', () => {
  for (const { id } of HAIR_STYLES) for (const view of ['down', 'up', 'left', 'right'] as const) for (const frame of [0, 1, 2] as const) {
    const art = figurePixels({ ...CHARACTERS[0], hairStyle: id }, view, frame);
    for (const [x, y, w, h] of art.boxes) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(art.width);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y + h).toBeLessThanOrEqual(art.height);
    }
  }
});
test('each coloured part comes from its own palette', () => {
  expect(Object.keys(PALETTES)).toEqual(['skin', 'hair', 'shirt', 'trousers', 'shoes']);
  for (const who of CHARACTERS) {
    for (const part of Object.keys(PALETTES) as (keyof typeof PALETTES)[]) expect(PALETTES[part]).toContain(who[part]);
  }
});
test('a different look is a different picture', () => {
  const a = CHARACTERS[0];
  expect(lookKey(a)).not.toBe(lookKey({ ...a, shirt: PALETTES.shirt[3] }));
  expect(lookKey(a)).not.toBe(lookKey({ ...a, shoes: PALETTES.shoes[2] }));
});
test('the character is remembered', () => {
  const store = memory();
  const mine = { ...defaultLook(), name: 'Mats', hairStyle: 'mohawk' as const, shirt: PALETTES.shirt[2] };
  saveLook(mine, store);
  expect(loadLook(store)).toEqual(mine);
});
test('bad or tampered saves fall back, and a rude name is dropped', () => {
  expect(loadLook(memory('nonsense'))).toEqual(defaultLook());
  const odd = loadLook(memory(JSON.stringify({ name: 'fuck', hairStyle: 'snakes', shirt: 123, skin: PALETTES.skin[2] })));
  expect(odd).toEqual({ ...defaultLook(), skin: PALETTES.skin[2] });
});
test('a character picked before the creator existed is carried over', () => {
  const old = (values: Record<string, string>) => ({ getItem: (key: string) => values[key] ?? null });
  const ric = loadLook(old({ 'one-night-in-cologne.character': 'ric', 'one-night-in-cologne.name': 'Bob' }));
  expect(ric).toEqual({ ...CHARACTERS[2], id: 'custom', name: 'Bob' });
  expect(loadLook(old({ 'one-night-in-cologne.character': 'nathalie' })).name).toBe('Nathalie');
  expect(loadLook(old({ 'one-night-in-cologne.name': 'fuck' })).name).toBe('');
});
