import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIXED_STEP, TENTS } from '../../src/game/config/balance';
import { DIFFICULTIES } from '../../src/game/config/difficulty';
import type { GameEvent } from '../../src/game/events/gameEvents';
import { Simulation } from '../../src/game/systems/simulation';
import { updateTents } from '../../src/game/systems/hazards/tents';
import type { TentState } from '../../src/game/types';

function setup() {
  const sim = new Simulation({ seed: 42 });
  const events: GameEvent[] = [];
  const ctx = { state: sim.state, level: sim.level, difficulty: DIFFICULTIES.normal, solids: sim.level.solids, emit: (e: GameEvent) => events.push(e) };
  return { sim, events, ctx };
}
const falling = (x: number, y = 180): TentState => ({ id: 'test-tent', x, y, w: TENTS.width, h: TENTS.height,
  vy: 120, groundY: 230, phase: 'falling', timer: 0, hitPlayers: [] });

test('barracas são raras: aviso inicial, intervalo mínimo e limite por partida', () => {
  const { sim, ctx } = setup();
  sim.state.time = TENTS.firstDrop - FIXED_STEP;
  updateTents(ctx, FIXED_STEP); assert.equal(sim.state.tents.length, 0);
  for (let i = 0; i < TENTS.maxDrops; i++) {
    sim.state.time = sim.state.nextTentAt;
    updateTents(ctx, FIXED_STEP);
    assert.equal(sim.state.tentDrops, i + 1);
    assert.equal(sim.state.tents.at(-1)?.phase, 'warning');
    assert.ok(sim.state.nextTentAt - sim.state.time >= TENTS.minInterval);
    assert.ok(sim.state.nextTentAt - sim.state.time <= TENTS.minInterval + TENTS.intervalVariation);
  }
  sim.state.time += 1000; updateTents(ctx, FIXED_STEP);
  assert.equal(sim.state.tentDrops, TENTS.maxDrops);
});

test('queda atinge jogador uma vez; pouso emite um aviso e deixa de causar dano', () => {
  const { sim, events, ctx } = setup();
  const p = sim.state.players[0]!;
  const tent = falling(p.x); sim.state.tents.push(tent);
  for (let i = 0; i < 120; i++) { p.invulnerable = 0; updateTents(ctx, FIXED_STEP); }
  assert.equal(p.health, p.maxHealth - TENTS.damage);
  assert.equal(events.filter((e) => e.type === 'playerDamaged').length, 1);
  assert.equal(events.filter((e) => e.type === 'tentLanded').length, 1);
  assert.equal(tent.phase, 'landed'); assert.equal(tent.y, 230);
  for (let i = 0; i < 400; i++) updateTents(ctx, FIXED_STEP);
  assert.equal(sim.state.tents.length, 0);
});

test('desviar evita dano e invulnerabilidade é respeitada', () => {
  for (const dodge of [false, true]) {
    const { sim, ctx } = setup(); const p = sim.state.players[0]!;
    sim.state.tents.push(falling(p.x));
    if (dodge) p.x += 100; else p.invulnerable = 10;
    for (let i = 0; i < 120; i++) updateTents(ctx, FIXED_STEP);
    assert.equal(p.health, p.maxHealth);
  }
});

test('colisão varrida não atravessa jogador em um passo longo; considera todos os jogadores', () => {
  const { sim, events, ctx } = setup(); const p = sim.state.players[0]!;
  sim.state.players.push({ ...p, id: 'player-2' });
  sim.state.tents.push(falling(p.x, -10));
  updateTents(ctx, 2);
  for (const player of sim.state.players) assert.equal(player.health, player.maxHealth - TENTS.damage);
  assert.equal(events.filter((e) => e.type === 'tentLanded').length, 1);
});

test('barracas pousam em plataformas e não surgem no chefão ou após a partida', () => {
  const { sim, ctx } = setup();
  sim.state.players[0]!.x = 870; sim.state.time = TENTS.firstDrop;
  updateTents(ctx, FIXED_STEP);
  assert.equal(sim.state.tents[0]!.groundY, 180);
  sim.state.time = sim.state.nextTentAt; sim.state.boss.mode = 'rest';
  updateTents(ctx, FIXED_STEP); assert.equal(sim.state.tentDrops, 1);
  sim.state.boss.mode = 'dormant'; sim.state.status = 'victory';
  updateTents(ctx, FIXED_STEP); assert.equal(sim.state.tentDrops, 1);
  const fresh = new Simulation(); assert.equal(fresh.state.tents.length, 0); assert.equal(fresh.state.tentDrops, 0);
});
