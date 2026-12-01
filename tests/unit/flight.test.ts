import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FlightSimulation, FLIGHT } from '../../src/game/systems/flight';
import type { PlayerCommand } from '../../src/game/types';
const idle: PlayerCommand = { left: false, right: false, jump: false, crouch: false, fire: false, run: false };

test('voo: movimentos nos dois eixos, diagonal normalizada e limites de tela', () => {
  const flight = new FlightSimulation('level-2', 1);
  flight.step({ ...idle, jump: true, left: true }, 0.1);
  assert.ok(flight.state.x < 240 && flight.state.y < 218);
  assert.ok(Math.abs(Math.hypot(flight.state.x - 240, flight.state.y - 218) - 15) < 0.001);
  for (let i = 0; i < 600; i++) flight.step({ ...idle, right: true, crouch: true }, 1 / 60);
  assert.equal(flight.state.x, 462); assert.equal(flight.state.y, 246);
});
test('voo: tiros destroem inimigos e berinjelas; só destruição pontua', () => {
  for (const kind of ['plane', 'eggplant'] as const) {
    const flight = new FlightSimulation('level-2', 1), s = flight.state;
    s.targets.push({ x: s.x, y: 140, hp: 2, kind, phase: 0, fired: true });
    for (let i = 0; i < 30; i++) flight.step({ ...idle, fire: true }, 1 / 60);
    assert.equal(s.kills, 1); assert.equal(s.score, kind === 'plane' ? 100 : 150); assert.equal(s.targets.length, 0);
    assert.equal(s.health, 3);
  }
});
test('voo: dano de tiro e colisão, proteção temporária, derrota e fim imutável', () => {
  const flight = new FlightSimulation('level-2', 1), s = flight.state;
  const collide = () => { s.targets.push({ x: s.x, y: s.y, hp: 2, kind: 'eggplant', phase: 0, fired: true }); flight.step(idle, 1 / 60); };
  collide(); assert.equal(s.health, 2); collide(); assert.equal(s.health, 2);
  s.invulnerable = 0; s.bullets.push({ x: s.x, y: s.y, vx: 0, vy: 0, hostile: true }); flight.step(idle, 1 / 60); assert.equal(s.health, 1);
  s.invulnerable = 0; collide(); assert.equal(s.status, 'defeat'); assert.equal(s.health, 0);
  const before = JSON.stringify(s); flight.step({ ...idle, fire: true }, 1); assert.equal(JSON.stringify(s), before);
});
test('voo: 19 rotas determinísticas; 30 segundos iniciam o chefe e não dão vitória automática', () => {
  for (let route = 1; route <= 19; route++) {
    const a = new FlightSimulation(`level-${route + 1}`, route, 123), b = new FlightSimulation(a.destination, route, 123);
    for (let i = 0; i < 1860; i++) {
      a.state.invulnerable = b.state.invulnerable = 1; // Isola duração e determinismo das colisões.
      a.step({ ...idle, fire: true }, 1 / 60); b.step({ ...idle, fire: true }, 1 / 60);
    }
    assert.deepEqual(a.state, b.state); assert.equal(a.state.status, 'playing'); assert.ok(a.state.boss); assert.ok(a.state.time >= FLIGHT.duration);
    assert.equal(a.destination, `level-${route + 1}`); assert.ok(a.state.bullets.length < 60 && a.state.targets.length < 30);
  }
});

test('voo: coletar o BALM evolui três níveis, mantém melhoria após dano e reinício começa limpo', () => {
  const flight = new FlightSimulation('level-2', 1), s = flight.state;
  for (let level = 1; level <= 4; level++) {
    s.pickups.push({ x: s.x, y: s.y, phase: 0 }); const events = flight.step(idle, 1 / 60);
    assert.ok(events.includes('pickup')); assert.equal(s.weaponLevel, Math.min(level, 3)); assert.equal(s.collected, level);
  }
  assert.equal(s.pickups.length, 0); assert.equal(s.score, 400);
  s.bullets.push({ x: s.x, y: s.y, vx: 0, vy: 0, hostile: true }); flight.step(idle, 1 / 60);
  assert.equal(s.health, 2); assert.equal(s.weaponLevel, 3);
  const fresh = new FlightSimulation('level-2', 1); assert.equal(fresh.state.weaponLevel, 0); assert.equal(fresh.state.collected, 0);
});

test('voo: melhorias aumentam tiros, leque, cadência e dano do plasma', () => {
  for (const [level, count] of [2, 3, 5, 5].entries()) {
    const flight = new FlightSimulation('level-2', 1), s = flight.state;
    for (let i = 0; i < level; i++) { s.pickups.push({ x: s.x, y: s.y, phase: 0 }); flight.step(idle, 1 / 60); }
    flight.step({ ...idle, fire: true }, 1 / 60);
    const bullets = s.bullets.filter((b) => !b.hostile);
    assert.equal(bullets.length, count); assert.ok(bullets.every((b) => b.power === level));
    assert.equal(bullets.some((b) => b.vx < 0) && bullets.some((b) => b.vx > 0), level > 0);
    assert.ok(s.cooldown <= 0.18 - level * 0.019);
    s.bullets = [{ x: s.x, y: 146, vx: 0, vy: -320, hostile: false, power: level }];
    s.targets.push({ x: s.x, y: 140, hp: 2, kind: 'plane', phase: 0, fired: true });
    flight.step(idle, 1 / 60); assert.equal(s.kills, level === 3 ? 1 : 0);
  }
});

