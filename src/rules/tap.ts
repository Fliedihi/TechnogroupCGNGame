type Finger = { id: number };
type Target = { on(event: string, fn: (finger: Finger) => void): unknown };

/** Runs `action` only when the same finger goes down and up on the target. */
export function onTap(target: Target, action: () => void): void {
  let pressed: number | null = null;
  target.on('pointerdown', (p) => {
    pressed = p.id;
  });
  target.on('pointerout', (p) => {
    if (p.id === pressed) pressed = null;
  });
  target.on('pointerup', (p) => {
    if (p.id !== pressed) return;
    pressed = null;
    action();
  });
}
