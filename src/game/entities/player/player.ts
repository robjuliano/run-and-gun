import type { PlayerCommand, PlayerState, Rect } from '../../types';
import type { CharacterConfig } from '../../config/characters';
import { COMBAT, PLAYER } from '../../config/balance';
import { bodyRect, clamp, countdown, overlaps } from '../../utils/math';
import { moveBody } from '../../systems/physics';
import { fireProjectile } from '../../systems/combat/projectiles';
import type { SimContext } from '../../systems/context';
import { nearbyTent } from '../../systems/hazards/tents';

export const NO_COMMAND: Readonly<PlayerCommand> = Object.freeze({ left: false, right: false, jump: false, crouch: false, fire: false, run: false });

export function createPlayer(id: string, character: CharacterConfig, x: number, y: number): PlayerState {
  return {
    id, characterId: character.id, x, y, w: PLAYER.width, h: PLAYER.standHeight, vx: 0, vy: 0, onGround: true, facing: 1,
    health: character.maxHealth, maxHealth: character.maxHealth, alive: true,
    invulnerable: 0, hurtTimer: 0, fireTimer: 0, shootAnim: 0, deathTimer: 0,
    crouching: false, running: false, jumpHeld: false, dropTimer: 0, idleTimer: 0,
  };
}

export function updatePlayer(ctx: SimContext, p: PlayerState, character: CharacterConfig, cmd: PlayerCommand, bounds: { min: number; max: number }, dt: number): void {
  p.invulnerable = countdown(p.invulnerable, dt);
  p.hurtTimer = countdown(p.hurtTimer, dt);
  p.fireTimer = countdown(p.fireTimer, dt);
  p.shootAnim = countdown(p.shootAnim, dt);
  p.dropTimer = countdown(p.dropTimer, dt);
  const crates: Rect[] = ctx.state.crates.filter((c) => c.alive);
  const solids = ctx.solids.concat(crates);

  if (!p.alive) {
    p.deathTimer = countdown(p.deathTimer, dt);
    p.vx *= 0.9;
    moveBody(p, dt, solids, ctx.level.platforms);
    return;
  }

  const interactPressed = !!cmd.interact && !p.interactHeld;
  p.interactHeld = !!cmd.interact;
  if (p.tentId) {
    const tent = ctx.state.tents.find((t) => t.id === p.tentId && t.phase === 'landed' && t.health > 0 && t.timer > 0);
    if (!tent || interactPressed || cmd.left || cmd.right || cmd.jump) {
      delete p.tentId; p.invulnerable = Math.max(p.invulnerable, 0.5);
    } else { p.vx = p.vy = 0; p.running = false; p.idleTimer = 0; return; }
  } else if (interactPressed) {
    const tent = nearbyTent(ctx.state, p);
    if (tent) {
      p.tentId = tent.id; p.x = tent.x; p.y = tent.y; p.vx = p.vy = 0; p.running = false; p.idleTimer = 0;
      ctx.emit({ type: 'tentEntered', playerId: p.id, x: tent.x, y: tent.y });
      return;
    }
  }

  const jumpPressed = cmd.jump && !p.jumpHeld;
  p.jumpHeld = cmd.jump;

  // Só levanta se houver espaço acima.
  const wantsCrouch = cmd.crouch && p.onGround;
  if (wantsCrouch) { p.crouching = true; p.h = PLAYER.crouchHeight; }
  else if (p.crouching) {
    const standing = { ...bodyRect(p), y: p.y - PLAYER.standHeight, h: PLAYER.standHeight };
    if (!solids.some((s) => overlaps(standing, s))) { p.crouching = false; p.h = PLAYER.standHeight; }
  }

  const direction = (cmd.right ? 1 : 0) - (cmd.left ? 1 : 0);
  if (direction !== 0) p.facing = direction as 1 | -1;
  p.running = cmd.run && direction !== 0 && !p.crouching;
  if (p.hurtTimer <= 0) p.vx = p.crouching ? 0 : direction * (p.running ? character.runSpeed : character.walkSpeed);

  if (jumpPressed && p.onGround) {
    const onPlatform = ctx.level.platforms.some((s) => Math.abs(s.y - p.y) < 0.5 && p.x + p.w / 2 > s.x && p.x - p.w / 2 < s.x + s.w);
    if (p.crouching && onPlatform) { p.dropTimer = PLAYER.dropThroughTime; p.onGround = false; }
    else if (!p.crouching) { p.vy = -character.jumpForce; p.onGround = false; ctx.emit({ type: 'playerJump', playerId: p.id }); }
  }

  moveBody(p, dt, solids, ctx.level.platforms, p.dropTimer > 0);
  const clamped = clamp(p.x, bounds.min + p.w / 2, bounds.max - p.w / 2);
  if (clamped !== p.x) { p.x = clamped; p.vx = 0; }

  if (cmd.fire && p.fireTimer <= 0) {
    p.fireTimer = character.fireCooldown;
    p.shootAnim = 0.16;
    const y = p.y - (p.crouching ? PLAYER.muzzleCrouch : PLAYER.muzzleStand);
    // O projétil nasce no centro do corpo para acertar também alvos sobrepostos.
    const x = p.x;
    fireProjectile(ctx.state, { owner: 'player', ownerId: p.id, kind: 'bullet', x, y, w: COMBAT.bulletWidth, h: COMBAT.bulletHeight, vx: p.facing * COMBAT.playerBulletSpeed, damage: character.damage, life: COMBAT.playerBulletLife });
    ctx.emit({ type: 'playerShot', playerId: p.id, x: p.x + p.facing * PLAYER.muzzleOffsetX, y });
  }

  const idle = direction === 0 && !cmd.jump && !cmd.fire && !cmd.crouch;
  p.idleTimer = idle ? p.idleTimer + dt : 0;
  if (p.idleTimer >= PLAYER.idleSeconds) { p.idleTimer = 0; ctx.emit({ type: 'playerIdle', playerId: p.id }); }
}
