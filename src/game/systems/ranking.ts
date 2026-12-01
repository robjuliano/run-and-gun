/** Cliente do ranking compartilhado (servidor: scripts/serve.mjs, rota /api/ranking). */
import type { GameState } from '../types';
import { DEFAULT_LEVEL_ID } from '../config/levels';
import type { CampaignRow, RankingQuery, RankingSnapshot, SavedEntry } from '../../../scripts/ranking.mjs';

export type RankingRow = SavedEntry;
export type RankingResult = RankingSnapshot;
export type { CampaignRow, RankingQuery };
const runIds = new WeakMap<GameState, string>();

// Caminho relativo: funciona na raiz do domínio e em subpastas.
const URL = 'api/ranking';

/** Nome como o servidor aceita: sem caracteres de controle nem < >, espaços simples, até 16 caracteres. */
export function cleanName(name: string): string {
  return name.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

async function call(init?: RequestInit, query?: RankingQuery): Promise<RankingResult> {
  const params = query ? new URLSearchParams({ view: query.view ?? 'stage', levelId: query.levelId ?? DEFAULT_LEVEL_ID, difficulty: query.difficulty ?? 'normal' }) : null;
  const res = await fetch(params ? `${URL}?${params}` : URL, { ...init, credentials: 'same-origin', headers: { 'content-type': 'application/json' } });
  const data = await res.json().catch(() => ({})) as RankingResult & { error?: string };
  if (!res.ok || !Array.isArray(data.top)) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data;
}

export const fetchRanking = (query: RankingQuery = { view: 'stage', levelId: DEFAULT_LEVEL_ID }): Promise<RankingResult> => call(undefined, query);

export function rankingPayload(name: string, character: string, state: GameState) {
  let runId = runIds.get(state);
  if (!runId) {
    if (typeof crypto.randomUUID === 'function') runId = crypto.randomUUID();
    else { const bytes = crypto.getRandomValues(new Uint8Array(16)); bytes[6] = (bytes[6]! & 15) | 64; bytes[8] = (bytes[8]! & 63) | 128; const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join(''); runId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`; }
    runIds.set(state, runId);
  }
  const player = state.players[0]!;
  return { schema: 2, runId, name: cleanName(name), character, levelId: state.levelId, difficulty: state.difficulty,
    score: state.score, time: state.time, won: state.status === 'victory', kills: state.kills,
    cratesDestroyed: state.crates.filter((c) => !c.alive).length, health: player.health, stats: { ...state.stats } };
}

export function submitScore(name: string, character: string, state: GameState): Promise<RankingResult> {
  const body = rankingPayload(name, character, state);
  return call({ method: 'POST', body: JSON.stringify(body) });
}
