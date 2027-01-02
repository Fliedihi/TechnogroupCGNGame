import { expect, test } from 'vitest';
import { CHARACTERS } from '../src/data/characters';

test('the three presets', () =>
  expect(CHARACTERS.map((c) => [c.id, c.name, c.heightCm, c.hairStyle])).toEqual([
    ['nadine', 'Nadine', 180, 'long'],
    ['nathalie', 'Nathalie', 175, 'short'],
    ['ric', 'Ric', 175, 'dreads'],
  ]));
