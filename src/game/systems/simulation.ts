import type { DifficultyId, GameState, PlayerCommand } from '../types';
import type { GameEvent } from '../events/gameEvents';
import { COMBAT, EGGPLANTS, PHYSICS, TENTS } from '../config/balance';
import { getCharacter, DEFAULT_CHARACTER_ID } from '../config/characters';
import { DIFFICULTIES } from '../config/difficulty';
import { DEFAULT_LEVEL_ID, LEVELS, type LevelConfig } from '../config/levels';
import { createPlayer, NO_COMMAND, updatePlayer } from '../entities/player/player';
import { updateEnemies } from '../entities/enemies';
import { createBoss, updateBoss } from '../entities/bosses/boss';
import { createPool, updateProjectiles } from './combat/projectiles';
import { healPlayer } from './combat/damage';
import { rightLimit, updateSpawning } from './spawning/spawner';
import { bodyRect, countdown, overlaps } from '../utils/math';
import type { SimContext } from './context';
import { updateTents } from './hazards/tents';
import { timeBonus } from './scoring';
import { updateEggplants } from './hazards/eggplants';

export interface MatchOptions { levelId?: string; difficulty?: DifficultyId; players?: { id: string; characterId: string }[]; seed?: number }

/** Núcleo do jogo, sem DOM: recebe comandos por jogador e devolve eventos. */
export class Simulation {
  readonly level: LevelConfig;
  state: GameState;
  private events: GameEvent[] = [];
  private started = false;

  constructor(options: MatchOptions = {}) {
    const difficulty = options.difficulty ?? 'normal';
    this.level = LEVELS[options.levelId ?? DEFAULT_LEVEL_ID]!;
    const roster = options.players ?? [{ id: 'player-1', characterId: DEFAULT_CHARACTER_ID }];
    this.state = {
      levelId: this.level.id, difficulty, status: 'playing', time: 0, tick: 0, score: 0, kills: 0, seed: options.seed ?? 1234, nextId: 1,
      players: roster.map((r, i) => createPlayer(r.id, getCharacter(r.characterId), this.level.playerStart.x + i * 20, this.level.playerStart.y)),
      enemies: [], boss: createBoss(this.level, DIFFICULTIES[difficulty].enemyHealth), projectiles: createPool(),
      crates: this.level.crates.map((c, i) => ({ id: `crate-${i + 1}`, x: c.x, y: c.y - 22, w: 22, h: 22, health: COMBAT.crateHealth, alive: true, drops: c.drops, hitFlash: 0 })),
      pickups: this.level.pickups.map((p, i) => ({ id: `map-pickup-${i + 1}`, x: p.x, y: p.y, vy: 0, heal: Math.round(COMBAT.pickupHeal * DIFFICULTIES[difficulty].healing), active: true })),
      spawned: [], openGates: [], arenaLocked: false,
      tents: [], tentDrops: 0, nextTentAt: this.level.tents?.firstDrop ?? TENTS.firstDrop,
      eggplants: [], eggplantDrops: 0, nextEggplantAt: EGGPLANTS.firstDrop,
      stats: { shots: 0, hits: 0, damageTaken: 0, healing: 0, meleeKills: 0, rangedKills: 0, tentsEntered: 0, tentsDestroyed: 0, eggplantsDestroyed: 0 },
    };
  }

  step(commands: Record<string, PlayerCommand>, dt: number): GameEvent[] {
    this.events = [];
    const state = this.state;
    if (state.status !== 'playing') return this.events;
    const ctx: SimContext = { state, level: this.level, difficulty: DIFFICULTIES[state.difficulty], solids: this.level.solids, emit: (e) => {
      this.events.push(e);
      const stats = state.stats;
      if (e.type === 'playerShot') stats.shots++;
      if (e.type === 'playerDamaged') stats.damageTaken += e.amount;
      if (e.type === 'pickup') stats.healing += e.heal;
      if (e.type === 'enemyKilled') stats[e.kind === 'melee' ? 'meleeKills' : 'rangedKills']++;
      if (e.type === 'tentEntered') stats.tentsEntered++;
      if (e.type === 'tentDestroyed') stats.tentsDestroyed++;
      if (e.type === 'eggplantDestroyed') stats.eggplantsDestroyed++;
    } };
    if (!this.started && state.tick === 0) { this.started = true; for (const p of state.players) ctx.emit({ type: 'levelStart', playerId: p.id }); }
    state.tick += 1;
    state.time += dt;

    const bounds = { min: state.arenaLocked ? this.level.arena.left : 0, max: rightLimit(state, this.level) };
    for (const p of state.players) updatePlayer(ctx, p, getCharacter(p.characterId), commands[p.id] ?? NO_COMMAND, bounds, dt);
    updateSpawning(ctx);
    updateEnemies(ctx, dt);
    updateBoss(ctx, dt);
    updateProjectiles(ctx, dt);
    this.updateItems(ctx, dt);
    updateTents(ctx, dt);
    updateEggplants(ctx, dt);

    if (state.boss.mode === 'defeated') {
      state.status = 'victory';
      state.score += timeBonus(this.level, state.time);
      ctx.emit({ type: 'victory' });
    } else if (state.players.every((p) => !p.alive && p.deathTimer <= 0)) {
      state.status = 'defeat';
      ctx.emit({ type: 'defeat' });
    }
    return this.events;
  }

  private updateItems(ctx: SimContext, dt: number): void {
    for (const crate of ctx.state.crates) crate.hitFlash = countdown(crate.hitFlash, dt);
    for (const item of ctx.state.pickups) {
      if (!item.active) continue;
      if (item.vy !== 0) {
        item.vy += PHYSICS.gravity * dt * 0.6;
        item.y += item.vy * dt;
        const floor = ctx.level.solids.find((s) => item.x >= s.x && item.x <= s.x + s.w && item.y >= s.y && item.y <= s.y + s.h);
        if (item.vy > 0 && floor) { item.y = floor.y; item.vy = 0; }
      }
      const rect = { x: item.x - 7, y: item.y - 14, w: 14, h: 14 };
      // Com vida cheia o item fica no chão para depois.
      const player = ctx.state.players.find((p) => p.alive && p.health < p.maxHealth && overlaps(rect, bodyRect(p)));
      if (player) { item.active = false; ctx.emit({ type: 'pickup', playerId: player.id, heal: healPlayer(player, item.heal), x: item.x, y: item.y - 14 }); }
    }
  }
}
