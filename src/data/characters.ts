export type Character = {
  id: 'nadine' | 'nathalie' | 'ric';
  name: string;
  heightCm: number;
  skin: number;
  hair: number;
  hairStyle: 'long' | 'short' | 'dreads';
  shirt: number;
};

/** A new character is one more entry here. */
export const CHARACTERS: Character[] = [
  { id: 'nadine', name: 'Nadine', heightCm: 180, skin: 0xf2c7a5, hair: 0xf4d35e, hairStyle: 'long', shirt: 0xe0457b },
  { id: 'nathalie', name: 'Nathalie', heightCm: 175, skin: 0xf2c7a5, hair: 0xf4d35e, hairStyle: 'short', shirt: 0x2ec4b6 },
  { id: 'ric', name: 'Ric', heightCm: 175, skin: 0x8d5a3b, hair: 0x2b1b12, hairStyle: 'dreads', shirt: 0x5fad41 },
];
