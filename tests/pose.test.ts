import { expect, test } from 'vitest';
import { facing, walkFrame } from '../src/rules/pose';

test.each([
  [{ x: 1, y: 0 }, 'right'], [{ x: -1, y: 0 }, 'left'], [{ x: 0, y: -1 }, 'up'], [{ x: 0, y: 1 }, 'down'],
  [{ x: 0.9, y: 0.4 }, 'right'], [{ x: -0.3, y: -0.8 }, 'up'],
] as const)('pushing %o faces %s', (dir, want) => expect(facing(dir, 'down')).toBe(want));

test('keeps facing the same way when the stick is let go', () => expect(facing({ x: 0, y: 0 }, 'left')).toBe('left'));
test('does not flicker on an exact diagonal', () => {
  expect(facing({ x: 0.7, y: 0.7 }, 'right')).toBe('right');
  expect(facing({ x: 0.7, y: 0.7 }, 'down')).toBe('down');
  expect(facing({ x: 0.72, y: 0.69 }, 'down')).toBe('down'); // thumb wobble
});
test('stands still when not walking', () => expect(walkFrame(0)).toBe(0));
test('alternates legs while walking', () =>
  expect([0.01, 0.16, 0.31, 0.46, 0.61].map(walkFrame)).toEqual([1, 0, 2, 0, 1]));
