import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { Ranking, validateEntry, type RankingEntry } from '../../scripts/ranking.mjs';
import { serve } from '../../scripts/serve.mjs';
import { createRankingCatalog } from '../../src/game/config/rankingCatalog';
import { LEVEL_ORDER } from '../../src/game/config/levels';
import { Simulation } from '../../src/game/systems/simulation';
import { rankingPayload } from '../../src/game/systems/ranking';
import { playWithBot } from '../helpers/play';

const catalog = createRankingCatalog();
function payload(index = 0, perfect = true) {
  const level = catalog.levels[index]!, rules = level.difficulties.normal!;
  return { schema: 2, runId: randomUUID(), name: 'Rob', character: 'rob', levelId: level.id, difficulty: 'normal',
    time: 120, won: true, kills: rules.enemies, cratesDestroyed: level.crates - (perfect ? 0 : 1), health: 80,
    score: rules.maxScore - (perfect ? 0 : catalog.points.crate),
    stats: { shots: 500, hits: 400, damageTaken: 50, healing: 30, meleeKills: rules.melee, rangedKills: rules.ranged, tentsEntered: 1, tentsDestroyed: 0, eggplantsDestroyed: 0 } };
}
function checked(index = 0, perfect = true): RankingEntry {
  const entry = validateEntry(payload(index, perfect), catalog); assert.notEqual(typeof entry, 'string'); return entry as RankingEntry;
}

test('ranking v2: valida as partidas reais das 20 fases, mesmo após inimigos saírem da memória', () => {
  for (const level of LEVEL_ORDER) {
    const sim = new Simulation({ levelId: level.id, seed: 2 }); playWithBot(sim, 480);
    assert.equal(sim.state.stats.meleeKills + sim.state.stats.rangedKills, sim.state.kills);
    assert.ok(sim.state.stats.hits <= sim.state.stats.shots);
    const body = rankingPayload('Rob', 'rob', sim.state);
    assert.notEqual(typeof validateEntry(body, catalog), 'string', `${level.id}: ${validateEntry(body, catalog)}`);
    assert.equal(rankingPayload('Rob', 'rob', sim.state).runId, body.runId);
  }
});

test('ranking v2: servidor calcula XP e máxima e rejeita dados incompatíveis', () => {
  const body = payload(), result = validateEntry({ ...body, xp: 999999, perfect: false, maxScore: 1 }, catalog) as RankingEntry;
  assert.equal(result.perfect, true); assert.equal(result.maxScore, body.score); assert.equal(result.xp, Math.floor(body.score / 10) + 200);
  const bad = [{ ...body, score: body.score + 1 }, { ...body, health: 81 }, { ...body, levelId: 'level-21' }, { ...body, difficulty: '__proto__' },
    { ...body, character: 'inexistente' }, { ...body, runId: 'x' }, { ...body, kills: body.kills - 1 }, { ...body, cratesDestroyed: 999 },
    { ...body, stats: { ...body.stats, hits: body.stats.shots + 1 } }, { ...body, stats: { ...body.stats, shots: 0, hits: 0 } }];
  for (const item of bad) assert.equal(typeof validateEntry(item, catalog), 'string');
});

