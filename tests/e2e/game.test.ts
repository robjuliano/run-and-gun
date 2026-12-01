import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, readFile, mkdtemp, rm } from 'node:fs/promises';
import { resolve, join, sep } from 'node:path';
import { existsSync } from 'node:fs';
import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright';
import { serve } from '../../scripts/serve.mjs';
import { LEVEL_ORDER } from '../../src/game/config/levels';
import { maximumScore, timeBonus } from '../../src/game/systems/scoring';
import { createRankingCatalog } from '../../src/game/config/rankingCatalog';

let browser: Browser;
let server: Awaited<ReturnType<typeof serve>>;
let base = '';
const errors: string[] = [];
const SHOTS = 'test-results';
let rankingDirectory = '';

before(async () => {
  await mkdir(SHOTS, { recursive: true });
  rankingDirectory = await mkdtemp(join(resolve(SHOTS), 'ranking-'));
  const previousRankingFile = process.env.RANKING_FILE;
  process.env.RANKING_FILE = join(rankingDirectory, 'ranking.json');
  server = await serve('dist', 0, true);
  if (previousRankingFile === undefined) delete process.env.RANKING_FILE; else process.env.RANKING_FILE = previousRankingFile;
  base = `http://localhost:${(server.address() as { port: number }).port}/?debug`;
  const system = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
  browser = await chromium.launch(existsSync(system) ? { executablePath: system } : {});
});
after(async () => {
  await browser?.close(); if (server) await new Promise<void>((done) => server.close(() => done()));
  if (rankingDirectory && resolve(rankingDirectory).startsWith(resolve(SHOTS) + sep)) await rm(rankingDirectory, { recursive: true, force: true });
});

