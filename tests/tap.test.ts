import { expect, test, vi } from 'vitest';
import { onTap } from '../src/rules/tap';

function button() {
  const handlers = new Map<string, (p: { id: number }) => void>();
  const target = { on: (event: string, fn: (p: { id: number }) => void) => void handlers.set(event, fn) };
  const emit = (event: string, id: number) => handlers.get(event)?.({ id });
  const action = vi.fn();
  onTap(target, action);
  return { emit, action };
}

test('a tap that starts and ends on the button counts', () => {
  const b = button();
  b.emit('pointerdown', 1);
  b.emit('pointerup', 1);
  expect(b.action).toHaveBeenCalledTimes(1);
});
test('a walking thumb lifted over a button does nothing', () => {
  const b = button();
  b.emit('pointerup', 1);
  expect(b.action).not.toHaveBeenCalled();
});
test('another finger lifting does not complete the tap', () => {
  const b = button();
  b.emit('pointerdown', 2);
  b.emit('pointerup', 1);
  expect(b.action).not.toHaveBeenCalled();
});
test('a finger that slid off has to press again', () => {
  const b = button();
  b.emit('pointerdown', 1);
  b.emit('pointerout', 1);
  b.emit('pointerup', 1);
  expect(b.action).not.toHaveBeenCalled();
});
