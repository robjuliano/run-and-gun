import type { EnemyKind, EnemyState } from '../../types';
import { ENEMIES } from '../../config/enemies';
import type { SpawnPoint } from '../../config/levels/types';
import { countdown } from '../../utils/math';
import type { SimContext } from '../../systems/context';
import { nearestPlayer, type EnemyBrain } from './common';
import { meleeBrain } from './melee';
import { rangedBrain } from './ranged';

/** Registro de comportamentos: um inimigo novo = config + brain + entrada aqui. */
export const BRAINS: Record<EnemyKind, EnemyBrain> = { melee: meleeBrain, ranged: rangedBrain };

export function createEnemy(id: string, spawn: SpawnPoint, healthScale: number): EnemyState {
  const cfg = ENEMIES[spawn.kind];
  const health = Math.round(cfg.health * healthScale);
  return {
    id, spawnId: spawn.id, kind: spawn.kind, section: spawn.section, x: spawn.x, y: spawn.y, w: cfg.width, h: cfg.height,
    vx: 0, vy: 0, onGround: true, facing: -1, health, maxHealth: health, alive: true,
    mode: spawn.kind === 'melee' ? 'patrol' : 'idle', timer: 0, cooldown: 0.7, homeX: spawn.x, hitFlash: 0, deathTimer: 0,
  };
}

export function updateEnemies(ctx: SimContext, dt: number): void {
  for (const e of ctx.state.enemies) {
    e.hitFlash = countdown(e.hitFlash, dt);
    if (!e.alive) { e.deathTimer = countdown(e.deathTimer, dt); continue; }
    e.timer = countdown(e.timer, dt);
    e.cooldown = countdown(e.cooldown, dt);
    BRAINS[e.kind](ctx, e, ENEMIES[e.kind], nearestPlayer(ctx.state.players, e.x), dt);
  }
  ctx.state.enemies = ctx.state.enemies.filter((e) => e.alive || e.deathTimer > 0);
}

