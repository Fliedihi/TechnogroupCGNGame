import { expect, test } from 'vitest';
import { STOPS } from '../src/data/stops';
import { project } from '../src/rules/map';
import { newNight } from '../src/rules/night';
import { nearbyStop, ride, rideMinutes } from '../src/rules/tram';

const stop = (id: string) => STOPS.find((s) => s.id === id)!;
const maarweg = stop('maarweg');
const deutz = stop('deutz');

test('finds a stop only when close', () => {
  const p = project(maarweg.lat, maarweg.lon);
  expect(nearbyStop({ x: p.x + 10, y: p.y })?.id).toBe('maarweg');
  expect(nearbyStop({ x: p.x + 40, y: p.y })).toBeNull();
});
test('crossing the city takes 20 to 30 minutes', () => {
  expect(rideMinutes(maarweg, deutz)).toBeGreaterThanOrEqual(20);
  expect(rideMinutes(maarweg, deutz)).toBeLessThanOrEqual(30);
});
test('costs 3 energy', () => expect(ride(newNight(), maarweg, deutz).energy).toBe(97));
test('arriving after 08:00 ends the night', () =>
  expect(ride({ minutes: 595, energy: 100, over: null }, maarweg, deutz)).toMatchObject({ over: 'morning', minutes: 600 }));
test('a ride can use the last energy', () =>
  expect(ride({ minutes: 0, energy: 2, over: null }, maarweg, deutz)).toMatchObject({ over: 'exhausted', energy: 0 }));
