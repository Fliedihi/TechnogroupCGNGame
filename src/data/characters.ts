export const HAIR_STYLES = [
  { id: 'short', name: 'Kurz / Short' },
  { id: 'long', name: 'Lang / Long' },
  { id: 'dreads', name: 'Dreads' },
  { id: 'buzz', name: 'Stoppeln / Buzz' },
  { id: 'bald', name: 'Glatze / Bald' },
  { id: 'ponytail', name: 'Zopf / Ponytail' },
  { id: 'bun', name: 'Dutt / Bun' },
  { id: 'mohawk', name: 'Iro / Mohawk' },
  { id: 'afro', name: 'Afro' },
  { id: 'bob', name: 'Bob' },
] as const;

export type HairStyle = (typeof HAIR_STYLES)[number]['id'];

/** The colours on offer, one palette per coloured part. */
export const PALETTES = {
  skin: [0xf2c7a5, 0xe0ac87, 0xc68c63, 0x8d5a3b, 0x6b4028, 0x4a2c1d],
  hair: [0xf4d35e, 0xc8873a, 0x8a4b24, 0x2b1b12, 0x111111, 0xc8553d, 0x9b5de5, 0xffffff],
  shirt: [0xe0457b, 0x2ec4b6, 0x5fad41, 0xef233c, 0xffd23f, 0x4cc9f0, 0x9b5de5, 0x222222],
  trousers: [0x6c7fd1, 0x8d99ae, 0x5c8a4a, 0xa0522d, 0xef476f, 0x55556a],
  shoes: [0xf5f0ff, 0xef233c, 0xffd23f, 0x80ed99, 0x111111],
};

export type Character = {
  id: string;
  name: string;
  heightCm: number;
  skin: number;
  hair: number;
  hairStyle: HairStyle;
  shirt: number;
  trousers: number;
  shoes: number;
};

const preset = (id: string, name: string, heightCm: number, skin: number, hair: number, hairStyle: HairStyle, shirt: number): Character =>
  ({ id, name, heightCm, skin, hair, hairStyle, shirt, trousers: PALETTES.trousers[0], shoes: PALETTES.shoes[0] });

/** Ready-made looks the player can start from. */
export const CHARACTERS: Character[] = [
  preset('nadine', 'Nadine', 180, 0xf2c7a5, 0xf4d35e, 'long', 0xe0457b),
  preset('nathalie', 'Nathalie', 175, 0xf2c7a5, 0xf4d35e, 'short', 0x2ec4b6),
  preset('ric', 'Ric', 175, 0x8d5a3b, 0x2b1b12, 'dreads', 0x5fad41),
];
