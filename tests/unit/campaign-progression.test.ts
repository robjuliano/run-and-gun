import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_ORDER } from '../../src/game/config/levels';
import { Simulation } from '../../src/game/systems/simulation';
import { Progression, RANKS, freshProgress, isUnlocked, loadProgress, rankIndex } from '../../src/game/systems/progression';
import { isPerfect, maximumScore, timeBonus } from '../../src/game/systems/scoring';
import { playWithBot } from '../helpers/play';

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
};
function perfectResult(index: number) {
  const level = LEVEL_ORDER[index]!, sim = new Simulation({ levelId: level.id });
  sim.state.status = 'victory'; sim.state.score = maximumScore(level); sim.state.time = level.parTime ?? 180;
  sim.state.kills = level.spawns.length; sim.state.crates.forEach((c) => { c.alive = false; });
  return sim.state;
}

test('campanha: 20 mapas únicos, cinco cenários, progressão de inimigos e barracas', () => {
  assert.equal(LEVEL_ORDER.length, 20); assert.equal(new Set(LEVEL_ORDER.map((l) => l.id)).size, 20);
  assert.equal(new Set(LEVEL_ORDER.map((l) => l.theme ?? 'city')).size, 5);
  let enemies = 0;
  for (const level of LEVEL_ORDER) {
    assert.ok(level.spawns.length > enemies); enemies = level.spawns.length;
    assert.equal(new Set(level.spawns.map((s) => s.id)).size, level.spawns.length);
    assert.ok(level.sections.every((s, i) => s.start < s.gate && (i === 0 || s.start === level.sections[i - 1]!.gate)));
    assert.ok(level.spawns.every((s) => s.triggerX <= s.x && s.x < level.sections[s.section]!.gate));
    assert.ok(level.arena.left < level.arena.trigger && level.arena.bossMaxX < level.width);
  }
  assert.ok(LEVEL_ORDER[19]!.tents!.maxDrops > LEVEL_ORDER[1]!.tents!.maxDrops);
});

test('todas as 20 fases podem ser vencidas com comandos normais, sem invulnerabilidade extra', () => {
  for (const level of LEVEL_ORDER) {
    const sim = new Simulation({ levelId: level.id, seed: 2 }); playWithBot(sim, 480);
    assert.equal(sim.state.status, 'victory', level.id);
    assert.equal(sim.state.kills, level.spawns.length, level.id);
    assert.ok(sim.state.time < (level.parTime ?? 180), level.id);
    assert.ok(sim.state.score <= maximumScore(level), level.id);
  }
});

test('máxima é alcançável no tempo-alvo; faltando caixa, inimigo ou tempo não é perfeita', () => {
  const level = LEVEL_ORDER[0]!, state = perfectResult(0);
  assert.equal(isPerfect(state, level), true);
  assert.equal(timeBonus(level, 120), timeBonus(level, 180));
  assert.ok(timeBonus(level, 181) < timeBonus(level, 180));
  for (const mutation of [() => { state.crates[0]!.alive = true; }, () => { state.kills--; }, () => { state.time = 181; }, () => { state.score--; }]) {
    const clean = perfectResult(0); Object.assign(state, clean); mutation(); assert.equal(isPerfect(state, level), false);
  }
});

test('progressão: XP uma vez por resultado, desbloqueio, melhor marca e persistência', () => {
  const store = memory(), progression = new Progression(store), state = perfectResult(0);
  assert.equal(progression.select('level-2'), false);
  const reward = progression.record(state)!;
  assert.equal(reward.xp, Math.floor(state.score / 10) + 200); assert.equal(reward.perfect, true);
  const xp = progression.data.xp;
  assert.equal(progression.record(state), null); assert.equal(progression.data.xp, xp);
  assert.equal(progression.select('level-2'), true);
  assert.equal(progression.select('inexistente'), false);
  assert.deepEqual(new Progression(store).data, progression.data);
  const unfinished = new Simulation().state; assert.equal(progression.record(unfinished), null);
});

test('BEARD OF MAYHEM exige máxima nas 20; XP, vitórias e repetir a mesma fase não bastam', () => {
  const progression = new Progression(memory()); progression.data.xp = 999999;
  assert.equal(RANKS[rankIndex(progression.data)]!.name, 'Power beard');
  for (let i = 0; i < 19; i++) progression.record(perfectResult(i));
  assert.equal(RANKS[rankIndex(progression.data)]!.name, 'Power beard');
  progression.record(perfectResult(0)); assert.equal(progression.data.perfect.length, 19);
  const last = perfectResult(19); last.score--; progression.record(last); assert.equal(RANKS[rankIndex(progression.data)]!.name, 'Power beard');
  progression.record(perfectResult(19)); assert.equal(RANKS[rankIndex(progression.data)]!.name, 'BEARD OF MAYHEM');
  assert.equal(progression.data.perfect.length, 20);
});

test('dados antigos, inválidos e listas duplicadas não liberam o nível máximo', () => {
  for (const value of ['null', '{', '{"xp":-1}', '{"perfect":["level-1","level-1"]}']) {
    const store = { getItem: () => value, setItem: () => {} };
    assert.deepEqual(loadProgress(store), freshProgress());
  }
  assert.equal(isUnlocked(freshProgress(), 'level-1'), true);
  assert.equal(isUnlocked(freshProgress(), 'level-20'), false);
});

test('MEMBER ocupa o nível 4, entre Villan e Loyal, sem alterar os demais requisitos', () => {
  assert.deepEqual(RANKS.map((r) => r.name), ['Iniciante', 'Hopefull', 'Villan', 'MEMBER', 'Loyal', 'Schout', 'Master', 'Power beard', 'BEARD OF MAYHEM']);
  const progress = freshProgress();
  for (const [xp, name] of [[2499, 'Villan'], [2500, 'MEMBER'], [3499, 'MEMBER'], [3500, 'Loyal']] as const) {
    progress.xp = xp; assert.equal(RANKS[rankIndex(progress)]!.name, name);
  }
});
