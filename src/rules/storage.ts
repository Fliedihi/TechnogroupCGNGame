const KEY = 'one-night-in-cologne.character';

// `window.localStorage` itself can throw in private or in-app browsers, so read it inside the try.
export function loadLast(store?: Pick<Storage, 'getItem'>): string | null {
  try {
    return (store ?? window.localStorage).getItem(KEY);
  } catch {
    return null;
  }
}

export function saveLast(id: string, store?: Pick<Storage, 'setItem'>): void {
  try {
    (store ?? window.localStorage).setItem(KEY, id);
  } catch {
    // Not remembering the pick is fine.
  }
}
