import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIXED_STEP, PLAYER } from '../../src/game/config/balance';
import { ENEMIES } from '../../src/game/config/enemies';
import { LEVEL_1 } from '../../src/game/config/levels/level1';
import { createEnemy } from '../../src/game/entities/enemies';
import { NO_COMMAND } from '../../src/game/entities/player/player';
import { damageBoss, damageEnemy, damagePlayer, healPlayer } from '../../src/game/systems/combat/damage';
import type { SimContext } from '../../src/game/systems/context';
import { Simulation } from '../../src/game/systems/simulation';
import { rightLimit } from '../../src/game/systems/spawning/spawner';
import { DIFFICULTIES } from '../../src/game/config/difficulty';
import type { GameEvent } from '../../src/game/events/gameEvents';
import type { PlayerCommand } from '../../src/game/types';
import { playWithBot } from '../helpers/play';

const run = (sim: Simulation, cmd: Partial<PlayerCommand>, seconds: number) => {
  const events: GameEvent[] = [];
  for (let i = 0; i < Math.round(seconds / FIXED_STEP); i++) events.push(...sim.step({ 'player-1': { ...NO_COMMAND, ...cmd } }, FIXED_STEP));
  return events;
};
const context = (sim: Simulation, events: GameEvent[] = []): SimContext => ({ state: sim.state, level: sim.level, difficulty: DIFFICULTIES.normal, solids: sim.level.solids, emit: (e) => events.push(e) });
const player = (sim: Simulation) => sim.state.players[0]!;

test('partida inicia limpa', () => {
  const sim = new Simulation();
  assert.equal(sim.state.status, 'playing');
  assert.equal(sim.state.score, 0);
  assert.equal(sim.state.enemies.length, 0);
  assert.equal(player(sim).health, 100);
  assert.ok(run(sim, {}, 0.1).some((e) => e.type === 'levelStart'));
});

test('anda e corre mais rápido que anda', () => {
  const a = new Simulation(), b = new Simulation();
  run(a, { right: true }, 1); run(b, { right: true, run: true }, 1);
  assert.ok(player(a).x > 130);
  assert.ok(player(b).x > player(a).x + 40);
  run(a, { left: true }, 5);
  assert.equal(player(a).x, player(a).w / 2, 'não sai pela esquerda');
});

test('salta uma vez por toque e volta ao chão', () => {
  const sim = new Simulation();
  const events = run(sim, { jump: true }, 0.3);
  assert.ok(player(sim).y < LEVEL_1.groundY - 40);
  events.push(...run(sim, { jump: true }, 1.5));
  assert.equal(events.filter((e) => e.type === 'playerJump').length, 1);
  assert.equal(player(sim).y, LEVEL_1.groundY);
});

test('agachar reduz a altura e impede andar', () => {
  const sim = new Simulation();
  run(sim, { crouch: true, right: true }, 0.5);
  assert.equal(player(sim).h, PLAYER.crouchHeight);
  assert.equal(player(sim).x, LEVEL_1.playerStart.x);
  run(sim, {}, 0.1);
  assert.equal(player(sim).h, PLAYER.standHeight);
});

test('cadência limita os disparos e o pool não cresce', () => {
  const sim = new Simulation();
  const shots = run(sim, { fire: true }, 2).filter((e) => e.type === 'playerShot').length;
  assert.ok(shots >= 9 && shots <= 12, String(shots));
  run(sim, { fire: true }, 20);
  assert.equal(sim.state.projectiles.length, 96);
});

test('dano, invulnerabilidade, pouca vida, cura e morte', () => {
  const sim = new Simulation(); const events: GameEvent[] = []; const ctx = context(sim, events); const p = player(sim);
  assert.ok(damagePlayer(ctx, p, 30, 1));
  assert.equal(p.health, 70);
  assert.equal(damagePlayer(ctx, p, 30, 1), false, 'invulnerável');
  run(sim, {}, PLAYER.invulnerability + 0.1);
  damagePlayer(ctx, p, 45, 1);
  assert.ok(events.some((e) => e.type === 'lowHealth'));
  assert.equal(healPlayer(p, 500), 75);
  p.invulnerable = 0; damagePlayer(ctx, p, 999, 1);
  assert.equal(p.alive, false);
  run(sim, {}, 0.5); assert.equal(sim.state.status, 'playing', 'toca a animação de morte antes');
  assert.ok(run(sim, {}, 2).some((e) => e.type === 'defeat'));
  assert.equal(sim.state.status, 'defeat');
});

