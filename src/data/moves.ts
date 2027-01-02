export type Move = { id: string; name: string; price: number; energy: number; points: number };

/** Harder moves cost more to learn and to dance, and score more. */
export const MOVES: Move[] = [
  { id: 'twostep', name: 'Two-Step', price: 0, energy: 6, points: 10 },
  { id: 'shuffle', name: 'Shuffle', price: 20, energy: 9, points: 18 },
  { id: 'robot', name: 'Robot', price: 45, energy: 12, points: 28 },
  { id: 'kreisel', name: 'Kölner Kreisel', price: 80, energy: 16, points: 40 },
];