test('ranking v2: perfis com o mesmo nome são distintos; melhor por fase, XP sem duplicação e persistência', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ranking-v2-'));
  try {
    const file = join(dir, 'ranking.json'), ranking = new Ranking(file, catalog), tokenA = randomUUID(), tokenB = randomUUID(), entry = checked();
    const first = await ranking.submit(entry, tokenA);
    assert.equal(first.me!.perfect.length, 1); assert.equal(first.me!.xp, entry.xp); assert.equal(first.position, 1);
    assert.equal(JSON.stringify(first).includes(tokenA), false, 'credencial nunca é pública');
    const retry = await ranking.submit(entry, tokenA); assert.equal(retry.duplicate, true); assert.equal(retry.me!.xp, entry.xp);
    await assert.rejects(ranking.submit({ ...entry, name: 'Outro' }, tokenA), /id de partida/);
    const lower = await ranking.submit(checked(0, false), tokenA); assert.equal(lower.improved, false); assert.equal(lower.me!.levels.length, 1); assert.equal(lower.me!.perfect.length, 1);
    await ranking.submit(checked(), tokenB);
    const campaign = await ranking.snapshot({ view: 'campaign' }, tokenA);
    assert.equal(campaign.campaign!.length, 2); assert.notEqual(campaign.campaign![0]!.id, campaign.campaign![1]!.id);
    const stage = await ranking.snapshot({ levelId: 'level-1' }, tokenA); assert.equal(stage.top.length, 2);
    assert.equal((await ranking.snapshot({ levelId: 'level-2' })).top.length, 0);
    assert.deepEqual(await new Ranking(file, catalog).snapshot({ view: 'campaign' }, tokenA), campaign);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('ranking v2: conquista máxima exige as 20 fases perfeitas e campanha prioriza conquistas sobre XP', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ranking-ranks-'));
  try {
    const ranking = new Ranking(join(dir, 'ranking.json'), catalog), player = randomUUID(), farmer = randomUUID();
    for (let i = 0; i < 19; i++) await ranking.submit(checked(i), player);
    assert.notEqual((await ranking.snapshot({ view: 'campaign' }, player)).me!.rank, 'BEARD OF MAYHEM');
    await ranking.submit(checked(19, false), player);
    assert.equal((await ranking.snapshot({ view: 'campaign' }, player)).me!.perfect.length, 19);
    for (let i = 0; i < 25; i++) await ranking.submit(checked(0, false), farmer);
    const before = await ranking.snapshot({ view: 'campaign' }, player);
    assert.equal(before.campaign![0]!.id, before.me!.id);
    await ranking.submit(checked(19), player);
    assert.equal((await ranking.snapshot({ view: 'campaign' }, player)).me!.rank, 'BEARD OF MAYHEM');
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('ranking v2: migra histórico antigo com backup e não inventa fase, XP ou conquistas', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ranking-migrate-'));
  try {
    const file = join(dir, 'ranking.json'), old = [{ name: 'Antigo', character: 'rob', score: 3000, time: 120, won: true, at: '2026-01-01T12:00:00.000Z' }];
    const original = JSON.stringify(old); await writeFile(file, original);
    const ranking = new Ranking(file, catalog);
    assert.deepEqual((await ranking.snapshot({ levelId: 'legacy' })).top, old);
    assert.equal((await ranking.snapshot({ view: 'campaign' })).campaign!.length, 0);
    assert.deepEqual((await ranking.snapshot({ view: 'all' })).top, old);
    await ranking.submit(checked(), randomUUID());
    assert.equal(await readFile(file + '.v1-backup', 'utf8'), original);
    assert.deepEqual((await new Ranking(file, catalog).snapshot({ levelId: 'legacy' })).top, old);
    assert.equal(JSON.parse(await readFile(file, 'utf8')).version, 2);
    const hard = payload(1); hard.difficulty = 'hard';
    const rules = catalog.levels[1]!.difficulties.hard!;
    Object.assign(hard, { kills: rules.enemies, score: rules.maxScore });
    Object.assign(hard.stats, { meleeKills: rules.melee, rangedKills: rules.ranged });
    const hardEntry = validateEntry(hard, catalog); assert.notEqual(typeof hardEntry, 'string');
    await ranking.submit(hardEntry as RankingEntry, randomUUID());
    const all = await ranking.snapshot({ view: 'all' });
    assert.equal(all.top.length, 3);
    assert.deepEqual(all.top.map((r) => r.score), [...all.top.map((r) => r.score)].sort((a, b) => b - a));
    assert.ok(all.top.some((r) => r.difficulty === 'hard'));
    assert.ok(all.top.some((r) => r.name === 'Antigo' && r.levelId === undefined));
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('ranking geral: todos os níveis por XP e BEARD OF MAYHEM em qualquer dificuldade, sem misturar conquistas', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ranking-general-ranks-'));
  try {
    const at = '2026-12-01T12:00:00.000Z', entry = checked();
    const profiles = Object.fromEntries(catalog.ranks.filter((r) => r.xp !== null).map((rank, i) => [randomUUID(), {
      id: `player-${i}`, name: rank.name, xp: rank.xp!, at, seen: {}, levels: { 'level-1:normal': { ...entry, at } },
    }]));
    const file = join(dir, 'ranking.json'); await writeFile(file, JSON.stringify({ version: 2, legacy: [], profiles }));
    const rows = (await new Ranking(file, catalog).snapshot({ view: 'all' })).top;
    for (const rank of catalog.ranks.filter((r) => r.xp !== null)) {
      assert.equal(rows.find((r) => r.name === rank.name)?.rank, rank.name);
      assert.equal(rows.find((r) => r.name === rank.name)?.totalXp, rank.xp);
    }
    const hard: Record<string, RankingEntry & { at: string }> = {}, mixed: Record<string, RankingEntry & { at: string }> = {};
    for (const [i, level] of catalog.levels.entries()) {
      hard[`${level.id}:hard`] = { ...entry, at, levelId: level.id, difficulty: 'hard', perfect: true };
      mixed[`${level.id}:${i % 2 ? 'hard' : 'normal'}`] = { ...entry, at, levelId: level.id, difficulty: i % 2 ? 'hard' : 'normal', perfect: true };
    }
    const champion = randomUUID(), mixture = randomUUID();
    await writeFile(file, JSON.stringify({ version: 2, legacy: [], profiles: {
      [champion]: { id: 'champion', name: 'Campeão', xp: 50000, at, seen: {}, levels: hard },
      [mixture]: { id: 'mixture', name: 'Misturado', xp: 50000, at, seen: {}, levels: mixed },
    } }));
    const ranking = new Ranking(file, catalog);
    assert.equal((await ranking.snapshot({ view: 'all' }, champion)).me!.rank, 'BEARD OF MAYHEM');
    assert.equal((await ranking.snapshot({ view: 'all' }, champion)).me!.perfect.length, 20);
    assert.ok((await ranking.snapshot({ view: 'all' })).top.every((r) => r.playerId !== 'champion' || r.rank === 'BEARD OF MAYHEM'));
    assert.equal((await ranking.snapshot({ view: 'all' }, mixture)).me!.rank, 'Power beard');
    assert.equal((await ranking.snapshot({ view: 'campaign', difficulty: 'normal' }, champion)).me!.rank, 'Power beard');
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('ranking v2: arquivo corrompido não é substituído por um ranking vazio', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ranking-corrupt-'));
  try {
    const file = join(dir, 'ranking.json'); await writeFile(file, '{corrompido');
    await assert.rejects(new Ranking(file, catalog).submit(checked(), randomUUID()));
    assert.equal(await readFile(file, 'utf8'), '{corrompido');
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('ranking v2: API usa cookie privado, filtros e retry idempotente antes do limite de envios', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ranking-v2-api-'));
  await mkdir(join(dir, 'assets')); await writeFile(join(dir, 'assets', 'ranking-catalog.json'), JSON.stringify(catalog));
  process.env.RANKING_FILE = join(dir, 'ranking.json'); const server = await serve(dir, 0, true);
  try {
    const url = `http://localhost:${(server.address() as AddressInfo).port}/api/ranking`;
    const first = await fetch(url + '?view=stage&levelId=level-1');
    const cookieHeader = first.headers.get('set-cookie')!; assert.ok(cookieHeader.includes('HttpOnly')); assert.ok(cookieHeader.includes('SameSite=Lax'));
    const cookie = cookieHeader.split(';')[0]!, body = payload();
    const post = (value: unknown) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(value) });
    const response = await post(body); assert.equal(response.status, 201); const snapshot = await response.json();
    assert.equal(snapshot.top[0].levelId, 'level-1'); assert.equal(snapshot.me.perfect.length, 1);
    const duplicate = await post(body); assert.equal(duplicate.status, 200); assert.equal((await duplicate.json()).me.xp, snapshot.me.xp);
    assert.equal((await post({ ...body, name: 'Novo' })).status, 409);
    assert.equal((await post(payload(1))).status, 429);
    const campaign = await (await fetch(url + '?view=campaign', { headers: { cookie } })).json(); assert.equal(campaign.campaign[0].id, snapshot.me.id);
    assert.equal((await fetch(url + '?view=stage&levelId=level-99')).status, 400);
    assert.equal((await fetch(url + '?view=stage&levelId=level-1&difficulty=__proto__')).status, 400);
  } finally { delete process.env.RANKING_FILE; await new Promise<void>((resolve) => server.close(() => resolve())); await rm(dir, { recursive: true, force: true }); }
});
