import { fireProjectile } from '../../systems/combat/projectiles';
import { moveBody } from '../../systems/physics';
import type { EnemyBrain } from './common';

/** Fica parado, mira no jogador dentro do alcance, avisa e atira em intervalos fixos. */
export const rangedBrain: EnemyBrain = (ctx, e, cfg, target, dt) => {
  const dx = target ? target.x - e.x : Infinity;
  const inRange = !!target && Math.abs(dx) <= cfg.detectRange && Math.abs(target.y - e.y) < 100;
  if (target && e.mode !== 'windup') e.facing = dx >= 0 ? 1 : -1;
  if (e.mode === 'windup') {
    if (e.timer <= 0) {
      const x = e.x + e.facing * (e.w / 2 + 2);
      const y = e.y - cfg.muzzleHeight;
      fireProjectile(ctx.state, { owner: 'enemy', ownerId: e.id, kind: 'orb', x, y, w: 6, h: 4, vx: e.facing * cfg.projectileSpeed * ctx.difficulty.enemySpeed, damage: cfg.damage, life: 2.4 });
      ctx.emit({ type: 'enemyShot', x, y });
      e.mode = 'idle'; e.cooldown = cfg.cooldown / ctx.difficulty.attackRate;
    }
  } else if (inRange && e.cooldown <= 0) { e.mode = 'windup'; e.timer = cfg.windup; }
  e.vx = 0;
  moveBody(e, dt, ctx.solids, ctx.level.platforms);
};
