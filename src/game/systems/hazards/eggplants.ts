import { EGGPLANTS } from '../../config/balance';
import { LEVEL_ORDER } from '../../config/levels';
import type { EggplantState } from '../../types';
import { bodyRect, clamp, overlaps } from '../../utils/math';
import { nextRandom } from '../../utils/rng';
import { damagePlayer } from '../combat/damage';
import type { SimContext } from '../context';

export function damageEggplant(ctx: SimContext, eggplant: EggplantState, amount: number): void {
  if (eggplant.health <= 0 || eggplant.phase === 'warning') return;
  eggplant.health = Math.max(0, eggplant.health - amount); eggplant.hitFlash = 0.1;
  if (eggplant.health === 0) ctx.emit({ type: 'eggplantDestroyed', x: eggplant.x, y: eggplant.y - eggplant.h / 2 });
}

export function updateEggplants(ctx: SimContext, dt: number): void {
  const { state, level } = ctx;
  if (state.status !== 'playing') return;
  const stage = Math.max(0, LEVEL_ORDER.indexOf(level)), maxDrops = 1 + Math.floor(stage / 4);
  const target = state.players.find((p) => p.alive);
  if (target && state.boss.mode === 'dormant' && state.eggplantDrops < maxDrops && state.time >= state.nextEggplantAt) {
    const x = clamp(target.x + (nextRandom(state) - .5) * 100, EGGPLANTS.width / 2, level.width - EGGPLANTS.width / 2);
    const groundY = Math.min(level.groundY, ...[...level.solids, ...level.platforms].filter((s) => x + EGGPLANTS.width / 2 > s.x && x - EGGPLANTS.width / 2 < s.x + s.w).map((s) => s.y));
    state.eggplants.push({ id: `eggplant-${state.nextId++}`, x, y: -10, w: EGGPLANTS.width, h: EGGPLANTS.height, groundY, vy: 0,
      health: EGGPLANTS.health, hitFlash: 0, phase: 'warning', timer: EGGPLANTS.warningTime });
    state.eggplantDrops++; state.nextEggplantAt = state.time + EGGPLANTS.interval + nextRandom(state) * 15;
  }
  for (const eggplant of state.eggplants) {
    if (eggplant.health <= 0) continue;
    eggplant.hitFlash = Math.max(0, eggplant.hitFlash - dt);
    if (eggplant.phase === 'warning') { eggplant.timer -= dt; if (eggplant.timer <= 0) eggplant.phase = 'falling'; continue; }
    const previousY = eggplant.y;
    if (eggplant.phase === 'falling') {
      eggplant.vy = Math.min(EGGPLANTS.maxFall, eggplant.vy + EGGPLANTS.gravity * dt); eggplant.y = Math.min(eggplant.groundY, eggplant.y + eggplant.vy * dt);
      if (eggplant.y >= eggplant.groundY) { eggplant.phase = 'landed'; eggplant.vy = 0; eggplant.timer = EGGPLANTS.landedDuration; ctx.emit({ type: 'eggplantLanded', x: eggplant.x, y: eggplant.y }); }
    } else eggplant.timer -= dt;
    const swept = { x: eggplant.x - eggplant.w / 2, y: previousY - eggplant.h, w: eggplant.w, h: eggplant.y - previousY + eggplant.h };
    for (const player of state.players) if (player.alive && overlaps(swept, bodyRect(player))) damagePlayer(ctx, player, EGGPLANTS.damage, player.x < eggplant.x ? -1 : 1);
  }
  state.eggplants = state.eggplants.filter((e) => e.health > 0 && (e.phase !== 'landed' || e.timer > 0));
}
