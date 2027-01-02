import { expect, test } from 'vitest';
import { checkName } from '../src/rules/names';

test.each(['Mats', 'Nadine', 'DJ Ric 99', 'Cassandra', 'Sussex', 'Anna-Lena', 'Jürgen', 'Dickson', 'Hancock', 'Therapist', 'Bo',
  'Nazim', 'Ignazio', 'Anna Zimmer', 'Marsch', 'Barsch', 'Lars Christian', 'Omar Schmidt', 'Hans Lutz', 'Harshit', 'Ishita',
  'Mats Hitz', 'Thomas Past', 'Max 455', 'DJ Speed', 'Tom 88', 'Niger', "D'Angelo", "O'Neil", 'Mia.', 'Fukuda', 'Yoshito', 'Klaus', 'Analia',
])(
  '%s is a fine name', (name) => expect(checkName(name)).toBeNull());

test.each([
  'fuck', 'FuCkEr', 'f.u.c.k', 'fuuuuck', 'sh1t', 'b!tch', 'Arschloch', 'ar5ch', 'Wichser', 'Hurensohn', 'fotze',
  'n1gger', 'Hitler', 'H1tler88', 'nazi', 'heil', '1488', 'ass', 'sex', 'dick', 'Kokain', 'MDMA', 'heroin',
  'Scheiße', 'Scheisse', 'Kacke', 'Wixer', 'Wixxer', 'Nutte', 'Nuttensohn', 'Fickdich', 'Ficken', 'Hurenkind', 'Kanacke', 'Schwanz',
  'Muschi', 'Pimmel', 'Titten', 'Judensau', 'Zigeuner', 'Vergewaltiger', 'asshole', 'Pussy', 'dickhead', 'Dicks', 'cocksucker',
  'Bastard', 'retard', 'Fag', 'Wanker', 'Twat', 'Anal', 'Cum', 'Blowjob', 'Pedo', 'Pornhub', 'Sexgott', 'Analsex', 'Cocaine', 'Koksnase',
  'SiegHeil', 'Sieg Heil', 'Hittler', 'Himmler', 'Goebbels', 'Auschwitz', 'NSDAP', 'SS88', 'AH88',
  'fück', 'fúck', 'Hitlér', 'Ärsche', 'ｆｕｃｋ', 'fuuck', 'niigger', 'arrsch', 'ffuucckk', 'fuk', 'fck', 'fvck', 'phuck', 'shlt',
  'nlgger', 'n199er', '8itch', 'f u c k', 'DJ Nazi', 'Hans Fotze',
])('%s is refused', (name) => expect(checkName(name)).toBe('Bitte anderer Name / Please pick another name'));

test('length and characters', () => {
  expect(checkName('  ')).toBe('2 bis 16 Zeichen / 2 to 16 characters');
  expect(checkName('A')).toBe('2 bis 16 Zeichen / 2 to 16 characters');
  expect(checkName('abcdefghijklmnopq')).toBe('2 bis 16 Zeichen / 2 to 16 characters');
  const odd = 'Nur Buchstaben und Zahlen / Letters and numbers only';
  expect(checkName('<img src=x>')).toBe(odd);
  expect(checkName('a@b.de')).toBe(odd);
  expect(checkName('M\u0430ts')).toBe(odd); // a Cyrillic letter that looks like a
});
