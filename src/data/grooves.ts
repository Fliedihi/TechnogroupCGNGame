export type Groove = {
  bpm: number;
  /** When to tap, in beats after the count-in. Gaps are rests, halves are quick doubles. */
  notes: number[];
  /** Bass notes in Hz, one per off-beat, repeating. */
  bass: number[];
  /** A hi-hat on the off-beats. */
  hats: boolean;
};

export const GROOVES: Record<string, Groove> = {
  odonien: { bpm: 90, notes: [0, 1, 2, 3.5, 4, 5, 6, 7.5, 8, 9, 10, 11.5, 12, 13, 14, 15], bass: [55, 55, 65, 49], hats: false },
  fi: { bpm: 100, notes: [0, 1, 2, 2.5, 3, 4, 5, 5.5, 6, 8, 9, 10, 10.5, 11, 12, 13], bass: [62, 73, 62, 55], hats: true },
  zimmermanns: { bpm: 94, notes: [0, 2, 3, 4, 6, 7, 8, 8.5, 9, 10, 12, 13, 14, 14.5, 15, 16], bass: [49, 49, 58, 58], hats: true },
  redcat: { bpm: 86, notes: [0, 1.5, 3, 4, 5.5, 7, 8, 9.5, 11, 12, 13, 13.5, 14, 15.5, 16, 17], bass: [65, 82, 73, 55], hats: false },
  schrotty: { bpm: 104, notes: [0, 1, 1.5, 2, 4, 5, 5.5, 6, 8, 9, 9.5, 10, 12, 13, 14, 15], bass: [41, 41, 41, 55], hats: true },
  bootshaus: { bpm: 106, notes: [0, 1, 2, 3, 4, 4.5, 5, 5.5, 6, 8, 9, 10, 11, 12, 12.5, 13], bass: [55, 82, 65, 98], hats: true },
  ehrenfeld: { bpm: 96, notes: [0, 1, 2, 3, 4, 5, 6, 6.5, 7, 8, 9, 10, 11, 12, 13, 14], bass: [73, 55, 65, 55], hats: false },
  garagen: { bpm: 92, notes: [0, 0.5, 1, 3, 4, 4.5, 5, 7, 8, 9, 11, 11.5, 12, 13, 14, 15], bass: [46, 61, 46, 69], hats: true },
};