test('voo: chefe entra protegido, anuncia ataques, causa dano e só libera pouso depois de ser destruído', () => {
  const flight = new FlightSimulation('level-2', 1), s = flight.state;
  s.time = FLIGHT.duration; s.spawnAt = 999; flight.step(idle, 1 / 60);
  const boss = s.boss!; assert.equal(boss.mode, 'entering'); assert.equal(s.status, 'playing');
  s.bullets.push({ x: boss.x, y: boss.y, vx: 0, vy: 0, hostile: false, power: 3 }); flight.step(idle, 1 / 60);
  assert.equal(boss.hp, boss.maxHp);
  for (let i = 0; i < 150; i++) {
    const x = boss.x; flight.step(idle, 1 / 60); assert.ok(Math.abs(boss.x - x) < 2, 'entrada e combate sem salto de posição');
  }
  assert.equal(boss.mode, 'fighting'); boss.timer = 0.7;
  for (let i = 0; i < 10; i++) flight.step(idle, 1 / 60);
  assert.ok(boss.timer < 0.65 && boss.timer > 0);
  for (let i = 0; i < 40; i++) flight.step(idle, 1 / 60);
  assert.ok(s.bullets.some((b) => b.hostile));
  s.bullets = []; s.x = boss.x; s.y = boss.y; flight.step(idle, 1 / 60); assert.equal(s.health, 2);
  s.y = 218; boss.hp = 2;
  s.bullets.push({ x: boss.x, y: boss.y + 5, vx: 0, vy: -320, hostile: false, power: 3 });
  flight.step(idle, 1 / 60); assert.equal(boss.mode, 'dying'); assert.equal(s.status, 'playing'); assert.equal(s.score, FLIGHT.bossBonus);
  for (let i = 0; i < 100; i++) flight.step({ ...idle, fire: true }, 1 / 60);
  assert.equal(boss.mode, 'defeated'); assert.equal(s.status, 'victory'); assert.equal(s.score, FLIGHT.bossBonus);
});

test('GlueHair: Beard Oil absorve um impacto, expira e não acumula escudos', () => {
  const flight = new FlightSimulation('level-2', 1), s = flight.state;
  const oil = () => { s.pickups.push({ x: s.x, y: s.y, phase: 0, kind: 'oil' }); flight.step(idle, 1 / 60); };
  oil(); oil(); assert.equal(s.shield, 1); assert.equal(s.shieldTimer, 10);
  s.bullets.push({ x: s.x, y: s.y, vx: 0, vy: 0, hostile: true }); flight.step(idle, 1 / 60);
  assert.equal(s.shield, 0); assert.equal(s.health, 3); assert.ok(s.invulnerable > 0);
  s.invulnerable = 0; oil(); s.shieldTimer = 0.01;
  s.bullets.push({ x: s.x, y: s.y, vx: 0, vy: 0, hostile: true }); flight.step(idle, 1 / 60);
  assert.equal(s.shield, 0); assert.equal(s.health, 2);
});

test('GlueHair: After Shave recupera uma vida sem passar do máximo ou melhorar os tiros', () => {
  const flight = new FlightSimulation('level-2', 1), s = flight.state; s.health = 2;
  for (let i = 0; i < 2; i++) { s.pickups.push({ x: s.x, y: s.y, phase: 0, kind: 'aftershave' }); flight.step(idle, 1 / 60); }
  assert.equal(s.health, 3); assert.equal(s.weaponLevel, 0); assert.equal(s.score, 200); assert.ok(s.pickupNotice.includes('Vida cheia'));
});

test('GlueHair: Barley Shampoo limpa apenas tiros inimigos, preservando os tiros e alvos', () => {
  const flight = new FlightSimulation('level-2', 1), s = flight.state;
  s.targets.push({ x: 100, y: 100, hp: 2, phase: 0, kind: 'plane', fired: true });
  s.bullets.push({ x: s.x, y: s.y, vx: 0, vy: 0, hostile: true }, { x: 20, y: 80, vx: 0, vy: -320, hostile: false });
  s.pickups.push({ x: s.x, y: s.y, phase: 0, kind: 'shampoo' }); flight.step(idle, 1 / 60);
  assert.equal(s.health, 3); assert.equal(s.bullets.length, 1); assert.equal(s.bullets[0]!.hostile, false);
  assert.equal(s.targets.length, 1); assert.equal(s.targets[0]!.hp, 2); assert.equal(s.weaponLevel, 0); assert.ok(s.cleanseFlash > 0);
});

test('GlueHair: bônus de apoio continuam depois do plasma, no máximo dois produtos no cenário e reinício limpo', () => {
  const flight = new FlightSimulation('level-2', 1), s = flight.state; s.weaponLevel = 3; s.invulnerable = 1000;
  const seen = new Set<string>();
  for (let i = 0; i < 3600; i++) {
    flight.step(idle, 1 / 60); s.pickups.forEach((p) => seen.add(p.kind!)); assert.ok(s.pickups.length <= 2);
  }
  assert.deepEqual([...seen].sort(), ['aftershave', 'oil', 'shampoo']);
  const fresh = new FlightSimulation('level-2', 1).state;
  assert.equal(fresh.shield, 0); assert.equal(fresh.cleanseFlash, 0); assert.equal(fresh.pickupNotice, '');
});
