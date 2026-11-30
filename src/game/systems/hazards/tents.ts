import { TENTS } from '../../config/balance';
import { bodyRect, clamp, overlaps } from '../../utils/math';
import { nextRandom } from '../../utils/rng';
import { damagePlayer } from '../combat/damage';
import type { SimContext } from '../context';
import type { GameState, PlayerState, TentState } from '../../types';

export function nearbyTent(state: GameState, player: PlayerState): TentState | undefined {
  return state.tents.find((t) => t.phase === 'landed' && t.health > 0 && t.timer > 0 &&
    player.onGround && Math.abs(player.y - t.y) < 8 && Math.abs(player.x - t.x) <= t.w / 2 + TENTS.interactRange);
}

export function damageTent(ctx: SimContext, tent: TentState, amount: number): void {
  if (tent.phase !== 'landed' || tent.health <= 0) return;
  tent.health = Math.max(0, tent.health - amount); tent.hitFlash = 0.1;
  if (tent.health === 0) {
    releaseOccupants(ctx.state, tent.id);
    ctx.emit({ type: 'tentDestroyed', x: tent.x, y: tent.y - tent.h / 2 });
  }
}

function releaseOccupants(state: GameState, tentId: string): void {
  for (const player of state.players) if (player.tentId === tentId) { delete player.tentId; player.invulnerable = Math.max(player.invulnerable, 0.5); }
}

/** Poucas quedas por partida, com aviso antes de soltar e dano só durante a queda. */
export function updateTents(ctx: SimContext, dt: number): void {
  const { state, level } = ctx;
  const rules = { ...TENTS, ...level.tents };
  if (state.status !== 'playing') return;
  const target = state.players.find((p) => p.alive);
  if (target && state.boss.mode === 'dormant' && state.tentDrops < rules.maxDrops && state.time >= state.nextTentAt) {
    const x = clamp(target.x + (nextRandom(state) - 0.5) * 80, TENTS.width / 2, level.width - TENTS.width / 2);
    const surfaces = [...level.solids, ...level.platforms].filter((s) => x + TENTS.width / 2 > s.x && x - TENTS.width / 2 < s.x + s.w);
    const groundY = Math.min(level.groundY, ...surfaces.map((s) => s.y));
    state.tents.push({ id: `tent-${state.nextId++}`, x, y: -10, w: TENTS.width, h: TENTS.height, vy: 0, groundY,
      phase: 'warning', timer: TENTS.warningTime, hitPlayers: [], health: TENTS.health, hitFlash: 0 });
    state.tentDrops++;
    state.nextTentAt = state.time + rules.minInterval + nextRandom(state) * rules.intervalVariation;
  }

  for (const tent of state.tents) {
    tent.hitFlash = Math.max(0, tent.hitFlash - dt);
    if (tent.phase === 'warning') {
      tent.timer -= dt;
      if (tent.timer <= 0) tent.phase = 'falling';
      continue;
    }
    if (tent.phase === 'landed') {
      tent.timer -= dt;
      if (tent.timer <= 0 || tent.health <= 0) releaseOccupants(state, tent.id);
      continue;
    }
    const previousY = tent.y;
    tent.vy += TENTS.gravity * dt;
    tent.y = Math.min(tent.groundY, tent.y + tent.vy * dt);
    const swept = { x: tent.x - tent.w / 2, y: previousY - tent.h, w: tent.w, h: tent.y - previousY + tent.h };
    for (const player of state.players) {
      if (!player.alive || tent.hitPlayers.includes(player.id) || !overlaps(swept, bodyRect(player))) continue;
      tent.hitPlayers.push(player.id);
      damagePlayer(ctx, player, TENTS.damage, player.x < tent.x ? -1 : 1);
    }
    if (tent.y >= tent.groundY) {
      tent.phase = 'landed'; tent.vy = 0; tent.timer = TENTS.landedDuration;
      ctx.emit({ type: 'tentLanded', x: tent.x, y: tent.y });
    }
  }
  state.tents = state.tents.filter((t) => t.health > 0 && (t.phase !== 'landed' || t.timer > 0));
}
