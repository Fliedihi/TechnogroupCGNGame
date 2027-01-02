import { expect, test } from 'vitest';
import { PALETTES, PLAIN } from '../src/data/characters';

test('everyone starts from the same plain character, without a name', () => {
  expect(PLAIN).toMatchObject({ id: 'custom', name: '', hairStyle: 'short' });
  for (const part of Object.keys(PALETTES) as (keyof typeof PALETTES)[]) expect(PALETTES[part]).toContain(PLAIN[part]);
});
