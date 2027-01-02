// A first line of defence on the phone. A shared high score list must check again on its server.
// All lists are written without accents (ä is a, ß is ss), because names are compared that way.

/** Refused as part of any word. Only terms that no honest name contains. */
const INSIDE = [
  'fuck', 'fck', 'fvck', 'phuck', 'motherf', 'bitch', 'cunt', 'nigger', 'nigga', 'nlgger', 'faggot', 'whore', 'asshole',
  'dickhead', 'cocksuck', 'blowjob', 'wanker', 'pussy', 'pornhub', 'analsex', 'sexgott', 'hitler', 'hittler', 'himmler',
  'goebbels', 'auschwitz', 'nsdap', 'neonazi', 'judensau', 'zigeuner', 'arschloch', 'arschgeige', 'wichser', 'wixer',
  'wixxer', 'hurensohn', 'hurenkind', 'nuttensohn', 'fickdich', 'ficken', 'ficker', 'fotze', 'schlampe', 'schwuchtel',
  'missgeburt', 'vergewaltig', 'kanake', 'kanacke', 'scheiss', 'muschi', 'pimmel', 'koksnase', 'cocaine', 'crystalmeth', 'mdma', 'ecstasy',
];
/** Refused at the start of a word ("shithead"), but fine inside one (Harshit). */
const START = ['shit', 'shlt'];
/** Short words that hide inside honest ones, so only refused as a word of their own. */
const WHOLE = [
  'ass', 'arsch', 'arsche', 'sex', 'sexy', 'anal', 'cum', 'dick', 'dicks', 'cock', 'cocks', 'fag', 'fuk', 'twat', 'bastard',
  'retard', 'slut', 'sluts', 'nazi', 'nazis', 'heil', 'siegheil', 'kkk', 'adolf', 'neger', 'spast', 'spasti', 'fick', 'hure',
  'huren', 'nutte', 'nutten', 'kacke', 'schwanz', 'titten', 'pedo', 'porn', 'porno', 'penis', 'vagina', 'rape', 'rapist',
  'kokain', 'heroin', 'koks', 'meth', 'lsd',
];

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g', '!': 'i', '$': 's' };

/** Lower case, no accents, and look-alike digits read as letters. A plain number stays a number. */
function plain(word: string): string {
  if (!/\p{L}/u.test(word)) return word;
  return [...word].map((c) => LEET[c] ?? c).join('').replace(/[^a-z]/g, '');
}

// Each letter may be stretched ("fuuck"), but a double letter must stay at least double, so Niger is not refused.
const stretchy = (term: string) => term.replace(/(.)\1*/g, (run, letter) => `${letter}{${run.length},}`);
const inside = new RegExp(INSIDE.map(stretchy).join('|'));
const start = new RegExp(`^(?:${START.map(stretchy).join('|')})`);
const whole = new RegExp(`^(?:${WHOLE.map(stretchy).join('|')})$`);

function rude(name: string): boolean {
  const flat = name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss');
  if (/1488|卐/.test(flat) || /(ss|ah|hh) ?88/.test(flat)) return true;
  const parts = flat.split(/[^\p{L}\p{N}!$]+/u).filter(Boolean);
  // Letters typed one by one ("f u c k") are read as one word.
  const words: string[] = [];
  let spelled = '';
  for (const part of [...parts, '']) {
    if (part.length === 1) { spelled += part; continue; }
    if (spelled) words.push(spelled);
    spelled = '';
    if (part) words.push(part);
  }
  // Trailing numbers do not turn a word into another one ("sex69").
  const forms = words.flatMap((w) => [plain(w), plain(w.replace(/\d+$/, ''))]);
  return forms.some((w) => inside.test(w) || start.test(w) || whole.test(w)) || plain(parts.join('')) === 'siegheil';
}

/** Null when the name is fine, otherwise what to tell the player. */
export function checkName(raw: string): string | null {
  const name = raw.trim().normalize('NFC');
  if (rude(name)) return 'Bitte anderer Name / Please pick another name';
  if (name.length < 2 || name.length > 16) return '2 bis 16 Zeichen / 2 to 16 characters';
  // Latin letters only, so look-alike letters from other alphabets cannot spell around the list.
  if (!/^[\p{Script=Latin}0-9 _.'’-]+$/u.test(name)) return 'Nur Buchstaben und Zahlen / Letters and numbers only';
  return null;
}
