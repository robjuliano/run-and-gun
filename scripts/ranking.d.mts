export interface RankingEntry { name: string; character: string; score: number; time: number; won: boolean }
export interface SavedEntry extends RankingEntry { at: string }
export const KEEP: number;
export const TOP: number;
export function validateEntry(body: unknown): RankingEntry | string;
export function compare(a: SavedEntry, b: SavedEntry): number;
export class Ranking {
  constructor(file: string);
  load(): Promise<SavedEntry[]>;
  top(limit?: number): Promise<SavedEntry[]>;
  add(entry: RankingEntry, now?: Date): Promise<number | null>;
}
export function rateLimiter(seconds?: number): (ip: string, nowMs?: number) => boolean;
