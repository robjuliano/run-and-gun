import { readFile, writeFile, rename, copyFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { createHash } from 'node:crypto';

export const KEEP = 100;
export const TOP = 10;
const STATS = ['shots', 'hits', 'damageTaken', 'healing', 'meleeKills', 'rangedKills', 'tentsEntered', 'tentsDestroyed', 'eggplantsDestroyed'];
const integer = (value, min = 0, max = 1_000_000) => Number.isInteger(value) && value >= min && value <= max;
const uuid = (value) => typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const hash = (value) => createHash('sha256').update(value).digest('hex');
export const publicPlayerId = (token) => hash(token).slice(0, 20);
const fresh = () => ({ version: 2, legacy: [], profiles: {} });

/** Máxima, perfeição, XP e nível são calculados pelo servidor. */
export function validateEntry(body, catalog) {
  if (!body || typeof body !== 'object') return 'corpo inválido';
  const name = typeof body.name === 'string' ? body.name.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim() : '';
  if (name.length < 1 || name.length > 16) return 'nome deve ter de 1 a 16 caracteres';
  const { character, score, time, won } = body;
  if (typeof character !== 'string' || !/^[a-z0-9-]{1,20}$/.test(character)) return 'personagem inválido';
  if (!integer(score, 0, 100_000)) return 'pontuação inválida';
  if (typeof time !== 'number' || !Number.isFinite(time) || time <= 0 || time > 3600) return 'tempo inválido';
  if (typeof won !== 'boolean') return 'resultado inválido';
  const entry = { name, character, score, time: Math.round(time * 1000) / 1000, won };
  if (body.schema === undefined && body.levelId === undefined && body.stats === undefined && body.runId === undefined) return { ...entry, time: Math.round(time * 10) / 10 };
  if (body.schema !== 2 || !uuid(body.runId)) return 'partida inválida';
  if (!['easy', 'normal', 'hard'].includes(body.difficulty)) return 'dificuldade inválida';
  const level = catalog?.levels.find((l) => l.id === body.levelId);
  const rules = level?.difficulties[body.difficulty], player = Object.hasOwn(catalog?.characters ?? {}, character) ? catalog.characters[character] : undefined;
  if (!level || !rules || !player) return 'fase, dificuldade ou personagem inválido';
  const stats = body.stats;
  if (!stats || STATS.some((key) => !integer(stats[key]))) return 'estatísticas inválidas';
  if (stats.hits > stats.shots || stats.shots > Math.ceil(time / player.fireCooldown) + 1) return 'tiros inválidos';
  if (stats.meleeKills > rules.melee || stats.rangedKills > rules.ranged || body.kills !== stats.meleeKills + stats.rangedKills) return 'abates inválidos';
  if (!integer(body.cratesDestroyed, 0, level.crates) || !integer(body.health, 0, player.maxHealth)) return 'caixas ou vida inválidas';
  if (body.kills + body.cratesDestroyed + stats.tentsDestroyed + stats.eggplantsDestroyed + (won ? 1 : 0) > stats.hits) return 'acertos incompatíveis';
  if (player.maxHealth + stats.healing - stats.damageTaken !== body.health || (won ? body.health === 0 : body.health !== 0)) return 'vida final incompatível';
  if (won && body.kills !== rules.enemies) return 'vitória incompleta';
  const points = catalog.points;
  const bonus = won ? Math.max(0, points.timeLimit - Math.ceil(Math.max(0, time - level.parTime))) * points.perSecond : 0;
  const expected = stats.meleeKills * points.melee + stats.rangedKills * points.ranged + body.cratesDestroyed * points.crate + (won ? points.boss : 0) + bonus;
  if (score !== expected || score > rules.maxScore) return 'pontuação incompatível com a partida';
  return { ...entry, schema: 2, runId: body.runId.toLowerCase(), levelId: level.id, difficulty: body.difficulty,
    kills: body.kills, cratesDestroyed: body.cratesDestroyed, health: body.health,
    stats: Object.fromEntries(STATS.map((key) => [key, stats[key]])), maxScore: rules.maxScore,
    perfect: won && body.cratesDestroyed === level.crates && time <= level.parTime && score === rules.maxScore,
    xp: Math.floor(score / 10) + (won ? 200 : 0) };
}

export function compare(a, b) { return b.score - a.score || Number(b.won) - Number(a.won) || a.time - b.time || a.at.localeCompare(b.at); }

function profileRank(profile, catalog, difficulty) {
  const difficulties = difficulty ? [difficulty] : ['easy', 'normal', 'hard'];
  const allPerfect = catalog.levels.length > 0 && difficulties.some((mode) => catalog.levels.every((level) => profile.levels[`${level.id}:${mode}`]?.perfect));
  return allPerfect ? catalog.ranks.at(-1).name : catalog.ranks.filter((r) => r.xp !== null && r.xp <= profile.xp).at(-1).name;
}

function publicProfile(profile, catalog, difficulty = 'normal', overall = false) {
  if (overall) {
    const modes = ['easy', 'normal', 'hard'].map((mode) => {
      const runs = Object.values(profile.levels).filter((r) => r.difficulty === mode);
      return { mode, perfect: runs.filter((r) => r.perfect).length, completed: runs.filter((r) => r.won).length };
    });
    modes.sort((a, b) => b.perfect - a.perfect || b.completed - a.completed);
    difficulty = modes[0].mode;
  }
  const levels = Object.values(profile.levels).filter((r) => r.difficulty === difficulty);
  const completed = levels.filter((r) => r.won).map((r) => r.levelId), perfect = levels.filter((r) => r.perfect).map((r) => r.levelId);
  const rank = profileRank(profile, catalog, overall ? undefined : difficulty);
  return { id: profile.id, name: profile.name, xp: profile.xp, rank, completed, perfect,
    totalBestScore: levels.reduce((sum, r) => sum + r.score, 0), levels: levels.map((r) => ({ ...r, name: profile.name, playerId: profile.id, rank, totalXp: profile.xp })), at: profile.at };
}

export class Ranking {
  constructor(file, catalog) { this.file = file; this.catalog = catalog; this.data = null; this.queue = Promise.resolve(); this.wasLegacy = false; }
  async loadData() {
    if (this.data) return this.data;
    let saved;
    try { saved = JSON.parse(await readFile(this.file, 'utf8')); }
    catch (error) { if (error.code === 'ENOENT') return this.data = fresh(); throw error; }
    if (Array.isArray(saved)) { this.wasLegacy = true; return this.data = { ...fresh(), legacy: saved }; }
    if (saved?.version !== 2 || !Array.isArray(saved.legacy) || !saved.profiles || typeof saved.profiles !== 'object') throw new Error('arquivo de ranking inválido');
    return this.data = saved;
  }
  async load() { return (await this.loadData()).legacy; }
  async top(limit = TOP) { return [...await this.load()].sort(compare).slice(0, limit); }
  async persist(next) {
    if (this.wasLegacy) {
      try { await copyFile(this.file, `${this.file}.v1-backup`, constants.COPYFILE_EXCL); }
      catch (error) { if (error.code !== 'EEXIST') throw error; }
    }
    await writeFile(`${this.file}.tmp`, JSON.stringify(next, null, 1)); await rename(`${this.file}.tmp`, this.file);
    this.data = next; this.wasLegacy = false;
  }
  add(entry, now = new Date()) {
    const run = this.queue.then(async () => {
      const next = structuredClone(await this.loadData()), record = { ...entry, at: now.toISOString() };
      next.legacy.push(record); next.legacy.sort(compare); next.legacy.length = Math.min(next.legacy.length, KEEP);
      const position = next.legacy.indexOf(record) + 1 || null; await this.persist(next); return position;
    });
    this.queue = run.catch(() => {}); return run;
  }
  async isDuplicate(token, entry) {
    const receipt = (await this.loadData()).profiles[token]?.seen[entry.runId];
    if (!receipt) return false;
    if ((receipt.hash ?? receipt) !== hash(JSON.stringify(entry))) throw Object.assign(new Error('id de partida já usado'), { status: 409 });
    return true;
  }
  submit(entry, token, now = new Date()) {
    const run = this.queue.then(async () => {
      if (!uuid(token)) throw Object.assign(new Error('perfil inválido'), { status: 400 });
      if (await this.isDuplicate(token, entry)) return { ...await this.snapshot({ view: 'stage', levelId: entry.levelId, difficulty: entry.difficulty }, token), submitted: { ...entry, at: (await this.loadData()).profiles[token].seen[entry.runId].at }, duplicate: true, improved: false };
      const next = structuredClone(await this.loadData());
      const profile = next.profiles[token] ?? { id: publicPlayerId(token), name: entry.name, xp: 0, levels: {}, seen: {}, at: '' };
      const record = { ...entry, at: now.toISOString(), playerId: profile.id }, key = `${entry.levelId}:${entry.difficulty}`;
      const previous = profile.levels[key], improved = !previous || compare(record, previous) < 0;
      if (improved) profile.levels[key] = record;
      profile.name = entry.name; profile.xp += entry.xp; profile.at = record.at;
      profile.seen[entry.runId] = { hash: hash(JSON.stringify(entry)), at: record.at }; next.profiles[token] = profile; await this.persist(next);
      return { ...await this.snapshot({ view: 'stage', levelId: entry.levelId, difficulty: entry.difficulty }, token), submitted: record, improved, duplicate: false };
    });
    this.queue = run.catch(() => {}); return run;
  }
  async snapshot({ view = 'stage', levelId, difficulty = 'normal' } = {}, token) {
    if (!this.catalog) throw Object.assign(new Error('catálogo indisponível'), { status: 503 });
    if (!['easy', 'normal', 'hard'].includes(difficulty)) throw Object.assign(new Error('dificuldade inválida'), { status: 400 });
    const data = await this.loadData(), profiles = Object.values(data.profiles).map((p) => publicProfile(p, this.catalog, difficulty, view === 'all'));
    const me = token && data.profiles[token] ? publicProfile(data.profiles[token], this.catalog, difficulty, view === 'all') : null;
    if (view === 'all') {
      const rows = [...data.legacy, ...Object.values(data.profiles).flatMap((profile) => {
        const rank = profileRank(profile, this.catalog);
        return Object.values(profile.levels).map((r) => ({ ...r, name: profile.name, playerId: profile.id, rank, totalXp: profile.xp }));
      })].sort(compare);
      return { view, top: rows.slice(0, TOP), me, position: me ? rows.findIndex((r) => r.playerId === me.id) + 1 || null : null };
    }
    if (view === 'campaign') {
      profiles.sort((a, b) => b.perfect.length - a.perfect.length || b.completed.length - a.completed.length || b.xp - a.xp || b.totalBestScore - a.totalBestScore || a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
      return { view, top: [], campaign: profiles.slice(0, TOP), me, position: me ? profiles.findIndex((p) => p.id === me.id) + 1 : null };
    }
    if (levelId === 'legacy') return { view: 'stage', levelId, top: await this.top(), me, position: null };
    if (view !== 'stage' || !this.catalog.levels.some((l) => l.id === levelId && l.difficulties[difficulty])) throw Object.assign(new Error('filtro inválido'), { status: 400 });
    const rows = profiles.flatMap((p) => p.levels.filter((r) => r.levelId === levelId)).sort(compare);
    const position = me ? rows.findIndex((r) => r.playerId === me.id) + 1 || null : null;
    return { view, levelId, difficulty, top: rows.slice(0, TOP), me, position };
  }
}

export function rateLimiter(seconds = 10) {
  const last = new Map();
  return (ip, nowMs = Date.now()) => {
    const prev = last.get(ip) ?? -Infinity;
    if (nowMs - prev < seconds * 1000) return false;
    last.set(ip, nowMs); if (last.size > 5000) last.clear(); return true;
  };
}
