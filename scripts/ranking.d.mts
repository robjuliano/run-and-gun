import type { createRankingCatalog } from '../src/game/config/rankingCatalog';
import type { RunStats } from '../src/game/types';
export type RankingCatalog = ReturnType<typeof createRankingCatalog>;
export interface RankingEntry {
  name: string; character: string; score: number; time: number; won: boolean;
  schema?: 2; runId?: string; levelId?: string; difficulty?: 'easy' | 'normal' | 'hard';
  kills?: number; cratesDestroyed?: number; health?: number; stats?: RunStats; maxScore?: number; perfect?: boolean; xp?: number;
}
export interface SavedEntry extends RankingEntry { at: string; playerId?: string; rank?: string; totalXp?: number }
export interface CampaignRow { id: string; name: string; xp: number; rank: string; completed: string[]; perfect: string[]; totalBestScore: number; levels: SavedEntry[]; at: string }
export interface RankingQuery { view?: 'all' | 'stage' | 'campaign'; levelId?: string; difficulty?: string }
export interface RankingSnapshot {
  top: SavedEntry[]; view?: 'all' | 'stage' | 'campaign'; levelId?: string; difficulty?: string; campaign?: CampaignRow[];
  me?: CampaignRow | null; position?: number | null; submitted?: RankingEntry & { at?: string }; duplicate?: boolean; improved?: boolean;
}
export const KEEP: number;
export const TOP: number;
export function publicPlayerId(token: string): string;
export function validateEntry(body: unknown, catalog?: RankingCatalog): RankingEntry | string;
export function compare(a: SavedEntry, b: SavedEntry): number;
export class Ranking {
  constructor(file: string, catalog?: RankingCatalog);
  load(): Promise<SavedEntry[]>;
  top(limit?: number): Promise<SavedEntry[]>;
  add(entry: RankingEntry, now?: Date): Promise<number | null>;
  isDuplicate(token: string, entry: RankingEntry): Promise<boolean>;
  submit(entry: RankingEntry, token: string, now?: Date): Promise<RankingSnapshot>;
  snapshot(query?: RankingQuery, token?: string): Promise<RankingSnapshot>;
}
export function rateLimiter(seconds?: number): (ip: string, nowMs?: number) => boolean;
