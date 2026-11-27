import type { SimContext } from '../context';
import { createEnemy } from '../../entities/enemies';
import { BOSS } from '../../config/enemies/boss';
import type { LevelConfig, SpawnPoint } from '../../config/levels/types';
import type { DifficultyId, GameState } from '../../types';

export const activeSpawns = (level: LevelConfig, difficulty: DifficultyId): SpawnPoint[] =>
  level.spawns.filter((s) => !s.onlyOn || s.onlyOn.includes(difficulty));

export function sectionCleared(state: GameState, level: LevelConfig, section: number): boolean {
  const pending = activeSpawns(level, state.difficulty).some((s) => s.section === section && !state.spawned.includes(s.id));
  return !pending && !state.enemies.some((e) => e.section === section && e.alive);
}

/** Limite direito permitido: o primeiro portão ainda fechado. */
export function rightLimit(state: GameState, level: LevelConfig): number {
  const index = level.sections.findIndex((_, i) => !state.openGates.includes(i));
  return index === -1 ? level.width : level.sections[index]!.gate;
}

export function updateSpawning(ctx: SimContext): void {
  const { state, level } = ctx;
  const front = Math.max(...state.players.map((p) => p.x));
  for (const spawn of activeSpawns(level, state.difficulty)) {
    if (state.spawned.includes(spawn.id) || front < spawn.triggerX) continue;
    state.spawned.push(spawn.id);
    const enemy = createEnemy(`enemy-${state.nextId++}`, spawn, ctx.difficulty.enemyHealth);
    state.enemies.push(enemy);
    ctx.emit({ type: 'enemySpawned', enemyId: enemy.id, x: enemy.x, y: enemy.y });
  }
  level.sections.forEach((_, i) => {
    if (state.openGates.includes(i) || (i > 0 && !state.openGates.includes(i - 1))) return;
    if (sectionCleared(state, level, i)) { state.openGates.push(i); ctx.emit({ type: 'gateOpened', section: i }); }
  });
  if (!state.arenaLocked && state.openGates.length === level.sections.length && front >= level.arena.trigger) {
    state.arenaLocked = true;
    state.boss.mode = 'intro'; state.boss.timer = BOSS.introTime;
    ctx.emit({ type: 'bossEncounter' });
  }
}