async function open(options: BrowserContextOptions = { viewport: { width: 1280, height: 720 } }, query = ''): Promise<Page> {
  const page = await (await browser.newContext(options)).newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(base + query);
  await page.waitForSelector('body[data-ready]');
  return page;
}
const click = (page: Page, action: string) => page.click(`[data-action="${action}"]`);
const screen = (page: Page, name: string) => page.waitForSelector(`[data-screen="${name}"]`, { timeout: 90_000 });
const player = (page: Page) => page.evaluate(() => ({ ...window.__game!.sim!.state.players[0]! }));
const shot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/${name}.png` });

async function finishRankingRun(page: Page): Promise<void> {
  const level = createRankingCatalog().levels[0]!, rules = level.difficulties.normal!;
  await page.evaluate(({ score, melee, ranged }) => {
    const s = window.__game!.sim!.state; s.time = 120; s.boss.mode = 'defeated'; s.score = score - 2400; s.kills = melee + ranged;
    s.players[0]!.health = 80; s.crates.forEach((c) => { c.alive = false; });
    Object.assign(s.stats, { shots: 500, hits: 400, damageTaken: 50, healing: 30, meleeKills: melee, rangedKills: ranged, tentsEntered: 1, tentsDestroyed: 0, eggplantsDestroyed: 0 });
  }, { score: rules.maxScore, melee: rules.melee, ranged: rules.ranged });
}

async function finishAirBoss(page: Page): Promise<void> {
  await page.evaluate(() => {
    const s = window.__game!.flight!.state; s.time = 29.99; s.invulnerable = 10; s.targets = []; s.bullets = [];
  });
  await page.waitForFunction(() => window.__game!.flight!.state.boss?.mode === 'fighting');
  assert.equal(await page.evaluate(() => window.__game!.scene), 'flight', 'chegar ao chefe não libera o pouso');
  await page.evaluate(() => {
    const s = window.__game!.flight!.state, boss = s.boss!; boss.hp = 2;
    s.bullets.push({ x: boss.x, y: boss.y + 15, vx: 0, vy: -320, hostile: false, power: 3 });
  });
  await screen(page, 'flight-victory');
}

test('ranking: envia fase e estatísticas, campanha com perfil, filtros e detalhes em PT EN ES', async () => {
  const page = await open();
  await click(page, 'ranking'); await screen(page, 'ranking');
  await page.fill('#player-name', 'RankingTester'); await click(page, 'save-name');
  await page.waitForFunction(() => document.querySelector('[data-name-hint]')?.textContent?.includes('RankingTester'));
  await click(page, 'back'); await click(page, 'play');
  const posted = page.waitForResponse((r) => r.url().endsWith('/api/ranking') && r.request().method() === 'POST');
  await finishRankingRun(page); await screen(page, 'victory'); assert.equal((await posted).status(), 201);
  await page.waitForSelector('.ranking-me');
  assert.ok((await page.locator('.ranking-me').textContent())?.includes('845 XP'));
  await click(page, 'menu'); await click(page, 'ranking');
  await page.waitForSelector('[data-ranking-run]');
  assert.equal(await page.locator('[data-ranking-run]').count(), 1);
  assert.equal(await page.locator('[data-ranking-run] [data-player-level]').getAttribute('data-player-level'), 'Hopefull');
  assert.ok((await page.locator('[data-ranking-run] [data-player-level]').textContent())?.includes('Nível: Hopefull'));
  await page.locator('[data-ranking-run] > summary').first().click();
  assert.ok((await page.locator('.match-details').textContent())?.includes('Tiros disparados'));
  assert.ok((await page.locator('.match-details').textContent())?.includes('500'));
  await shot(page, 'ranking-fase-detalhes');
  await click(page, 'ranking-campaign'); await page.waitForSelector('[data-ranking-profile]');
  assert.ok((await page.locator('[data-ranking-profile]').textContent())?.includes('Hopefull'));
  await page.locator('[data-ranking-profile] > summary').first().click();
  await page.locator('.campaign-stage-detail > summary').first().click();
  await shot(page, 'ranking-campanha-detalhes');
  await click(page, 'ranking-stage'); await page.waitForSelector('[data-ranking-run]');
  await page.locator('.ranking-filter-panel > summary').click();
  await page.selectOption('#ranking-level', 'level-2');
  await page.waitForFunction(() => document.querySelector('[data-ranking]')?.textContent?.includes('Seja o primeiro'));
  assert.equal(await page.locator('[data-ranking-run]').count(), 0);
  const legacy = await page.request.post(base.split('?')[0] + 'api/ranking', { headers: { 'x-real-ip': 'ranking-legacy-fixture' }, data: { name: 'Antigo', character: 'rob', score: 3000, time: 120, won: true } });
  assert.equal(legacy.status(), 201);
  await page.selectOption('#ranking-level', 'legacy'); await page.waitForSelector('[data-ranking-run]');
  assert.ok((await page.locator('[data-ranking]').textContent())?.includes('não possuem fase'));
  assert.equal(await page.locator('#ranking-difficulty').isDisabled(), true);
  await click(page, 'ranking-campaign'); await page.waitForSelector('[data-ranking-profile]');
  assert.equal(await page.locator('#ranking-difficulty').isEnabled(), true);
  await click(page, 'ranking-all'); await page.waitForSelector('[data-ranking-run]');
  assert.equal(await page.locator('[data-ranking-run]').count(), 2);
  assert.equal(await page.locator('#ranking-level').count(), 0);
  assert.ok((await page.locator('[data-ranking]').textContent())?.includes('Antigo'));
  assert.equal(await page.locator('[data-ranking-run="legacy"] [data-player-level]').textContent(), 'Nível não registrado');
  for (const language of ['en', 'es'] as const) {
    await click(page, 'back'); await page.selectOption('[data-language]', language); await click(page, 'ranking');
    await page.waitForSelector('[data-ranking-run]');
    await page.locator('[data-ranking-run] > summary').first().click();
    assert.ok((await page.locator('.match-details').first().textContent())?.includes(language === 'en' ? 'Shots fired' : 'Disparos realizados'));
    await shot(page, `ranking-${language}`);
  }
  await page.context().close();
});

test('ranking: falha depois de registrar permite reenvio sem duplicar XP', async () => {
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-real-ip': 'ranking-retry-fixture' } }), page = await context.newPage();
  await page.goto(base); await page.waitForSelector('body[data-ready]');
  await click(page, 'ranking'); await screen(page, 'ranking');
  await page.fill('#player-name', 'RetryTester'); await click(page, 'save-name');
  await click(page, 'back'); await click(page, 'play');
  let first = true;
  let acceptedStatus = 0;
  await page.route('**/api/ranking', async (route) => {
    if (route.request().method() === 'POST' && first) {
      first = false; const response = await route.fetch(); acceptedStatus = response.status();
      await route.fulfill({ status: 503, json: { error: 'resposta perdida' } });
    } else await route.continue();
  });
  await finishRankingRun(page); await screen(page, 'victory');
  await page.waitForSelector('[data-action="retry-ranking"]');
  assert.equal(acceptedStatus, 201);
  await click(page, 'retry-ranking'); await page.waitForSelector('.ranking-me');
  assert.ok((await page.locator('[data-ranking]').textContent())?.includes('O XP não foi duplicado'));
  assert.ok((await page.locator('.ranking-me').textContent())?.includes('845 XP'));
  await context.close();
});

test('ranking: fase e campanha cabem no celular com detalhes acessíveis em EN e ES', async () => {
  for (const [index, viewport] of [{ width: 390, height: 844 }, { width: 844, height: 390 }].entries()) {
    const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, extraHTTPHeaders: { 'x-real-ip': `ranking-mobile-${index}` } });
    const page = await context.newPage();
    await page.goto(base); await page.waitForSelector('body[data-ready]');
    if (await page.locator('#rotate').isVisible()) await page.tap('#rotate-skip');
    await click(page, 'ranking'); await screen(page, 'ranking'); await page.fill('#player-name', `Mobile${index}`); await click(page, 'save-name');
    await click(page, 'back'); await click(page, 'play');
    const posted = page.waitForResponse((r) => r.url().endsWith('/api/ranking') && r.request().method() === 'POST');
    await finishRankingRun(page); await screen(page, 'victory'); assert.equal((await posted).status(), 201); await page.waitForSelector('.ranking-me');
    await click(page, 'menu'); await page.selectOption('[data-language]', index === 0 ? 'en' : 'es');
    await click(page, 'ranking'); await page.waitForSelector('[data-ranking-run]');
    await page.locator('[data-ranking-run] > summary').first().click();
    assert.ok(await page.locator('.ranking-page').evaluate((node) => node.scrollWidth <= node.clientWidth + 1), 'sem rolagem horizontal');
    assert.ok(await page.locator('[data-ranking-run] > summary').first().evaluate((node) => {
      const name = node.children[1]!.getBoundingClientRect(), expand = node.querySelector('.ranking-expand')!.getBoundingClientRect(), field = node.querySelector('.ranking-field')!.getBoundingClientRect();
      return name.right <= expand.left && name.bottom <= field.top;
    }), 'nome, ação e estatísticas não se sobrepõem');
    const back = (await page.locator('[data-action="back"]').boundingBox())!; assert.ok(back.y >= 0 && back.x + back.width <= viewport.width);
    await shot(page, `ranking-mobile-${viewport.width}`);
    await click(page, 'ranking-campaign'); await page.waitForSelector('[data-ranking-profile]');
    await page.locator('[data-ranking-profile] > summary').first().click();
    assert.ok(await page.locator('.ranking-page').evaluate((node) => node.scrollWidth <= node.clientWidth + 1));
    await context.close();
  }
});

test('inicializa e navega pelos menus', async () => {
  const page = await open();
  await screen(page, 'menu'); await shot(page, '01-menu');
  await click(page, 'select'); await screen(page, 'select'); await shot(page, '02-personagens');
  await click(page, 'pick-jaques'); await screen(page, 'select');
  assert.equal(await page.getAttribute('[data-action="pick-jaques"]', 'aria-pressed'), 'true');
  await page.keyboard.press('Escape'); await screen(page, 'menu');
  await click(page, 'settings'); await screen(page, 'settings');
  await page.fill('#music', '20');
  assert.equal(await page.evaluate(() => window.__game!.settings.music), 0.2);
  await shot(page, '03-config');
  assert.equal(await page.evaluate(() => window.__game!.settings.funnyVoice), true);
  await click(page, 'voice-style');
  assert.equal(await page.evaluate(() => window.__game!.settings.funnyVoice), false);
  await click(page, 'voice-style'); await click(page, 'back');
  await click(page, 'controls'); await screen(page, 'controls'); await shot(page, '04-controles'); await click(page, 'back');
  await click(page, 'play');
  assert.equal(await page.evaluate(() => window.__game!.sim!.state.players[0]!.characterId), 'jaques');
  await page.context().close();
});

test('EN e ES: navegação traduzida, idioma persistido, controles e HUD no desktop e celular', async () => {
  const copy = {
    en: { settings: 'Settings', choose: 'Choose your character', stage: 'Neighborhood Center', health: 'HEALTH', fire: 'FIRE', jump: 'JUMP', pause: 'Paused', victory: 'VICTORY!', rank: 'Beginner', lang: 'en-US' },
    es: { settings: 'Configuración', choose: 'Elige tu personaje', stage: 'Centro del barrio', health: 'SALUD', fire: 'FUEGO', jump: 'SALTO', pause: 'Pausa', victory: '¡VICTORIA!', rank: 'Principiante', lang: 'es-ES' },
  };
  for (const language of ['en', 'es'] as const) for (const mobile of [false, true]) {
    const page = await open(mobile ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : undefined);
    await page.addInitScript(() => {
      const labels = new Set<string>();
      (window as unknown as { __drawn: Set<string> }).__drawn = labels;
      const original = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (value, x, y, maxWidth) { labels.add(value); original.call(this, value, x, y, maxWidth ?? 10000); };
    });
    await page.selectOption('[data-language]', language);
    assert.equal(await page.locator('[data-action="settings"]').textContent(), copy[language].settings);
    assert.equal(await page.locator('html').getAttribute('lang'), copy[language].lang);
    await shot(page, `menu-${language}-${mobile ? 'mobile' : 'desktop'}`);
    await page.reload(); await page.waitForSelector('body[data-ready]');
    assert.equal(await page.locator('[data-language]').inputValue(), language);
    await click(page, 'settings'); await screen(page, 'settings');
    assert.equal(await page.locator('#language').inputValue(), language);
    await page.selectOption('#language', 'pt'); await page.selectOption('#language', language);
    assert.equal(await page.locator('[data-screen="settings"] h2').textContent(), copy[language].settings);
    await click(page, 'back'); await click(page, 'select'); await screen(page, 'select');
    assert.equal(await page.locator('#selection-title').textContent(), copy[language].choose);
    const bearded = page.locator('.char').filter({ has: page.locator('[data-action="pick-bearded666"]') });
    assert.equal(await bearded.locator('.quote').textContent(), '“Swing that club, if you know what i mean!”');
    await click(page, 'back'); await click(page, 'campaign'); await screen(page, 'campaign');
    assert.equal(await page.locator('.campaign-card h2').first().textContent(), copy[language].stage);
    assert.equal(await page.locator('.campaign-card').count(), 20);
    await click(page, 'back'); await click(page, 'progress'); await screen(page, 'progress');
    assert.equal(await page.locator('[data-player-rank] h2').textContent(), copy[language].rank);
    assert.ok((await page.locator('.rank-step').last().textContent())?.includes('BEARD OF MAYHEM'));
    await click(page, 'back'); await click(page, 'controls'); await screen(page, 'controls');
    assert.ok((await page.locator('[data-screen="controls"]').textContent())?.includes(copy[language].fire));
    await click(page, 'back');
    await page.evaluate(() => (window as unknown as { __drawn: Set<string> }).__drawn.clear());
    await click(page, 'play'); await page.waitForTimeout(100);
    assert.ok(await page.evaluate((health) => (window as unknown as { __drawn: Set<string> }).__drawn.has(health), copy[language].health));
    assert.equal(await page.locator('[data-btn="fire"]').textContent(), copy[language].fire);
    assert.equal(await page.locator('[data-btn="jump"]').textContent(), copy[language].jump);
    await shot(page, `jogo-${language}-${mobile ? 'mobile' : 'desktop'}`);
    await page.keyboard.press('Escape'); await screen(page, 'pause');
    assert.equal(await page.locator('[data-screen="pause"] h2').textContent(), copy[language].pause);
    await click(page, 'resume');
    await page.evaluate(() => { window.__game!.sim!.state.boss.mode = 'defeated'; });
    await screen(page, 'victory');
    assert.equal(await page.locator('[data-screen="victory"] > h2').textContent(), copy[language].victory);
    const xp = await page.evaluate(() => window.__game!.progression.data.xp);
    await click(page, 'menu'); await page.selectOption('[data-language]', 'pt');
    assert.equal(await page.evaluate(() => window.__game!.progression.data.xp), xp);
    await page.context().close();
  }
});

test('seleção: Voltar e Jogar sempre visíveis; preserva rolagem no desktop e celular', async () => {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }, { width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const page = await open({ viewport });
    await click(page, 'select'); await screen(page, 'select');
    const list = page.locator('.roster-scroll');
    const back = page.locator('[data-action="back"]');
    const play = page.locator('[data-action="play"]');
    const visibleActions = async () => {
      for (const action of [back, play]) {
        const box = (await action.boundingBox())!;
        assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height);
      }
      assert.equal(await page.locator('[data-screen="select"]').evaluate((s) => s.scrollHeight > s.clientHeight), false);
    };
    await visibleActions();
    if (viewport.width >= 1280) {
      if (viewport.width >= 1920) assert.ok(await list.evaluate((s) => s.scrollHeight <= s.clientHeight + 1), 'todos os personagens cabem sem rolar em tela grande');
      const grid = (await page.locator('.roster').boundingBox())!;
      assert.ok(grid.width >= viewport.width * 0.95, 'grade aproveita a largura disponível');
      const card = (await page.locator('.char').first().boundingBox())!;
      assert.ok(card.height < 210, 'cartões não esticam para preencher a altura da tela');
    }
    await list.evaluate((s) => { s.scrollTop = s.scrollHeight; });
    await visibleActions();
    await page.locator('[data-action="pick-sejones"]').scrollIntoViewIfNeeded();
    const before = await list.evaluate((s) => s.scrollTop);
    await click(page, 'pick-sejones');
    const after = await list.evaluate((s) => s.scrollTop);
    assert.ok(Math.abs(after - before) <= 6, `selecionar não muda a posição da lista (${viewport.width}: ${before} → ${after})`);
    assert.equal(await page.locator('.selection-summary').textContent(), 'Selecionado: Serjones');
    assert.equal(await play.textContent(), 'Jogar com Serjones');
    await visibleActions(); await shot(page, `selecao-${viewport.width}x${viewport.height}`);
    await click(page, 'back'); await screen(page, 'menu');
    await click(page, 'select'); await screen(page, 'select');
    await visibleActions();
    await click(page, 'play'); assert.equal((await player(page)).characterId, 'sejones');
    await page.context().close();
  }
});

test('campanha e níveis: bloqueios, próxima fase, máxima, XP e persistência', async () => {
  const page = await open();
  await click(page, 'campaign'); await screen(page, 'campaign');
  assert.equal(await page.locator('.campaign-card').count(), 20);
  assert.equal(await page.locator('[data-action="level-2"]').isDisabled(), true);
  await shot(page, 'campanha-20-fases');
  await click(page, 'level-1');
  await page.evaluate(({ baseScore, kills }) => {
    const s = window.__game!.sim!.state; s.boss.mode = 'defeated'; s.time = 90; s.score = baseScore; s.kills = kills;
    s.crates.forEach((c) => { c.alive = false; });
  }, { baseScore: maximumScore(LEVEL_ORDER[0]!) - timeBonus(LEVEL_ORDER[0]!, 90), kills: LEVEL_ORDER[0]!.spawns.length });
  await screen(page, 'victory');
  assert.ok((await page.locator('[data-player-rank]').textContent())?.includes('PONTUAÇÃO MÁXIMA!'));
  const xp = await page.evaluate(() => window.__game!.progression.data.xp);
  assert.ok(xp > 0);
  await shot(page, 'vitoria-progressao');
  await click(page, 'next-level'); await screen(page, 'flight-intro');
  await click(page, 'launch-flight');
  await page.waitForFunction(() => window.__game!.scene === 'flight');
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(150); await page.keyboard.up('ArrowUp');
  assert.ok(await page.evaluate(() => window.__game!.flight!.state.y < 218));
  await page.keyboard.down('Space'); await page.waitForTimeout(150); await page.keyboard.up('Space');
  assert.ok(await page.evaluate(() => window.__game!.flight!.state.bullets.some((b) => !b.hostile)));
  await shot(page, 'missao-aerea');
  await page.keyboard.press('Escape'); await screen(page, 'pause');
  const flightTime = await page.evaluate(() => window.__game!.flight!.state.time);
  await page.waitForTimeout(100); assert.equal(await page.evaluate(() => window.__game!.flight!.state.time), flightTime);
  await click(page, 'resume');
  await finishAirBoss(page);
  assert.equal(await page.evaluate(() => window.__game!.progression.data.xp), xp);
  await click(page, 'land-flight'); assert.equal(await page.evaluate(() => window.__game!.sim!.level.id), 'level-2');
  await page.keyboard.press('Escape'); await click(page, 'restart');
  assert.equal(await page.evaluate(() => window.__game!.sim!.level.id), 'level-2');
  await page.reload(); await page.waitForSelector('body[data-ready]');
  assert.equal(await page.evaluate(() => window.__game!.progression.data.xp), xp);
  await click(page, 'campaign'); await screen(page, 'campaign');
  assert.equal(await page.locator('[data-action="level-2"]').isDisabled(), false);
  assert.equal(await page.locator('[data-action="level-3"]').isDisabled(), true);
  await click(page, 'back'); await click(page, 'progress'); await screen(page, 'progress');
  assert.equal(await page.locator('.rank-step').count(), 9);
  assert.ok((await page.locator('.rank-step').nth(3).textContent())?.includes('MEMBER'));
  assert.ok((await page.locator('.rank-step').last().textContent())?.includes('Máxima nas 20 fases'));
  await shot(page, 'niveis-jogador');
  await page.context().close();
});

test('cenários distintos e BEARD OF MAYHEM somente após máxima em todas as 20', async () => {
  const page = await open();
  const levels = LEVEL_ORDER.map((l) => ({ id: l.id, score: maximumScore(l) }));
  await page.evaluate((levels) => {
    const g = window.__game!, p = g.progression.data;
    p.xp = 999999; p.completed = levels.slice(0, 19).map((l) => l.id); p.perfect = [...p.completed];
    p.best = Object.fromEntries(levels.slice(0, 19).map((l) => [l.id, l.score]));
    g.open('progress');
  }, levels);
  assert.equal(await page.locator('[data-player-rank] h2').textContent(), 'Power beard');
  for (const id of ['level-2', 'level-3', 'level-4', 'level-5']) {
    await page.evaluate((id) => window.__game!.start(id), id); await page.waitForTimeout(120);
    await shot(page, `cenario-${id}`);
  }
  await page.evaluate(({ score, kills }) => {
    const g = window.__game!; g.start('level-20'); const s = g.sim!.state;
    s.boss.mode = 'defeated'; s.time = 90; s.score = score; s.kills = kills; s.crates.forEach((c) => { c.alive = false; });
  }, { score: maximumScore(LEVEL_ORDER[19]!) - timeBonus(LEVEL_ORDER[19]!, 90), kills: LEVEL_ORDER[19]!.spawns.length });
  await screen(page, 'victory');
  assert.equal(await page.locator('[data-player-rank] h2').textContent(), 'BEARD OF MAYHEM');
  assert.equal(await page.locator('[data-action="next-level"]').count(), 0);
  await page.reload(); await page.waitForSelector('body[data-ready]');
  await click(page, 'progress'); await screen(page, 'progress');
  assert.equal(await page.locator('[data-player-rank] h2').textContent(), 'BEARD OF MAYHEM');
  await shot(page, 'beard-of-mayhem'); await page.context().close();
});

test('missão aérea: derrota, nova tentativa, toque, pausa e pouso sem duplicar progresso', async () => {
  const page = await open({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }, '&touch');
  await page.selectOption('[data-language]', 'en'); await click(page, 'play');
  await finishRankingRun(page); await screen(page, 'victory');
  const xp = await page.evaluate(() => window.__game!.progression.data.xp);
  await click(page, 'next-level'); await screen(page, 'flight-intro');
  assert.ok((await page.locator('.flight-brief').textContent())?.includes('Fly, shoot'));
  await shot(page, 'voo-mobile-instrucoes'); await click(page, 'launch-flight');
  await page.waitForFunction(() => window.__game!.scene === 'flight');
  assert.equal(await page.locator('[data-btn="jump"]').getAttribute('aria-label'), 'Move up');
  assert.equal(await page.locator('[data-btn="interact"]').isVisible(), false);
  for (const button of ['jump', 'right', 'fire']) await page.locator(`[data-btn="${button}"]`).dispatchEvent('pointerdown', { pointerId: 3 + button.length, pointerType: 'touch' });
  await page.waitForTimeout(200);
  for (const button of ['jump', 'right', 'fire']) await page.locator(`[data-btn="${button}"]`).dispatchEvent('pointerup', { pointerId: 3 + button.length, pointerType: 'touch' });
  assert.ok(await page.evaluate(() => { const s = window.__game!.flight!.state; return s.x > 240 && s.y < 218 && s.bullets.length > 0; }));
  await page.locator('#pause-btn').click(); await screen(page, 'pause');
  await click(page, 'restart'); await page.waitForFunction(() => window.__game!.scene === 'flight');
  assert.equal(await page.evaluate(() => window.__game!.flight!.state.health), 3);
  for (let level = 1; level <= 3; level++) {
    await page.evaluate(() => { const s = window.__game!.flight!.state; s.pickups.push({ x: s.x, y: s.y, phase: 0 }); });
    await page.waitForFunction((level) => window.__game!.flight!.state.weaponLevel === level, level);
  }
  assert.equal(await page.evaluate(() => window.__game!.flight!.state.collected), 3);
  await page.locator('[data-btn="fire"]').dispatchEvent('pointerdown', { pointerId: 10, pointerType: 'touch' });
  await page.waitForTimeout(100);
  await page.locator('[data-btn="fire"]').dispatchEvent('pointerup', { pointerId: 10, pointerType: 'touch' });
  assert.ok(await page.evaluate(() => window.__game!.flight!.state.bullets.some((b) => b.power === 3)));
  await page.evaluate(() => { const s = window.__game!.flight!.state; s.pickups.push({ x: s.x, y: s.y, phase: 0, kind: 'oil' }); });
  await page.waitForFunction(() => window.__game!.flight!.state.shield === 1);
  await page.waitForTimeout(100);
  await shot(page, 'voo-escudo-gluehair');
  await page.evaluate(() => { const s = window.__game!.flight!.state; s.bullets.push({ x: s.x, y: s.y, vx: 0, vy: 0, hostile: true }); });
  await page.waitForFunction(() => window.__game!.flight!.state.shield === 0);
  assert.equal(await page.evaluate(() => window.__game!.flight!.state.health), 3);
  await page.evaluate(() => { const s = window.__game!.flight!.state; s.health = 2; s.pickups.push({ x: s.x, y: s.y, phase: 0, kind: 'aftershave' }); });
  await page.waitForFunction(() => window.__game!.flight!.state.health === 3);
  await page.evaluate(() => { const s = window.__game!.flight!.state; s.pickups.push({ x: s.x, y: s.y, phase: 0, kind: 'shampoo' }); });
  await page.waitForFunction(() => window.__game!.flight!.state.cleanseFlash > 0);
  await page.evaluate(() => {
    const s = window.__game!.flight!.state; s.health = 1; s.invulnerable = 0;
    s.targets.push({ x: s.x, y: s.y, hp: 2, kind: 'plane', phase: 0, fired: true });
  });
  await screen(page, 'flight-defeat');
  assert.equal(await page.evaluate(() => window.__game!.progression.data.xp), xp);
  await click(page, 'retry-flight'); await page.waitForFunction(() => window.__game!.scene === 'flight');
  assert.equal(await page.evaluate(() => window.__game!.flight!.state.health), 3);
  assert.equal(await page.evaluate(() => window.__game!.flight!.state.weaponLevel), 0);
  assert.equal(await page.evaluate(() => window.__game!.flight!.state.shield), 0);
  await page.evaluate(() => {
    const s = window.__game!.flight!.state; s.time = 10; s.spawnAt = 50;
    s.pickups.push({ x: 265, y: 145, phase: 0 });
    s.targets.push({ x: 200, y: 60, hp: 2, kind: 'plane', phase: 0, fired: true }, { x: 300, y: 90, hp: 2, kind: 'eggplant', phase: 0, fired: true });
  });
  await shot(page, 'voo-mobile-combate');
  await finishAirBoss(page); await click(page, 'land-flight');
  assert.equal(await page.evaluate(() => window.__game!.sim!.level.id), 'level-2');
  assert.equal(await page.evaluate(() => window.__game!.flight), null);
  assert.equal(await page.locator('[data-btn="jump"]').getAttribute('aria-label'), 'Jump');
  assert.equal(await page.evaluate(() => window.__game!.progression.data.xp), xp);
  await page.context().close();
});

test('missão aérea: visual do chefe e BALM; GlueHair nas fachadas e instalações industriais', async () => {
  const page = await open();
  await page.addInitScript(`
    window.__brandDraws = 0;
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (args[0] instanceof HTMLImageElement && args[0].src.includes('branding/gluehair.png')) window.__brandDraws++;
      return draw.apply(this, args);
    };
  `);
  await page.reload(); await page.waitForSelector('body[data-ready]');
  const manifest = await (await page.request.get(base.split('?')[0] + 'assets/manifest.json')).json();
  assert.ok(manifest.files.includes('assets/branding/gluehair.png'));
  const logo = await page.request.get(base.split('?')[0] + 'assets/branding/gluehair.png'); assert.equal(logo.status(), 200);
  await click(page, 'play'); await page.waitForTimeout(120); await shot(page, 'gluehair-cidade');
  assert.ok(await page.evaluate('window.__brandDraws > 0'));
  await page.evaluate(() => {
    window.__game!.progression.data.completed = ['level-1', 'level-2', 'level-3']; window.__game!.start('level-4');
  });
  await page.evaluate('window.__brandDraws = 0'); await page.waitForTimeout(100);
  assert.equal(await page.evaluate('window.__brandDraws'), 0, 'a entrada das docas pode ficar sem propaganda');
  await page.evaluate(() => { const g = window.__game!; g.sim!.state.players[0]!.x = 800; g.renderer.cameraX = 560; });
  await page.waitForTimeout(100);
  assert.ok(await page.evaluate('window.__brandDraws > 0')); await shot(page, 'gluehair-docas');
  await page.evaluate(() => window.__game!.start('level-2'));
  await page.evaluate('window.__brandDraws = 0'); await page.waitForTimeout(100);
  assert.equal(await page.evaluate('window.__brandDraws'), 0, 'não coloca placas nas árvores');
  await page.evaluate(() => window.__game!.start('level-1'));
  await finishRankingRun(page); await screen(page, 'victory'); await click(page, 'next-level'); await click(page, 'launch-flight');
  await page.evaluate(() => {
    const s = window.__game!.flight!.state; s.time = 29.99; s.invulnerable = 20; s.weaponLevel = 3; s.collected = 3; s.targets = []; s.bullets = [];
  });
  await page.waitForFunction(() => window.__game!.flight!.state.boss?.mode === 'fighting');
  await page.evaluate(() => {
    const s = window.__game!.flight!.state; s.x = s.boss!.x; s.pickups.push({ x: 160, y: 174, phase: 0 });
  });
  await page.keyboard.down('Space'); await page.waitForTimeout(450); await page.keyboard.up('Space');
  await page.evaluate(() => { const s = window.__game!.flight!.state, b = s.boss!; s.invulnerable = 0; b.hitFlash = 0; b.timer = 0.4; b.aimX = 260; b.aimY = 220; });
  await shot(page, 'voo-chefe-plasma-balm');
  assert.ok(await page.evaluate(() => window.__game!.flight!.state.boss!.hp < window.__game!.flight!.state.boss!.maxHp));
  await page.context().close();
});

test('berinjela gigante: causa dano na queda e no contato, tiros destroem', async () => {
  const page = await open(); await click(page, 'play');
  await page.evaluate(() => { window.__game!.sim!.state.nextEggplantAt = 0; });
  await page.waitForFunction(() => window.__game!.sim!.state.eggplants.length > 0);
  await page.evaluate(() => { const s = window.__game!.sim!.state; s.eggplants[0]!.x = s.players[0]!.x; });
  await page.waitForFunction(() => window.__game!.sim!.state.eggplants[0]?.phase === 'falling');
  await page.waitForTimeout(650); await shot(page, 'berinjela-gigante-caindo');
  await page.waitForFunction(() => window.__game!.sim!.state.eggplants[0]?.phase === 'landed');
  assert.equal((await player(page)).health, 70);
  await page.waitForFunction(() => window.__game!.sim!.state.players[0]!.health < 70);
  await page.evaluate(() => { window.__game!.sim!.state.eggplants[0]!.timer = 30; });
  const aim = await page.evaluate(() => window.__game!.sim!.state.players[0]!.x > window.__game!.sim!.state.eggplants[0]!.x ? 'ArrowLeft' : 'ArrowRight');
  await page.keyboard.press(aim);
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.__game!.sim!.state.eggplants.length === 0, undefined, { timeout: 3000 }); await page.keyboard.up('Space');
  assert.ok((await player(page)).health > 0); await page.context().close();
});

test('personagens: retratos, bordões, seleção persistida e partida', async () => {
  const page = await open();
  for (const [id, name, phrase] of [['julio', 'Julio', 'Rank UP!'], ['sejones', 'Serjones', 'Berinjela é LIFE!'], ['bearded666', 'Bearded666', 'Swing that club, if you know what i mean!'], ['toom', 'Toom', 'Adoro as véia, manda tudo pra cá!'], ['mike', 'Mike Baguncinha', 'Sabores']]) {
    await click(page, 'select'); await screen(page, 'select');
    const card = page.locator('.char').filter({ has: page.locator(`[data-action="pick-${id}"]`) });
    assert.ok((await card.textContent())?.includes(name!));
    assert.equal(await card.locator('.quote').textContent(), `“${phrase}”`);
    assert.ok(await card.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth === 100 && img.naturalHeight === 120));
    await shot(page, `retrato-${id}`);
    await click(page, `pick-${id}`);
    assert.equal(await page.getAttribute(`[data-action="pick-${id}"]`, 'aria-pressed'), 'true');
    await page.reload(); await page.waitForSelector('body[data-ready]');
    await click(page, 'play');
    assert.equal((await player(page)).characterId, id);
    await page.keyboard.down('Space'); await page.waitForTimeout(250); await page.keyboard.up('Space');
    assert.ok(await page.evaluate(() => window.__game!.sim!.state.projectiles.some((p) => p.active)));
    await shot(page, `personagem-${id}`);
    await page.keyboard.press('Escape'); await click(page, 'menu'); await screen(page, 'menu');
  }
  await page.context().close();
});

test('barraca: queda com dano, aviso falado ao pousar e reinício limpo', async () => {
  const page = await open();
  const audio = page.waitForResponse((r) => r.url().endsWith('/audio/announcer/tent-landed.mp3') && r.ok());
  await click(page, 'play');
  await page.evaluate(() => { window.__game!.sim!.state.nextTentAt = 0; });
  await page.waitForFunction(() => window.__game!.sim!.state.tents.length === 1);
  await page.evaluate(() => { const s = window.__game!.sim!.state; s.tents[0]!.x = s.players[0]!.x; });
  await page.waitForFunction(() => window.__game!.sim!.state.tents[0]?.phase === 'falling');
  await shot(page, 'barraca-caindo');
  await page.waitForFunction(() => window.__game!.sim!.state.tents[0]?.phase === 'landed');
  await audio;
  assert.equal((await player(page)).health, 80);
  assert.equal(await page.evaluate(() => window.__game!.renderer.bubble?.text), 'Barraca Armada');
  await shot(page, 'barraca-armada');
  await page.waitForTimeout(500); assert.equal((await player(page)).health, 80);
  await page.keyboard.press('Escape'); await click(page, 'restart');
  assert.equal(await page.evaluate(() => window.__game!.sim!.state.tentDrops), 0);
  assert.equal((await player(page)).health, 100);
  await page.context().close();
});

test('barraca interativa: E e toque entram com áudio, sair e destruir a tiros', async () => {
  for (const touch of [false, true]) {
    const page = await open(touch ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : undefined);
    await click(page, 'play');
    await page.evaluate(() => {
      const s = window.__game!.sim!.state, p = s.players[0]!;
      s.tents.push({ id: 'test-shelter', x: p.x, y: p.y, w: 76, h: 50, vy: 0, groundY: p.y, phase: 'landed', timer: 18, hitPlayers: [], health: 30, hitFlash: 0 });
    });
    const audio = page.waitForResponse((r) => r.url().endsWith('/audio/announcer/tent-entered.mp3') && r.ok());
    if (touch) await page.tap('[data-btn="interact"]'); else await page.keyboard.press('e');
    await page.waitForFunction(() => !!window.__game!.sim!.state.players[0]!.tentId);
    await audio;
    assert.equal(await page.evaluate(() => window.__game!.renderer.bubble?.text), 'Assa Fadaaaaaa!');
    await shot(page, touch ? 'barraca-abrigo-celular' : 'barraca-abrigo');
    if (touch) { assert.equal(await page.locator('[data-btn="interact"]').textContent(), 'SAIR'); await page.tap('[data-btn="interact"]'); }
    else await page.keyboard.press('e');
    await page.waitForFunction(() => !window.__game!.sim!.state.players[0]!.tentId);
    await page.keyboard.down('Space');
    await page.waitForFunction(() => window.__game!.sim!.state.tents.length === 0);
    await page.keyboard.up('Space');
    assert.equal((await player(page)).health, 100);
    await page.context().close();
  }
});

test('teclado: andar, correr, pular, agachar, atirar, pausar e reiniciar', async () => {
  const page = await open();
  await click(page, 'play');
  const start = await player(page);
  await page.keyboard.down('d'); await page.waitForTimeout(600);
  const walked = await player(page); assert.ok(walked.x > start.x + 30);
  await page.keyboard.down('Shift'); await page.waitForTimeout(150);
  assert.equal((await player(page)).running, true);
  await page.keyboard.up('Shift'); await page.keyboard.up('d');
  await page.keyboard.down('w'); await page.waitForTimeout(220);
  assert.ok((await player(page)).y < start.y - 20); await page.keyboard.up('w'); await page.waitForTimeout(700);
  await page.keyboard.down('s'); await page.waitForTimeout(150);
  assert.equal((await player(page)).crouching, true); await page.keyboard.up('s');
  await page.keyboard.down('Space'); await page.keyboard.down('d'); await page.waitForTimeout(250);
  assert.ok(await page.evaluate(() => window.__game!.sim!.state.projectiles.some((p) => p.active)));
  await shot(page, '05-jogando');
  await page.keyboard.up('Space'); await page.keyboard.up('d');
  await page.keyboard.press('Escape'); await screen(page, 'pause'); await shot(page, '06-pausa');
  const frozen = await page.evaluate(() => window.__game!.sim!.state.time);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.__game!.sim!.state.time), frozen);
  await click(page, 'resume'); await page.waitForTimeout(200);
  assert.ok(await page.evaluate(() => window.__game!.sim!.state.time) > frozen);
  for (let i = 0; i < 5; i++) { await page.keyboard.press('Escape'); await click(page, 'restart'); }
  await page.waitForTimeout(1000);
  const after = await page.evaluate(() => ({ time: window.__game!.sim!.state.time, x: window.__game!.sim!.state.players[0]!.x }));
  assert.ok(after.time > 0.5 && after.time < 1.4, `sem laço duplicado: ${after.time}`);
  assert.equal(after.x, 60);
  await page.keyboard.press('Escape'); await click(page, 'menu'); await screen(page, 'menu');
  await page.context().close();
});

test('derrota e nova tentativa', async () => {
  const page = await open();
  await click(page, 'play');
  await page.evaluate(() => { const g = window.__game!; g.speed = 8; const p = g.sim!.state.players[0]!; p.health = 1; p.x = 700; });
  await screen(page, 'defeat'); await page.waitForTimeout(800); await shot(page, '07-derrota');
  await click(page, 'restart');
  assert.equal((await player(page)).health, 100);
  await page.context().close();
});

test('partida completa no navegador até a vitória', async () => {
  const page = await open();
  await click(page, 'play');
  // O bot envia os mesmos comandos que o teclado, em velocidade acelerada.
  await page.evaluate(() => {
    const g = window.__game!;
    g.sim!.state.seed = 2; g.autopilot = g.bot; g.speed = 4;
  });
  await page.waitForFunction(() => (window.__game!.sim?.state.players[0]!.x ?? 0) > 2600, null, { timeout: 90_000 });
  await shot(page, '08-meio-da-fase');
  await page.waitForFunction(() => window.__game!.sim!.state.boss.mode === 'attack', null, { timeout: 90_000 });
  await page.evaluate(() => { window.__game!.speed = 1; }); await page.waitForTimeout(500); await shot(page, '09-chefao');
  await page.evaluate(() => { window.__game!.speed = 4; });
  await screen(page, 'victory'); await page.waitForTimeout(800); await shot(page, '10-vitoria');
  assert.equal(await page.evaluate(() => window.__game!.sim!.state.kills), 15);
  await page.evaluate(() => { window.__game!.autopilot = null; window.__game!.speed = 1; });
  await click(page, 'restart');
  assert.equal((await player(page)).x, 60);
  await page.context().close();
});

test('celular: toque simultâneo em direção e tiro', async () => {
  const page = await open({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await page.tap('[data-action="play"]');
  const cdp = await page.context().newCDPSession(page);
  const center = async (name: string, id: number) => { const b = (await page.locator(`[data-btn="${name}"]`).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2, id }; };
  const right = await center('right', 1), fire = await center('fire', 2), jump = await center('jump', 3);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right, fire] });
  await page.waitForTimeout(500);
  const p = await player(page);
  assert.ok(p.x > 80 && p.shootAnim > 0, 'anda e atira');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right, fire, jump] });
  await page.waitForTimeout(200);
  assert.ok((await player(page)).y < 215, 'pula');
  await shot(page, '11-celular');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(150);
  assert.equal((await player(page)).vx, 0);
  await page.tap('#pause-btn'); await screen(page, 'pause'); await shot(page, '12-celular-pausa');
  await page.context().close();
});

test('celular em pé pede para girar; menu cabe na tela', async () => {
  const page = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  assert.equal(await page.isVisible('#rotate'), true);
  await shot(page, '13-girar');
  await page.tap('#rotate-skip'); await page.tap('[data-action="select"]'); await shot(page, '14-selecao-retrato');
  await page.context().close();
});

test('arquivos personalizados substituem os provisórios', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const requested: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const png = await readFile('docs/sprite-templates/bri.png');
  const files = ['assets/characters/rob.png', 'assets/audio/voices/rob/level-start-1.wav'];
  await page.route('**/assets/manifest.json', (r) => r.fulfill({ json: { files: [...files, 'assets/audio/voices/rob/level-start-1.mp3'] } }));
  await page.route('**/assets/characters/rob.png', (r) => r.fulfill({ body: png, contentType: 'image/png' }));
  await page.route('**/*.mp3', (r) => { requested.push(r.request().url()); return r.fulfill({ body: silentWav(), contentType: 'audio/wav' }); });
  await page.goto(base);
  await page.waitForSelector('body[data-ready]');
  assert.equal(await page.evaluate(`window.__game.renderer.characterSheet({ id: 'rob', spriteSheet: { path: 'assets/characters/rob.png', frameWidth: 32, frameHeight: 40 } }).image.tagName`), 'IMG');
  // Força a fala que tem arquivo, caso o sorteio escolha a primeira.
  await page.evaluate(() => { Math.random = () => 0; });
  await click(page, 'play'); await page.waitForTimeout(600);
  assert.equal(requested.length, 1, 'carregou a voz personalizada');
  await context.close();
});

test('sem arquivo gravado, o aparelho fala o bordão', async () => {
  const context = await browser.newContext();
  await context.addInitScript(`
    window.__spoken = [];
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => [{ lang: 'pt-BR' }, { lang: 'es-ES' }], cancel() {},
      speak(u) { window.__spoken.push([u.text, u.lang]); },
    } });
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } set voice(v) {} };
  `);
  // Simula as gravações ausentes (o repositório já tem MP3 gerados para todas as falas).
  await context.route('**/assets/audio/voices/**', (route) => route.fulfill({ status: 404 }));
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await page.waitForSelector('body[data-ready]');
  await click(page, 'select');
  // A voz do aparelho só entra depois que a gravação falha ao carregar: espera cada fala antes da próxima.
  await click(page, 'pick-jaques'); await page.waitForFunction('window.__spoken.length >= 1');
  await click(page, 'pick-bri'); await page.waitForFunction('window.__spoken.length >= 2');
  assert.deepEqual(await page.evaluate('window.__spoken'), [['Lo necesito!', 'es-ES'], ['Como se fosse normal!', 'pt-BR']]);
  await context.close();
});

function silentWav(): Buffer {
  const samples = 800, b = Buffer.alloc(44 + samples * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(samples * 2, 40);
  return b;
}

test('desempenho e console limpo', async () => {
  const page = await open();
  await click(page, 'play');
  await page.evaluate(() => { window.__game!.autopilot = window.__game!.bot; });
  const fps = await page.evaluate<number>(`new Promise((resolve) => {
    let frames = 0; const start = performance.now();
    const tick = (t) => { frames++; if (t - start < 3000) requestAnimationFrame(tick); else resolve((frames * 1000) / (t - start)); };
    requestAnimationFrame(tick);
  })`);
  console.log(`FPS medido (Chrome headless): ${fps.toFixed(1)}`);
  assert.ok(fps > 30);
  assert.deepEqual(errors, []);
  await page.context().close();
});
