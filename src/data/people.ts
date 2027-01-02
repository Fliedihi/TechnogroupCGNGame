import type { Character } from './characters';

export type Person = { name: string; line: string; look: Character };

const look = (id: string, hair: number, shirt: number, hairStyle: Character['hairStyle'], skin = 0xf2c7a5): Character =>
  ({ id, name: id, heightCm: 175, skin, hair, hairStyle, shirt, trousers: 0x6c7fd1, shoes: 0xf5f0ff });

/** Invented people, one per club. */
export const PEOPLE: Record<string, Person> = {
  odonien: { name: 'Rosti-Rita', look: look('rita', 0xc8553d, 0x8d99ae, 'long'),
    line: 'I welded that metal giraffe myself. Nobody believes me.' },
  fi: { name: 'Beton-Ben', look: look('ben', 0x333333, 0xadb5bd, 'short'),
    line: 'Come up to the roof later. The Dom looks tiny from here.' },
  zimmermanns: { name: 'Zwiebel-Zoe', look: look('zoe', 0x9b5de5, 0xffd23f, 'short'),
    line: 'I am wearing five layers. By six I will be down to one.' },
  redcat: { name: 'Samt-Sven', look: look('sven', 0xef233c, 0x6a040f, 'short'),
    line: 'One more song. I have been saying that since Tuesday.' },
  schrotty: { name: 'Schrauber-Schmidti', look: look('schmidti', 0x777777, 0xf77f00, 'short'),
    line: 'If it rattles, it is the bass. If it still rattles, it is me.' },
  bootshaus: { name: 'Kapitän Kira', look: look('kira', 0x1b263b, 0x4cc9f0, 'long'),
    line: 'Wrong side of the Rhine? Wrong side is where the party is.' },
  ehrenfeld: { name: 'Gleis-Gabi', look: look('gabi', 0xf4d35e, 0x3bceac, 'long'),
    line: 'Every train over our heads is a free drum fill.' },
  garagen: { name: 'Tor-Toni', look: look('toni', 0x2b1b12, 0x80ed99, 'dreads', 0x8d5a3b),
    line: 'I parked here in 1999. I stayed for the music.' },
};

export const GERD: Person = {
  name: 'Glitzer-Gerd',
  look: look('gerd', 0x9b5de5, 0xffd23f, 'long'),
  line: 'Fresh stardust, totally made up.',
};

export const TEACHER: Person = {
  name: 'Tanzlehrer Wirbel-Willi',
  look: look('willi', 0xffffff, 0xff5d8f, 'dreads'),
  line: 'Feet first, pride later. What do you want to learn?',
};
