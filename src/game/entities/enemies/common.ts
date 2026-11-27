import type { EnemyState, PlayerState } from '../../types';
import type { EnemyConfig } from '../../config/enemies';
import type { SimContext } from '../../systems/context';

export type EnemyBrain = (ctx: SimContext, enemy: EnemyState, config: EnemyConfig, target: PlayerState | undefined, dt: number) => void;

export function nearestPlayer(players: PlayerState[], x: number): PlayerState | undefined {
  return players.filter((p) => p.alive).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
}
