import { DEFAULT_LEVEL_ID, LEVEL_ORDER, LEVELS } from '../config/levels';
import type { GameState } from '../types';
import { isPerfect, maximumScore } from './scoring';

export const RANKS = [
  { name: 'Iniciante', xp: 0 }, { name: 'Hopefull', xp: 500 }, { name: 'Villan', xp: 1500 },
  { name: 'MEMBER', xp: 2500 }, { name: 'Loyal', xp: 3500 }, { name: 'Schout', xp: 7000 }, { name: 'Master', xp: 12000 },
  { name: 'Power beard', xp: 20000 }, { name: 'BEARD OF MAYHEM', xp: null },
] as const;
export interface Progress { xp: number; completed: string[]; perfect: string[]; best: Record<string, number>; selectedLevel: string }
export interface ProgressReward { xp: number; promoted: boolean; perfect: boolean; rank: string }
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'fire-beard.progress.v1';
export const freshProgress = (): Progress => ({ xp: 0, completed: [], perfect: [], best: {}, selectedLevel: DEFAULT_LEVEL_ID });

export function rankIndex(progress: Progress): number {
  // O último título nunca é liberado apenas por XP, pontos repetidos ou número de vitórias.
  if (LEVEL_ORDER.every((l) => progress.perfect.includes(l.id))) return RANKS.length - 1;
  let index = 0;
  for (let i = 1; i < RANKS.length - 1; i++) if (progress.xp >= RANKS[i]!.xp!) index = i;
  return index;
}

export function isUnlocked(progress: Progress, levelId: string): boolean {
  const index = LEVEL_ORDER.findIndex((l) => l.id === levelId);
  return index === 0 || (index > 0 && progress.completed.includes(LEVEL_ORDER[index - 1]!.id));
}

export function loadProgress(store?: Store): Progress {
  const progress = freshProgress();
  try {
    const data = JSON.parse((store ?? localStorage).getItem(KEY) ?? '{}');
    if (!data || typeof data !== 'object') return progress;
    if (Number.isSafeInteger(data.xp) && data.xp >= 0) progress.xp = data.xp;
    for (const level of LEVEL_ORDER) {
      const score = data.best?.[level.id];
      if (Number.isInteger(score) && score >= 0 && score <= maximumScore(level)) progress.best[level.id] = score;
      if (Array.isArray(data.completed) && data.completed.includes(level.id)) progress.completed.push(level.id);
      if (Array.isArray(data.perfect) && data.perfect.includes(level.id) && progress.completed.includes(level.id) && score === maximumScore(level)) progress.perfect.push(level.id);
    }
    if (typeof data.selectedLevel === 'string' && isUnlocked(progress, data.selectedLevel)) progress.selectedLevel = data.selectedLevel;
  } catch { /* sem armazenamento, começa do início */ }
  return progress;
}

export class Progression {
  readonly data: Progress;
  private recorded = new WeakSet<GameState>();
  constructor(private store?: Store) { this.data = loadProgress(store); }
  private save(): void { try { (this.store ?? localStorage).setItem(KEY, JSON.stringify(this.data)); } catch { /* mantém na sessão */ } }
  select(levelId: string): boolean {
    if (!isUnlocked(this.data, levelId)) return false;
    this.data.selectedLevel = levelId; this.save(); return true;
  }
  record(state: GameState): ProgressReward | null {
    const level = LEVELS[state.levelId];
    if (!level || state.status === 'playing' || this.recorded.has(state)) return null;
    this.recorded.add(state);
    const before = rankIndex(this.data), perfect = isPerfect(state, level);
    const xp = Math.floor(Math.max(0, Math.min(state.score, maximumScore(level))) / 10) + (state.status === 'victory' ? 200 : 0);
    this.data.xp = Math.min(Number.MAX_SAFE_INTEGER, this.data.xp + xp);
    this.data.best[level.id] = Math.max(this.data.best[level.id] ?? 0, Math.min(state.score, maximumScore(level)));
    if (state.status === 'victory' && !this.data.completed.includes(level.id)) this.data.completed.push(level.id);
    if (perfect && !this.data.perfect.includes(level.id)) this.data.perfect.push(level.id);
    this.save();
    const after = rankIndex(this.data);
    return { xp, perfect, promoted: after > before, rank: RANKS[after]!.name };
  }
}
