const CHARACTER = 'one-night-in-cologne.character';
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

export const loadLast = (store?: Reader) => read(CHARACTER, store);
export const saveLast = (id: string, store?: Writer) => write(CHARACTER, id, store);
export const loadName = (store?: Reader) => read(NAME, store);
export const saveName = (name: string, store?: Writer) => write(NAME, name, store);
export const loadMoves = (store?: Reader) => readList(MOVES, store).filter((m): m is string => typeof m === 'string');
export const loadSound = (store?: Reader) => read(SOUND, store) !== 'off';
export const saveSound = (on: boolean, store?: Writer) => write(SOUND, on ? 'on' : 'off', store);
export const loadSide = (store?: Reader) => (read(SIDE, store) === 'right' ? 'right' : 'left');
export const saveSide = (side: 'left' | 'right', store?: Writer) => write(SIDE, side, store);
export const saveMoves = (moves: string[], store?: Writer) => write(MOVES, JSON.stringify(moves), store);
