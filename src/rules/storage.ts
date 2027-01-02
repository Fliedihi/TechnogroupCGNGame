import { CHARACTERS, HAIR_STYLES, PALETTES, type Character } from '../data/characters';
import { checkName } from './names';
const CHARACTER = 'one-night-in-cologne.look';
const PICKED_BEFORE = 'one-night-in-cologne.character'; // from before the creator
const MOVES = 'one-night-in-cologne.moves';
const NAME = 'one-night-in-cologne.name';
const SOUND = 'one-night-in-cologne.sound';
const SIDE = 'one-night-in-cologne.joystick';

export type Reader = Pick<Storage, 'getItem'>;
export type Writer = Pick<Storage, 'setItem'>;

// `window.localStorage` itself can throw in private or in-app browsers, so read it inside the try.
export function read(key: string, store?: Reader): string | null {
  try {
    return (store ?? window.localStorage).getItem(key);
  } catch {
    return null;
  }
}

export function write(key: string, value: string, store?: Writer): void {
  try {
    (store ?? window.localStorage).setItem(key, value);
  } catch {
    // Not remembering is fine.
  }
}

export function readList(key: string, store?: Reader): unknown[] {
  try {
    const list: unknown = JSON.parse(read(key, store) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** What a first-time player starts with: the first preset, waiting for a name. */
export const defaultLook = (): Character => ({ ...CHARACTERS[0], id: 'custom', name: '' });

/** The preset and nickname a returning player had before there was a creator. */
function carriedOver(store?: Reader): Character {
  const picked = CHARACTERS.find((c) => c.id === read(PICKED_BEFORE, store));
  const name = read(NAME, store) ?? picked?.name ?? '';
  return { ...defaultLook(), ...picked, id: 'custom', name: checkName(name) === null ? name : '' };
}

export function loadLook(store?: Reader): Character {
  const look = defaultLook();
  let saved: Partial<Record<keyof Character, unknown>>;
  try {
    const stored = read(CHARACTER, store);
    if (stored === null) return carriedOver(store);
    saved = JSON.parse(stored) ?? {};
  } catch {
    return look;
  }
  // Take only values the creator could have produced.
  for (const part of Object.keys(PALETTES) as (keyof typeof PALETTES)[]) {
    if (PALETTES[part].includes(saved[part] as number)) look[part] = saved[part] as number;
  }
  if (HAIR_STYLES.some((s) => s.id === saved.hairStyle)) look.hairStyle = saved.hairStyle as Character['hairStyle'];
  if (typeof saved.name === 'string' && checkName(saved.name) === null) look.name = saved.name;
  if (saved.heightCm === 175 || saved.heightCm === 180) look.heightCm = saved.heightCm;
  return look;
}

export const saveLook = (look: Character, store?: Writer) => write(CHARACTER, JSON.stringify(look), store);
export const loadMoves = (store?: Reader) => readList(MOVES, store).filter((m): m is string => typeof m === 'string');
export const loadSound = (store?: Reader) => read(SOUND, store) !== 'off';
export const saveSound = (on: boolean, store?: Writer) => write(SOUND, on ? 'on' : 'off', store);
export const loadSide = (store?: Reader) => (read(SIDE, store) === 'right' ? 'right' : 'left');
export const saveSide = (side: 'left' | 'right', store?: Writer) => write(SIDE, side, store);
export const saveMoves = (moves: string[], store?: Writer) => write(MOVES, JSON.stringify(moves), store);
