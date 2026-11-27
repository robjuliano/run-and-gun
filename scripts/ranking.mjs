// Ranking compartilhado: validação das partidas enviadas pelo jogo e gravação em um arquivo JSON.
import { readFile, writeFile, rename } from 'node:fs/promises';

export const KEEP = 100;      // quantas partidas ficam guardadas
export const TOP = 10;        // quantas o jogo mostra
const MAX_SCORE = 100_000;    // a fase inteira rende bem menos que isso
const MAX_TIME = 3600;

/** Devolve a partida limpa, ou uma string com o motivo da recusa. */
export function validateEntry(body) {
  if (!body || typeof body !== 'object') return 'corpo inválido';
  const name = typeof body.name === 'string' ? body.name.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim() : '';
  if (name.length < 1 || name.length > 16) return 'nome deve ter de 1 a 16 caracteres';
  const character = body.character;
  if (typeof character !== 'string' || !/^[a-z0-9-]{1,20}$/.test(character)) return 'personagem inválido';
  const { score, time, won } = body;
  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) return 'pontuação inválida';
  if (typeof time !== 'number' || !Number.isFinite(time) || time <= 0 || time > MAX_TIME) return 'tempo inválido';
  if (typeof won !== 'boolean') return 'resultado inválido';
  return { name, character, score, time: Math.round(time * 10) / 10, won };
}

/** Mais pontos primeiro; empate: quem venceu, depois o mais rápido, depois o mais antigo. */
export function compare(a, b) {
  return b.score - a.score || Number(b.won) - Number(a.won) || a.time - b.time || a.at.localeCompare(b.at);
}

export class Ranking {
  constructor(file) { this.file = file; this.entries = null; this.queue = Promise.resolve(); }

  async load() {
    if (this.entries) return this.entries;
    try {
      const saved = JSON.parse(await readFile(this.file, 'utf8'));
      this.entries = Array.isArray(saved) ? saved : [];
    } catch { this.entries = []; }
    return this.entries;
  }

  async top(limit = TOP) { return (await this.load()).slice(0, limit); }

  /** Grava a partida e devolve a posição dela (1 = primeiro) ou null se ficou fora das guardadas. */
  add(entry, now = new Date()) {
    const run = this.queue.then(async () => {
      const entries = await this.load();
      const record = { ...entry, at: now.toISOString() };
      entries.push(record);
      entries.sort(compare);
      entries.length = Math.min(entries.length, KEEP);
      const position = entries.indexOf(record) + 1 || null;
      const tmp = `${this.file}.tmp`;
      await writeFile(tmp, JSON.stringify(entries, null, 1));
      await rename(tmp, this.file);
      return position;
    });
    this.queue = run.catch(() => {});
    return run;
  }
}

/** Limita envios por IP (um a cada `seconds`). */
export function rateLimiter(seconds = 10) {
  const last = new Map();
  return (ip, nowMs = Date.now()) => {
    const prev = last.get(ip) ?? -Infinity;
    if (nowMs - prev < seconds * 1000) return false;
    last.set(ip, nowMs);
    if (last.size > 5000) last.clear();
    return true;
  };
}
