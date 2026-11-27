import type { DifficultyId } from '../../types';

export interface DifficultyConfig {
  id: DifficultyId; label: string; available: boolean;
  enemyHealth: number; damage: number; enemySpeed: number; attackRate: number; healing: number;
}

// A quantidade de inimigos é controlada por spawn (campo `onlyOn` na fase).
export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: { id: 'easy', label: 'Fácil', available: false, enemyHealth: 0.8, damage: 0.65, enemySpeed: 0.85, attackRate: 0.8, healing: 1.4 },
  normal: { id: 'normal', label: 'Normal', available: true, enemyHealth: 1, damage: 1, enemySpeed: 1, attackRate: 1, healing: 1 },
  hard: { id: 'hard', label: 'Difícil', available: false, enemyHealth: 1.35, damage: 1.35, enemySpeed: 1.15, attackRate: 1.25, healing: 0.65 },
};
