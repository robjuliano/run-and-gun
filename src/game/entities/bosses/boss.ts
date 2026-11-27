import type { BossState } from '../../types';
import { BOSS } from '../../config/enemies/boss';
import type { LevelConfig } from '../../config/levels';
import { bodyRect, countdown, overlaps } from '../../utils/math';
import { nextRandom } from '../../utils/rng';
import { fireProjectile } from '../../systems/combat/projectiles';
import { damagePlayer } from '../../systems/combat/damage';
import type { SimContext } from '../../systems/context';
import { nearestPlayer } from '../enemies/common';

export function createBoss(level: LevelConfig, healthScale: number): BossState {
  const health = Math.round(BOSS.health * healthScale);
  return { id: BOSS.id, x: level.arena.bossX, y: level.groundY, w: BOSS.width, h: BOSS.height, vx: 0, vy: 0, onGround: true, health, maxHealth: health, mode: 'dormant', attack: 'volley', timer: 0, shotsLeft: 0, phase: 1, hitFlash: 0, attackCount: 0, dir: -1 };
}

export function updateBoss(ctx: SimContext, dt: number): void {
  const { state, level } = ctx;
  const boss = state.boss;
  if (boss.mode === 'dormant' || boss.mode === 'defeated') return;
  boss.hitFlash = countdown(boss.hitFlash, dt);
  const before = boss.timer;
  boss.timer = countdown(boss.timer, dt);
  const phase = BOSS.phases[boss.phase];

  if (boss.mode === 'dying') {
    if (Math.floor(before * 6) !== Math.floor(boss.timer * 6)) {
      ctx.emit({ type: 'explosion', x: boss.x + (nextRandom(state) - 0.5) * boss.w, y: boss.y - nextRandom(state) * boss.h, size: 14 + nextRandom(state) * 14 });
    }
    if (boss.timer <= 0) boss.mode = 'defeated';
    return;
  }

  const target = nearestPlayer(state.players, boss.x);

  if (boss.mode === 'intro') {
    if (boss.timer <= 0) { boss.mode = 'rest'; boss.timer = phase.rest * 0.6; }
  } else if (boss.mode === 'rest') {
    boss.x += boss.dir * BOSS.moveSpeed * phase.speedScale * ctx.difficulty.enemySpeed * dt;
    if (boss.x <= level.arena.bossMinX) { boss.x = level.arena.bossMinX; boss.dir = 1; }
    if (boss.x >= level.arena.bossMaxX) { boss.x = level.arena.bossMaxX; boss.dir = -1; }
    if (boss.timer <= 0) {
      boss.attack = boss.attackCount % 2 === 0 ? 'volley' : 'mortar';
      boss.attackCount += 1;
      boss.mode = 'telegraph'; boss.timer = phase.telegraph;
    }
  } else if (boss.mode === 'telegraph') {
    if (boss.timer <= 0) {
      boss.mode = 'attack'; boss.timer = 0;
      boss.shotsLeft = boss.attack === 'volley' ? phase.volleyShots : phase.bombs;
    }
  } else if (boss.mode === 'attack' && boss.timer <= 0) {
    if (boss.shotsLeft <= 0) { boss.mode = 'rest'; boss.timer = phase.rest / ctx.difficulty.attackRate; }
    else if (boss.attack === 'volley') {
      // Tiro baixo: pule. Tiro alto: agache.
      const height = nextRandom(state) < 0.5 ? BOSS.orb.lowHeight : BOSS.orb.highHeight;
      const x = boss.x - boss.w / 2 - 4;
      fireProjectile(state, { owner: 'enemy', ownerId: boss.id, kind: 'orb', x, y: boss.y - height, w: BOSS.orb.size, h: 5, vx: -phase.orbSpeed, damage: BOSS.orb.damage, life: 4 });
      ctx.emit({ type: 'enemyShot', x, y: boss.y - height });
      boss.shotsLeft -= 1; boss.timer = phase.volleyGap / ctx.difficulty.attackRate;
    } else {
      const b = BOSS.bomb;
      const aim = (target?.x ?? level.arena.left + 100) + (boss.shotsLeft % 3 - 1) * b.spread * nextRandom(state);
      const targetX = Math.max(level.arena.left + 12, Math.min(aim, boss.x - boss.w / 2 - 8));
      const x = boss.x - 8, y = boss.y - boss.h;
      const t = b.flightTime;
      fireProjectile(state, { owner: 'enemy', ownerId: boss.id, kind: 'bomb', x, y, w: b.size, h: b.size, vx: (targetX - x) / t, vy: (level.groundY - y - 0.5 * b.gravity * t * t) / t, gravity: b.gravity, damage: b.damage, life: 4, targetX });
      ctx.emit({ type: 'enemyShot', x, y });
      boss.shotsLeft -= 1; boss.timer = phase.bombGap / ctx.difficulty.attackRate;
    }
  }

  for (const p of state.players) {
    if (p.alive && overlaps(bodyRect(p), bodyRect(boss))) damagePlayer(ctx, p, BOSS.contactDamage, -1);
  }
}
