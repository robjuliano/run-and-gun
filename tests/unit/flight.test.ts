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
test('voo: 19 rotas determinísticas, duração, vitória sem mexer no destino e objetos limitados', () => {
  for (let route = 1; route <= 19; route++) {
    const a = new FlightSimulation(`level-${route + 1}`, route, 123), b = new FlightSimulation(a.destination, route, 123);
    for (let i = 0; i < 1860; i++) {
      a.state.invulnerable = b.state.invulnerable = 1; // Isola duração e determinismo das colisões.
      a.step({ ...idle, fire: true }, 1 / 60); b.step({ ...idle, fire: true }, 1 / 60);
    }
    assert.deepEqual(a.state, b.state); assert.equal(a.state.status, 'victory'); assert.equal(a.state.time, FLIGHT.duration);
    assert.equal(a.destination, `level-${route + 1}`); assert.ok(a.state.bullets.length < 60 && a.state.targets.length < 30);
  }
});
