import * as Phaser from 'phaser';
import { loadSound } from '../rules/storage';

/** Tiny made-in-code sounds. The real music is build step 3. */
function context(scene: Phaser.Scene): AudioContext | null {
  const audio = (scene.sound as Phaser.Sound.WebAudioSoundManager).context;
  return audio && audio.state === 'running' && loadSound() ? audio : null;
}

function fade(audio: AudioContext, at: number, seconds: number, volume: number): GainNode {
  const gain = audio.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
  gain.connect(audio.destination);
  return gain;
}

function tone(scene: Phaser.Scene, from: number, to: number, seconds: number, volume: number, delay: number) {
  const audio = context(scene);
  if (!audio) return;
  const at = audio.currentTime + delay;
  const osc = audio.createOscillator();
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + seconds);
  osc.connect(fade(audio, at, seconds, volume));
  osc.start(at);
  osc.stop(at + seconds);
}

/** Filtered noise: sounds like a hand or a cymbal, with no pitch to clash with the bass. */
function noise(scene: Phaser.Scene, hz: number, seconds: number, volume: number, delay: number) {
  const audio = context(scene);
  if (!audio) return;
  const at = audio.currentTime + delay;
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * seconds), audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = hz;
  source.connect(filter).connect(fade(audio, at, seconds, volume));
  source.start(at);
}

export const kick = (scene: Phaser.Scene, delay = 0) => tone(scene, 160, 45, 0.18, 0.9, delay);
export const bass = (scene: Phaser.Scene, hz: number, delay = 0) => tone(scene, hz * 2, hz, 0.22, 0.5, delay);
export const hat = (scene: Phaser.Scene, delay = 0) => noise(scene, 8000, 0.04, 0.15, delay);
export const clap = (scene: Phaser.Scene) => noise(scene, 1500, 0.09, 0.35, 0);
