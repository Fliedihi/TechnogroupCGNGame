// A first line of defence on the phone. A shared high score list must check again on its server.

/** Refused wherever they appear, even inside another word. */
const ANYWHERE = [
  'fuck', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'hitler', 'nazi',
  'arsch', 'wichs', 'hurens', 'fotze', 'schlampe', 'schwuchtel', 'missgeburt', 'spast', 'kanake', 'neger', 'ficker',
  'kokain', 'heroin', 'ecstasy', 'crystalmeth', 'mdma',
];
/** Short words that hide inside honest ones, so only refused as a word of their own. */
const WHOLE = ['ass', 'sex', 'dick', 'cock', 'fick', 'hure', 'penis', 'vagina', 'porn', 'porno', 'rape', 'rapist', 'heil', 'kkk', 'koks', 'speed', 'lsd'];

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '!': 'i', '$': 's' };

const plain = (word: string) => [...word.toLowerCase()].map((c) => LEET[c] ?? c).join('').replace(/[^a-zäöüß]/g, '');
const squeeze = (word: string) => word.replace(/(.)\1+/g, '$1');

function rude(name: string): boolean {
  if (/1488|卐/.test(name)) return true;
  const words = name.split(/[\s_-]+/);
  const joined = plain(words.join('').replace(/\./g, ''));
  // Stretched letters ("fuuuck") are squeezed, on both sides of the comparison.
  const stretched = /(.)\1\1/.test(joined) ? squeeze(joined) : null;
  if (ANYWHERE.some((bad) => joined.includes(bad) || stretched?.includes(squeeze(bad)))) return true;
  // Trailing numbers do not turn a word into another one ("sex69").
  return [name, ...words].some((w) => WHOLE.includes(plain(w)) || WHOLE.includes(plain(w.replace(/\d+$/, ''))));
}

/** Null when the name is fine, otherwise what to tell the player. */
export function checkName(raw: string): string | null {
  const name = raw.trim();
  if (rude(name)) return 'Bitte anderer Name / Please pick another name';
  if (name.length < 2 || name.length > 16) return '2 to 16 letters';
  if (!/^[\p{L}\p{N} _-]+$/u.test(name)) return 'Only letters, numbers, space, - and _';
  return null;
}
