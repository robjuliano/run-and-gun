import type { GameState, Projectile } from '../../types';
import { COMBAT } from '../../config/balance';
import { BOSS } from '../../config/enemies/boss';
import { bodyRect, overlaps } from '../../utils/math';
import type { SimContext } from '../context';
import { damageBoss, damageCrate, damageEnemy, damagePlayer } from './damage';
import { damageTent } from '../hazards/tents';
import { damageEggplant } from '../hazards/eggplants';

const blank = (): Projectile => ({ active: false, id: 0, owner: 'player', ownerId: '', kind: 'bullet', x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, gravity: 0, damage: 0, life: 0, targetX: 0 });
export const createPool = (): Projectile[] => Array.from({ length: COMBAT.poolSize }, blank);

/** Reaproveita um projétil inativo; retorna null se o pool estiver cheio. x/y são o centro. */
export function fireProjectile(state: GameState, spec: Partial<Projectile>): Projectile | null {
  const p = state.projectiles.find((q) => !q.active);
  if (!p) return null;
  Object.assign(p, blank(), spec, { active: true, id: state.nextId++ });
  return p;
}

export function updateProjectiles(ctx: SimContext, dt: number): void {
  const { state, solids } = ctx;
  for (const p of state.projectiles) {
    if (!p.active) continue;
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0 || p.x < 0 || p.x > ctx.level.width) { p.active = false; continue; }
    const rect = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };

    if (p.kind === 'bomb') {
      const hitGround = p.vy > 0 && solids.some((s) => overlaps(rect, s));
      const hitPlayer = state.players.some((pl) => pl.alive && overlaps(rect, bodyRect(pl)));
      if (hitGround || hitPlayer) explodeBomb(ctx, p);
      continue;
    }

    const crate = state.crates.find((c) => c.alive && overlaps(rect, c));
    if (crate) {
      if (p.owner === 'player') { state.stats.hits++; damageCrate(ctx, crate, p.damage); }
      stop(ctx, p); continue;
    }
    if (solids.some((s) => overlaps(rect, s))) { stop(ctx, p); continue; }

    const eggplant = state.eggplants.find((e) => e.health > 0 && e.phase !== 'warning' && overlaps(rect, { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h }));
    if (eggplant) { if (p.owner === 'player') { state.stats.hits++; damageEggplant(ctx, eggplant, p.damage); } stop(ctx, p); continue; }

    const tent = state.tents.find((t) => t.phase === 'landed' && t.health > 0 && overlaps(rect, { x: t.x - t.w / 2, y: t.y - t.h, w: t.w, h: t.h }));
    if (tent) {
      if (p.owner === 'player') { state.stats.hits++; damageTent(ctx, tent, p.damage); }
      stop(ctx, p); continue;
    }

    if (p.owner === 'player') {
      const enemy = state.enemies.find((e) => e.alive && overlaps(rect, bodyRect(e)));
      if (enemy) { state.stats.hits++; damageEnemy(ctx, enemy, p.damage, p.ownerId); stop(ctx, p); continue; }
      const boss = state.boss;
      if (boss.mode !== 'dormant' && boss.mode !== 'defeated' && overlaps(rect, bodyRect(boss))) {
        const before = boss.health; damageBoss(ctx, p.damage); if (boss.health < before) state.stats.hits++; stop(ctx, p);
      }
    } else {
      const player = state.players.find((pl) => pl.alive && overlaps(rect, bodyRect(pl)));
      if (player) { damagePlayer(ctx, player, p.damage, Math.sign(p.vx) || 1); stop(ctx, p); }
    }
  }
}

function stop(ctx: SimContext, p: Projectile): void {
  p.active = false;
  ctx.emit({ type: 'impact', x: p.x, y: p.y });
}

function explodeBomb(ctx: SimContext, p: Projectile): void {
  p.active = false;
  ctx.emit({ type: 'explosion', x: p.x, y: p.y, size: BOSS.bomb.radius });
  const r = BOSS.bomb.radius;
  const area = { x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 };
  for (const player of ctx.state.players) {
    if (player.alive && overlaps(area, bodyRect(player))) damagePlayer(ctx, player, p.damage, Math.sign(player.x - p.x) || 1);
  }
}
