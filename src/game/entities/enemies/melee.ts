import { damagePlayer } from '../../systems/combat/damage';
import { moveBody } from '../../systems/physics';
import { clamp } from '../../utils/math';
import type { EnemyBrain } from './common';

/** Patrulha -> persegue -> prepara o golpe (aviso visual) -> ataca -> recupera. */
export const meleeBrain: EnemyBrain = (ctx, e, cfg, target, dt) => {
  const dx = target ? target.x - e.x : Infinity;
  const dy = target ? target.y - e.y : Infinity;
  const inReach = Math.abs(dx) <= cfg.attackRange && Math.abs(dy) < e.h;
  const speed = ctx.difficulty.enemySpeed;
  if (e.mode === 'patrol') {
    if (Math.abs(dx) <= cfg.detectRange && Math.abs(dy) < 90) e.mode = 'chase';
    if (Math.abs(e.x - e.homeX) > cfg.patrolRadius) e.facing = e.x > e.homeX ? -1 : 1;
    e.vx = e.facing * cfg.speed * speed;
  } else if (e.mode === 'chase') {
    if (!target) { e.mode = 'patrol'; e.homeX = e.x; }
    else {
      if (Math.abs(dx) > 4) e.facing = dx > 0 ? 1 : -1;
      e.vx = Math.abs(dx) > cfg.attackRange * 0.7 ? e.facing * cfg.chaseSpeed * speed : 0;
      if (inReach && e.cooldown <= 0) { e.mode = 'windup'; e.timer = cfg.windup; e.vx = 0; }
    }
  } else if (e.mode === 'windup') {
    e.vx = 0;
    if (e.timer <= 0) {
      if (target && inReach && (Math.abs(dx) < e.w || Math.sign(dx) === e.facing)) damagePlayer(ctx, target, cfg.damage, e.facing);
      e.mode = 'recover'; e.timer = 0.35; e.cooldown = cfg.cooldown / ctx.difficulty.attackRate;
    }
  } else if (e.mode === 'recover') {
    e.vx = 0;
    if (e.timer <= 0) e.mode = 'chase';
  }

  const solids = ctx.solids.concat(ctx.state.crates.filter((c) => c.alive));
  const wasOnGround = e.onGround;
  const { blocked } = moveBody(e, dt, solids, ctx.level.platforms);
  if (blocked && wasOnGround && e.mode === 'chase') e.vy = -cfg.jumpForce;
  else if (blocked && e.mode === 'patrol') e.facing = e.facing === 1 ? -1 : 1;
  // Salta para alcançar um jogador em plataforma.
  if (e.mode === 'chase' && e.onGround && target?.onGround && dy < -30 && Math.abs(dx) < 50 && e.cooldown <= 0) {
    e.vy = -cfg.jumpForce; e.cooldown = cfg.cooldown;
  }
  const section = ctx.level.sections[e.section];
  if (section) e.x = clamp(e.x, section.start + e.w, section.gate - e.w / 2);
};
