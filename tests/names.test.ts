import { expect, test } from 'vitest';
import { checkName } from '../src/rules/names';

test.each(['Mats', 'Nadine', 'DJ Ric 99', 'Cassandra', 'Sussex', 'Anna-Lena', 'Jürgen', 'Dickson', 'Hancock', 'Therapist', 'Bo'])(
  '%s is a fine name', (name) => expect(checkName(name)).toBeNull());

test.each([
  'fuck', 'FuCkEr', 'f.u.c.k', 'fuuuuck', 'sh1t', 'b!tch', 'Arschloch', 'ar5ch', 'Wichser', 'Hurensohn', 'fotze',
  'n1gger', 'Hitler', 'H1tler88', 'nazi', 'heil', '1488', 'ass', 'sex', 'dick', 'Kokain', 'MDMA', 'heroin',
])('%s is refused', (name) => expect(checkName(name)).toBe('Bitte anderer Name / Please pick another name'));

test('length and characters', () => {
  expect(checkName('  ')).toBe('2 to 16 letters');
  expect(checkName('A')).toBe('2 to 16 letters');
  expect(checkName('abcdefghijklmnopq')).toBe('2 to 16 letters');
  expect(checkName('<img src=x>')).toBe('Only letters, numbers, space, - and _');
  expect(checkName('a@b.de')).toBe('Only letters, numbers, space, - and _');
});
