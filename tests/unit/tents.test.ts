import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIXED_STEP, TENTS } from '../../src/game/config/balance';
import { DIFFICULTIES } from '../../src/game/config/difficulty';
import type { GameEvent } from '../../src/game/events/gameEvents';
import { Simulation } from '../../src/game/systems/simulation';
import { damageTent, updateTents } from '../../src/game/systems/hazards/tents';
import { NO_COMMAND } from '../../src/game/entities/player/player';
import { damagePlayer } from '../../src/game/systems/combat/damage';
import { fireProjectile, updateProjectiles } from '../../src/game/systems/combat/projectiles';
import type { TentState } from '../../src/game/types';

function setup() {
  const sim = new Simulation({ seed: 42 });
  const events: GameEvent[] = [];
  const ctx = { state: sim.state, level: sim.level, difficulty: DIFFICULTIES.normal, solids: sim.level.solids, emit: (e: GameEvent) => events.push(e) };
  return { sim, events, ctx };
}
const falling = (x: number, y = 180): TentState => ({ id: 'test-tent', x, y, w: TENTS.width, h: TENTS.height,
  vy: 120, groundY: 230, phase: 'falling', timer: 0, hitPlayers: [], health: TENTS.health, hitFlash: 0 });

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
  for (let i = 0; i < (TENTS.landedDuration + 1) / FIXED_STEP; i++) updateTents(ctx, FIXED_STEP);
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

test('E entra uma vez, protege e impede tiros; E ou movimento permite sair', () => {
  const { sim, ctx } = setup(); const p = sim.state.players[0]!;
  const tent = { ...falling(p.x, p.y), phase: 'landed' as const, timer: TENTS.landedDuration };
  sim.state.tents.push(tent);
  const enter = () => sim.step({ [p.id]: { ...NO_COMMAND, interact: true } }, FIXED_STEP);
  assert.equal(enter().filter((e) => e.type === 'tentEntered').length, 1);
  assert.equal(p.tentId, tent.id);
  assert.equal(enter().filter((e) => e.type === 'tentEntered').length, 0, 'segurar E não fica alternando');
  assert.equal(p.tentId, tent.id);
  assert.equal(damagePlayer(ctx, p, 20, 1), false);
  sim.step({ [p.id]: { ...NO_COMMAND, fire: true } }, FIXED_STEP);
  assert.equal(sim.state.projectiles.filter((b) => b.active).length, 0);
  enter(); assert.equal(p.tentId, undefined);
  sim.step({ [p.id]: NO_COMMAND }, FIXED_STEP); enter(); assert.equal(p.tentId, tent.id);
  sim.step({ [p.id]: { ...NO_COMMAND, right: true } }, FIXED_STEP); assert.equal(p.tentId, undefined);
});

test('só entra em barraca pousada, perto e no mesmo chão', () => {
  for (const scenario of ['falling', 'far', 'above']) {
    const { sim } = setup(); const p = sim.state.players[0]!;
    const tent = { ...falling(p.x, p.y), phase: 'landed' as TentState['phase'], timer: TENTS.landedDuration };
    if (scenario === 'falling') tent.phase = 'falling';
    if (scenario === 'far') tent.x += 200;
    if (scenario === 'above') tent.y -= 50;
    sim.state.tents.push(tent);
    sim.step({ [p.id]: { ...NO_COMMAND, interact: true } }, FIXED_STEP);
    assert.equal(p.tentId, undefined, scenario);
  }
});

test('três tiros comuns destroem barraca e libertam ocupante sem somar abate', () => {
  const { sim, ctx, events } = setup(); const p = sim.state.players[0]!;
  const tent = { ...falling(p.x, p.y), phase: 'landed' as const, timer: TENTS.landedDuration };
  sim.state.tents.push(tent); p.tentId = tent.id;
  for (let i = 0; i < 3; i++) {
    fireProjectile(sim.state, { owner: 'player', ownerId: 'player-2', x: tent.x - 30, y: tent.y - 20, w: 8, h: 3, vx: 360, damage: 10, life: 1 });
    updateProjectiles(ctx, FIXED_STEP);
    assert.equal(tent.health, 30 - (i + 1) * 10);
  }
  assert.equal(p.tentId, undefined); assert.ok(p.invulnerable > 0);
  assert.equal(events.filter((e) => e.type === 'tentDestroyed').length, 1);
  damageTent(ctx, tent, 10); assert.equal(events.filter((e) => e.type === 'tentDestroyed').length, 1);
  assert.equal(sim.state.kills, 0); assert.equal(sim.state.score, 0);
  updateTents(ctx, FIXED_STEP); assert.equal(sim.state.tents.length, 0);
});

test('fim do tempo da barraca solta ocupante; tiros inimigos não destroem abrigo', () => {
  const { sim, ctx } = setup(); const p = sim.state.players[0]!;
  const tent = { ...falling(p.x, p.y), phase: 'landed' as const, timer: FIXED_STEP };
  sim.state.tents.push(tent); p.tentId = tent.id;
  fireProjectile(sim.state, { owner: 'enemy', x: tent.x, y: tent.y - 20, w: 8, h: 3, damage: 10, life: 1 });
  updateProjectiles(ctx, FIXED_STEP);
  assert.equal(tent.health, TENTS.health); assert.equal(p.health, p.maxHealth);
  updateTents(ctx, FIXED_STEP); assert.equal(p.tentId, undefined); assert.equal(sim.state.tents.length, 0);
});
