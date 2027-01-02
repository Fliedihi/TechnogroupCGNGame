import { readList, write, type Reader, type Writer } from './storage';

/** One finished night. A shared high score list would send exactly this. */
export type ScoreRecord = { nickname: string; character: string; score: number; date: string; version: string };

const KEY = 'one-night-in-cologne.records';
const KEEP = 5;

export const loadRecords = (store?: Reader): ScoreRecord[] =>
  readList(KEY, store).filter((r): r is ScoreRecord => typeof (r as ScoreRecord)?.score === 'number');

export function addRecord(record: ScoreRecord, store?: Reader & Writer): void {
  const best = [...loadRecords(store), record].sort((a, b) => b.score - a.score).slice(0, KEEP);
  write(KEY, JSON.stringify(best), store);
}

export function renameRecord(record: ScoreRecord, nickname: string, store?: Reader & Writer): void {
  const list = loadRecords(store);
  const mine = list.find((r) => JSON.stringify(r) === JSON.stringify(record));
  if (!mine) return;
  mine.nickname = nickname;
  write(KEY, JSON.stringify(list), store);
}
