import * as Phaser from 'phaser';

/** Sharp text on high-density phone screens. */
export function label(
  scene: Phaser.Scene, x: number, y: number, text: string, size = 16, color = '#f5f0ff',
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, { fontFamily: 'monospace', fontSize: `${size}px`, color, fontStyle: 'bold', align: 'center' })
    .setResolution(Math.min(3, window.devicePixelRatio || 1) * 2);
}
