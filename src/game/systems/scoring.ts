import { COMBAT, SCORING } from '../config/balance';
import { BOSS } from '../config/enemies/boss';
import { ENEMIES } from '../config/enemies';
import type { LevelConfig } from '../config/levels';
import type { DifficultyId, GameState } from '../types';
import { activeSpawns } from './spawning/spawner';

/** Bônus máximo alcançável ao terminar dentro do tempo-alvo, decaindo depois dele. */
export function timeBonus(level: LevelConfig, time: number): number {
  return Math.max(0, SCORING.timeBonusLimit - Math.ceil(Math.max(0, time - (level.parTime ?? 180)))) * SCORING.timeBonusPerSecond;
}

export function maximumScore(level: LevelConfig, difficulty: DifficultyId = 'normal'): number {
  return activeSpawns(level, difficulty).reduce((sum, s) => sum + ENEMIES[s.kind].score, 0) +
    level.crates.length * COMBAT.crateScore + BOSS.score + SCORING.timeBonusLimit * SCORING.timeBonusPerSecond;
}

export function isPerfect(state: GameState, level: LevelConfig): boolean {
  return state.status === 'victory' && state.kills === activeSpawns(level, state.difficulty).length && state.crates.every((c) => !c.alive) &&
    state.time <= (level.parTime ?? 180) && state.score >= maximumScore(level, state.difficulty);
}
