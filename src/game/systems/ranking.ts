/** Cliente do ranking compartilhado (servidor: scripts/serve.mjs, rota /api/ranking). */
import type { GameState } from '../types';

export interface RankingRow { name: string; character: string; score: number; time: number; won: boolean; at: string }
export interface RankingResult { top: RankingRow[]; position?: number | null }

// Caminho relativo: funciona na raiz do domínio e em subpastas.
const URL = 'api/ranking';

/** Nome como o servidor aceita: sem caracteres de controle nem < >, espaços simples, até 16 caracteres. */
export function cleanName(name: string): string {
  return name.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

async function call(init?: RequestInit): Promise<RankingResult> {
  const res = await fetch(URL, { ...init, headers: { 'content-type': 'application/json' } });
  const data = await res.json().catch(() => ({})) as RankingResult & { error?: string };
  if (!res.ok || !Array.isArray(data.top)) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data;
}

export const fetchRanking = (): Promise<RankingResult> => call();

export function submitScore(name: string, character: string, state: GameState): Promise<RankingResult> {
  const body = { name: cleanName(name), character, score: state.score, time: state.time, won: state.status === 'victory' };
  return call({ method: 'POST', body: JSON.stringify(body) });
}
