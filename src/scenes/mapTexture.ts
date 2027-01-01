import * as Phaser from 'phaser';
import { TILE } from '../config';
import { CLUBS } from '../data/clubs';
import { STOPS } from '../data/stops';
import { isWalkable, project, type Grid, type MapData } from '../rules/map';

export const ROOFS = ['#ff5d8f', '#ffd23f', '#3bceac', '#9b5de5', '#f77f00', '#4cc9f0', '#ef233c', '#80ed99'];
const BLOCKS = ['#2b2348', '#332a55', '#3a2f4f', '#2f3152'];

/** Paints the whole city once; drawing thousands of lines every frame is too slow for phones. */
export function mapTexture(scene: Phaser.Scene, map: MapData, grid: Grid): string {
  const key = 'cologne';
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, map.width, map.height)!;
  const ctx = texture.getContext();
  const line = (pts: [number, number][], width: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };

  ctx.fillStyle = '#1d1833';
  ctx.fillRect(0, 0, map.width, map.height);

  // River first, so houses stay off it and bridges (roads) go over it.
  for (const pts of map.river) line(pts, 130, '#24507a');
  const pixels = ctx.getImageData(0, 0, map.width, map.height).data;
  const wet = (x: number, y: number) => pixels[(Math.floor(y) * map.width + Math.floor(x)) * 4 + 2] === 0x7a;

  // Made-up house blocks fill the space between streets. Same layout every time.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 4; y < map.height - 20; y += 24) {
    for (let x = 4; x < map.width - 20; x += 24) {
      const w = 12 + Math.floor(random() * 8);
      const h = 12 + Math.floor(random() * 8);
      const color = BLOCKS[Math.floor(random() * BLOCKS.length)];
      const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y + h / 2]];
      if (corners.some(([px, py]) => wet(px, py) || isWalkable(grid, { x: px, y: py }))) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
  }

  const street = TILE * 3;
  for (const road of map.roads) line(road.pts, street + 2, '#6b5f8f');
  for (const road of map.roads) line(road.pts, street - 2, '#47405f');

  CLUBS.forEach((club, i) => {
    const p = project(club.lat, club.lon);
    ctx.fillStyle = '#100c1c';
    ctx.fillRect(p.x - 18, p.y - 30, 36, 26);
    ctx.fillStyle = ROOFS[i % ROOFS.length];
    ctx.fillRect(p.x - 20, p.y - 36, 40, 9);
    ctx.fillRect(p.x - 4, p.y - 16, 8, 12); // lit door
  });
  for (const stop of STOPS) {
    const p = project(stop.lat, stop.lon);
    ctx.fillStyle = '#5a5570';
    ctx.fillRect(p.x + 12, p.y - 18, 2, 18);
    ctx.fillStyle = '#d90429';
    ctx.fillRect(p.x + 7, p.y - 28, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('H', p.x + 10, p.y - 19);
  }
  texture.refresh();
  return key;
}

const MINI_WIDTH = 510; // three times the widest minimap, so it stays sharp on phones

/** A simplified city for the corner of the screen: river, streets and clubs only. */
export function minimapTexture(scene: Phaser.Scene, map: MapData): string {
  const key = 'cologne-mini';
  if (scene.textures.exists(key)) return key;
  const scale = MINI_WIDTH / map.width;
  const texture = scene.textures.createCanvas(key, MINI_WIDTH, Math.round(map.height * scale))!;
  const ctx = texture.getContext();
  ctx.fillStyle = '#100c1c';
  ctx.fillRect(0, 0, texture.width, texture.height);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.lineCap = ctx.lineJoin = 'round';
  const line = (pts: [number, number][], width: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  for (const pts of map.river) line(pts, 140, '#2f6ea5');
  for (const road of map.roads) line(road.pts, 12, '#6b5f8f');
  CLUBS.forEach((club, i) => {
    const p = project(club.lat, club.lon);
    ctx.fillStyle = ROOFS[i % ROOFS.length];
    ctx.fillRect(p.x - 55, p.y - 55, 110, 110);
  });
  ctx.restore();
  texture.refresh();
  return key;
}