test('derrotar inimigo soma pontos uma única vez', () => {
  const sim = new Simulation(); const ctx = context(sim);
  const enemy = createEnemy('e1', LEVEL_1.spawns[0]!, 1); sim.state.enemies.push(enemy);
  damageEnemy(ctx, enemy, 10, 'player-1'); assert.ok(enemy.alive);
  damageEnemy(ctx, enemy, 100, 'player-1'); damageEnemy(ctx, enemy, 100, 'player-1');
  assert.equal(sim.state.kills, 1);
  assert.equal(sim.state.score, ENEMIES.melee.score);
});

test('acerta inimigo encostado ou sobreposto', () => {
  const sim = new Simulation();
  const enemy = createEnemy('e1', { ...LEVEL_1.spawns[1]!, x: 61 }, 1); sim.state.enemies.push(enemy);
  run(sim, { fire: true }, 0.5);
  assert.equal(sim.state.kills, 1);
});

test('fase tem 3, 7 e 5 inimigos, ativados por zona', () => {
  assert.deepEqual([0, 1, 2].map((s) => LEVEL_1.spawns.filter((e) => e.section === s).length), [3, 7, 5]);
  assert.equal(new Set(LEVEL_1.spawns.map((s) => s.id)).size, 15);
  const sim = new Simulation();
  player(sim).x = 400; run(sim, {}, FIXED_STEP);
  assert.equal(sim.state.enemies.length, 1);
});

test('portão só abre com a área limpa', () => {
  const sim = new Simulation(); const p = player(sim);
  p.x = 1650; p.invulnerable = 999; run(sim, { right: true }, 3);
  assert.ok(p.x < 1700);
  for (const e of sim.state.enemies) damageEnemy(context(sim), e, 999, p.id);
  assert.ok(run(sim, {}, 0.1).some((e) => e.type === 'gateOpened'));
  assert.equal(rightLimit(sim.state, sim.level), 4300);
});

test('chefão: invulnerável na entrada, fica agressivo a 50% e gera vitória', () => {
  const sim = new Simulation(); const events: GameEvent[] = []; const boss = sim.state.boss;
  boss.mode = 'intro'; damageBoss(context(sim, events), 100); assert.equal(boss.health, boss.maxHealth);
  boss.mode = 'rest'; damageBoss(context(sim, events), boss.maxHealth / 2);
  assert.equal(boss.phase, 2); assert.ok(events.some((e) => e.type === 'bossPhase2'));
  damageBoss(context(sim, events), 9999);
  assert.equal(boss.mode, 'dying');
  assert.ok(run(sim, {}, 3).some((e) => e.type === 'victory'));
  assert.equal(sim.state.status, 'victory');
  const score = sim.state.score; run(sim, { fire: true }, 1); assert.equal(sim.state.score, score);
});

test('a fase completa pode ser vencida só com comandos', () => {
  const sim = new Simulation({ seed: 2 });
  const { events, bossSeconds } = playWithBot(sim);
  assert.equal(sim.state.status, 'victory');
  assert.equal(sim.state.kills, 15);
  assert.ok(bossSeconds >= 30 && bossSeconds <= 60, `chefão: ${bossSeconds}s`);
  assert.ok(sim.state.time >= 100 && sim.state.time <= 180, `fase: ${sim.state.time}s`);
  assert.equal(events.filter((e) => e.type === 'enemyKilled').length, 15);
});

test('estado é serializável e a simulação é determinística', () => {
  const a = new Simulation({ seed: 7 }), b = new Simulation({ seed: 7 });
  playWithBot(a, 40); playWithBot(b, 40);
  assert.deepEqual(a.state, b.state);
  assert.deepEqual(JSON.parse(JSON.stringify(a.state)), a.state);
});

test('reiniciar cria estado independente', () => {
  const first = new Simulation(); playWithBot(first, 20);
  const second = new Simulation();
  assert.equal(second.state.score, 0); assert.equal(second.state.spawned.length, 0);
  assert.ok(second.state.crates.every((c) => c.alive));
});

test('aceita dois jogadores na mesma fase', () => {
  const sim = new Simulation({ players: [{ id: 'player-1', characterId: 'rob' }, { id: 'player-2', characterId: 'bri' }] });
  sim.step({ 'player-2': { ...NO_COMMAND, right: true } }, FIXED_STEP);
  assert.equal(sim.state.players.length, 2);
  assert.ok(sim.state.players[1]!.vx > 0 && sim.state.players[0]!.vx === 0);
});

test('inimigo corpo a corpo acerta jogador sobreposto', () => {
  const sim = new Simulation(); const p = player(sim);
  p.x = 700; p.health = 1;
  run(sim, {}, 6);
  assert.equal(sim.state.status, 'defeat');
});
