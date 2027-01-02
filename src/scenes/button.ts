import * as Phaser from 'phaser';
import { onTap } from '../rules/tap';
import { label } from './text';

export function button(
  scene: Phaser.Scene, x: number, y: number, width: number, height: number, text: string, action: () => void,
  color = 0x453a6e, enabled = true,
): Phaser.GameObjects.Container {
  const box = scene.add.rectangle(0, 0, width, height, color);
  const caption = label(scene, 0, 0, text, text.includes('\n') ? 15 : 17).setOrigin(0.5);
  const group = scene.add.container(x, y, [box, caption]);
  if (enabled) onTap(box.setInteractive(), action);
  else group.setAlpha(0.4);
  return group;
}
