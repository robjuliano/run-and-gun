import type { CrateState, EnemyState, PlayerState } from '../../types';
import { COMBAT, PLAYER } from '../../config/balance';
import { ENEMIES } from '../../config/enemies';
import { BOSS } from '../../config/enemies/boss';
import type { SimContext } from '../context';

export function damagePlayer(ctx: SimContext, player: PlayerState, baseAmount: number, direction: number): boolean {
  if (!player.alive || player.tentId || player.invulnerable > 0 || ctx.state.status !== 'playing') return false;
  // Depois que o chefão cai, o jogador não pode mais perder a partida.
  if (ctx.state.boss.mode === 'dying' || ctx.state.boss.mode === 'defeated') return false;
  const amount = Math.round(baseAmount * ctx.difficulty.damage);
  const before = player.health;
  player.health = Math.max(0, player.health - amount);
  player.invulnerable = PLAYER.invulnerability;
  player.hurtTimer = PLAYER.hurtDuration;
  player.vx = direction * PLAYER.knockback;
  ctx.emit({ type: 'playerDamaged', playerId: player.id, amount: before - player.health, x: player.x, y: player.y - player.h / 2 });
  const low = player.maxHealth * PLAYER.lowHealthRatio;
  if (player.health === 0) {
    player.alive = false; player.deathTimer = PLAYER.deathDuration;
    ctx.emit({ type: 'playerDied', playerId: player.id });
  } else if (before > low && player.health <= low) {
    ctx.emit({ type: 'lowHealth', playerId: player.id });
  }
  return true;
}

export function healPlayer(player: PlayerState, amount: number): number {
  const healed = Math.min(amount, player.maxHealth - player.health);
  player.health += healed;
  return healed;
}

export function damageEnemy(ctx: SimContext, enemy: EnemyState, amount: number, byPlayerId: string): void {
  if (!enemy.alive) return;
  enemy.health = Math.max(0, enemy.health - amount);
  enemy.hitFlash = 0.1;
  if (enemy.mode === 'patrol') enemy.mode = 'chase';
  if (enemy.health > 0) return;
  enemy.alive = false; enemy.mode = 'dead'; enemy.deathTimer = 0.5; enemy.vx = 0;
  const score = ENEMIES[enemy.kind].score;
  ctx.state.score += score;
  ctx.state.kills += 1;
  ctx.emit({ type: 'enemyKilled', enemyId: enemy.id, kind: enemy.kind, byPlayerId, score, x: enemy.x, y: enemy.y - enemy.h / 2 });
}

export function damageBoss(ctx: SimContext, amount: number): void {
  const boss = ctx.state.boss;
  if (boss.mode === 'dormant' || boss.mode === 'intro' || boss.mode === 'dying' || boss.mode === 'defeated') return;
  boss.health = Math.max(0, boss.health - amount);
  boss.hitFlash = 0.08;
  if (boss.phase === 1 && boss.health <= boss.maxHealth * BOSS.phase2Ratio && boss.health > 0) {
    boss.phase = 2; ctx.emit({ type: 'bossPhase2' });
  }
  if (boss.health === 0) {
    boss.mode = 'dying'; boss.timer = BOSS.deathTime; boss.vx = 0;
    ctx.state.score += BOSS.score;
    for (const p of ctx.state.projectiles) if (p.owner === 'enemy') p.active = false;
    ctx.emit({ type: 'bossDefeated', x: boss.x, y: boss.y - boss.h / 2 });
  }
}

export function damageCrate(ctx: SimContext, crate: CrateState, amount: number): void {
  if (!crate.alive) return;
  crate.health -= amount;
  crate.hitFlash = 0.1;
  if (crate.health > 0) return;
  crate.alive = false;
  ctx.state.score += COMBAT.crateScore;
  ctx.emit({ type: 'crateDestroyed', x: crate.x + crate.w / 2, y: crate.y + crate.h / 2 });
  if (crate.drops) {
    ctx.state.pickups.push({ id: `pickup-${ctx.state.nextId++}`, x: crate.x + crate.w / 2, y: crate.y + crate.h, vy: -140, heal: Math.round(COMBAT.pickupHeal * ctx.difficulty.healing), active: true });
  }
}
