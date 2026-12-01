import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { KEEP, Ranking, rateLimiter, validateEntry, type RankingEntry } from '../../scripts/ranking.mjs';
import { serve } from '../../scripts/serve.mjs';
import { cleanName } from '../../src/game/systems/ranking';
import { loadSettings, saveSettings } from '../../src/game/utils/settings';

const entry = (over: Partial<RankingEntry> = {}): RankingEntry => ({ name: 'Rob', character: 'rob', score: 1000, time: 120, won: false, ...over });

test('ranking: valida e limpa o que o jogo envia', () => {
  assert.deepEqual(validateEntry({ ...entry(), name: '  Rob   da\u0000 Silva <b> ', time: 95.27 }), entry({ name: 'Rob da Silva b', time: 95.3 }));
  for (const bad of [null, { ...entry(), name: '' }, { ...entry(), name: 'x'.repeat(17) }, { ...entry(), character: 'Rob Lindo' },
    { ...entry(), score: 1.5 }, { ...entry(), score: -1 }, { ...entry(), score: 1e9 }, { ...entry(), time: 0 }, { ...entry(), won: 'sim' }]) {
    assert.equal(typeof validateEntry(bad), 'string', JSON.stringify(bad));
  }
});

test('ranking: ordena por pontos, vitória e tempo, guarda no arquivo e limita a quantidade', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ranking-'));
  try {
    const file = join(dir, 'ranking.json');
    const ranking = new Ranking(file);
    assert.equal(await ranking.add(entry({ name: 'A', score: 500 })), 1);
    assert.equal(await ranking.add(entry({ name: 'B', score: 900 })), 1);
    assert.equal(await ranking.add(entry({ name: 'C', score: 900, won: true })), 1);
    assert.equal(await ranking.add(entry({ name: 'D', score: 900, won: true, time: 200 })), 2);
    assert.deepEqual((await ranking.top()).map((e) => e.name), ['C', 'D', 'B', 'A']);
    // Outro processo lendo o mesmo arquivo vê a mesma ordem.
    assert.deepEqual((await new Ranking(file).top()).map((e) => e.name), ['C', 'D', 'B', 'A']);
    for (let i = 0; i < KEEP; i++) await ranking.add(entry({ score: 10_000 }));
    assert.equal(await ranking.add(entry({ name: 'Z', score: 1 })), null);
    assert.equal(JSON.parse(await readFile(file, 'utf8')).legacy.length, KEEP);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('ranking: limita envios por IP', () => {
  const allow = rateLimiter(10);
  assert.equal(allow('1.1.1.1', 0), true);
  assert.equal(allow('1.1.1.1', 5_000), false);
  assert.equal(allow('2.2.2.2', 5_000), true);
  assert.equal(allow('1.1.1.1', 10_000), true);
});

test('ranking: API do servidor', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ranking-api-'));
  process.env.RANKING_FILE = join(dir, 'ranking.json');
  const server = await serve(dir, 0, true);
  try {
    const url = `http://localhost:${(server.address() as AddressInfo).port}/api/ranking`;
    const post = (body: unknown, ip: string) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify(body) });
    assert.deepEqual(await (await fetch(url)).json(), { top: [] });
    const created = await post(entry({ name: 'Babu', score: 4200, won: true }), '10.0.0.1');
    assert.equal(created.status, 201);
    assert.equal((await created.json()).position, 1);
    assert.equal((await post(entry(), '10.0.0.1')).status, 429);
    assert.equal((await post({ ...entry(), score: 'muito' }, '10.0.0.2')).status, 400);
    const { top } = await (await fetch(url)).json();
    assert.equal(top.length, 1);
    assert.equal(top[0].name, 'Babu');
  } finally {
    delete process.env.RANKING_FILE;
    server.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('ranking: nome do jogador é limpo e lembrado nas configurações', () => {
  assert.equal(cleanName('  Babu\u0007  <o brabo>  '), 'Babu o brabo');
  assert.equal(cleanName('x'.repeat(30)).length, 16);
  const data = new Map<string, string>();
  const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  assert.equal(loadSettings(store).playerName, '');
  saveSettings({ ...loadSettings(store), playerName: 'Rob' }, store);
  assert.equal(loadSettings(store).playerName, 'Rob');
  data.set('quebrada.settings.v1', JSON.stringify({ playerName: 'y'.repeat(40) }));
  assert.equal(loadSettings(store).playerName, '');
});
