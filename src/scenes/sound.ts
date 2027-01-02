import * as Phaser from 'phaser';
import { loadSound } from '../rules/storage';

/** Tiny made-in-code sounds. The real music is build step 3. */
function blip(scene: Phaser.Scene, from: number, to: number, seconds: number, volume: number) {
  const audio = (scene.sound as Phaser.Sound.WebAudioSoundManager).context;
  if (!audio || audio.state !== 'running' || !loadSound()) return;
  const now = audio.currentTime;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.frequency.setValueAtTime(from, now);
  tone.frequency.exponentialRampToValueAtTime(to, now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  tone.connect(gain).connect(audio.destination);
  tone.start(now);
  tone.stop(now + seconds);
}

export const kick = (scene: Phaser.Scene) => blip(scene, 160, 45, 0.18, 0.9);
export const bass = (scene: Phaser.Scene, hz: number) => blip(scene, hz * 2, hz, 0.22, 0.5);
export const hat = (scene: Phaser.Scene) => blip(scene, 7000, 5000, 0.04, 0.08);
export const clap = (scene: Phaser.Scene) => blip(scene, 1200, 600, 0.07, 0.25);
