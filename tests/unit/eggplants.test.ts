import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EGGPLANTS, FIXED_STEP } from '../../src/game/config/balance';
import { DIFFICULTIES } from '../../src/game/config/difficulty';
import type { GameEvent } from '../../src/game/events/gameEvents';
import { Simulation } from '../../src/game/systems/simulation';
import { updateEggplants } from '../../src/game/systems/hazards/eggplants';
import { fireProjectile, updateProjectiles } from '../../src/game/systems/combat/projectiles';
import type { EggplantState } from '../../src/game/types';

function setup() {
  const sim = new Simulation(), events: GameEvent[] = [];
  const ctx = { state: sim.state, level: sim.level, difficulty: DIFFICULTIES.normal, solids: sim.level.solids, emit: (e: GameEvent) => events.push(e) };
  const p = sim.state.players[0]!;
  const eggplant: EggplantState = { id: 'eggplant', x: p.x, y: -10, w: EGGPLANTS.width, h: EGGPLANTS.height, vy: 0,
    groundY: p.y, health: EGGPLANTS.health, phase: 'falling', timer: 0, hitFlash: 0 };
  return { sim, events, ctx, p, eggplant };
}
test('berinjela avisa antes de cair e a primeira fase tem uma queda', () => {
  const { sim, ctx } = setup(); sim.state.time = EGGPLANTS.firstDrop;
  updateEggplants(ctx, FIXED_STEP); assert.equal(sim.state.eggplants[0]!.phase, 'warning');
  sim.state.time += 500; updateEggplants(ctx, FIXED_STEP); assert.equal(sim.state.eggplantDrops, 1);
});
test('queda e contato no chão causam dano; invulnerabilidade limita dano repetido', () => {
  const { sim, ctx, p, eggplant, events } = setup(); sim.state.eggplants.push(eggplant);
  updateEggplants(ctx, 2); assert.equal(p.health, 70); assert.equal(eggplant.phase, 'landed');
  assert.equal(events.filter((e) => e.type === 'eggplantLanded').length, 1);
  updateEggplants(ctx, FIXED_STEP); assert.equal(p.health, 70);
  p.invulnerable = 0; updateEggplants(ctx, FIXED_STEP); assert.equal(p.health, 40);
});
test('quatro tiros destroem a berinjela no ar antes que atinja o jogador', () => {
  const { sim, ctx, p, eggplant, events } = setup(); eggplant.y = 170; sim.state.eggplants.push(eggplant);
  for (let i = 0; i < 4; i++) {
    fireProjectile(sim.state, { owner: 'player', x: eggplant.x, y: 150, w: 8, h: 3, damage: 10, life: 1 }); updateProjectiles(ctx, FIXED_STEP);
  }
  updateEggplants(ctx, 2); assert.equal(sim.state.eggplants.length, 0); assert.equal(p.health, 100);
  assert.equal(events.filter((e) => e.type === 'eggplantDestroyed').length, 1);
});
test('desviar e se abrigar evitam dano da berinjela', () => {
  for (const shelter of [true, false]) {
    const { sim, ctx, p, eggplant } = setup(); sim.state.eggplants.push(eggplant);
    if (shelter) p.tentId = 'shelter'; else p.x += 100;
    updateEggplants(ctx, 2); assert.equal(p.health, 100);
  }
});
