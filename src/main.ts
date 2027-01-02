import * as Phaser from 'phaser';
import { ClubScene } from './scenes/ClubScene';
import { DanceScene } from './scenes/DanceScene';
import { EndScene } from './scenes/EndScene';
import { HudScene } from './scenes/HudScene';
import { MapScene } from './scenes/MapScene';
import { PickScene } from './scenes/PickScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#141021',
  pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene: [PickScene, MapScene, HudScene, ClubScene, DanceScene, EndScene],
});

if (new URLSearchParams(location.search).has('test')) Object.assign(window, { __game: game });
