import type { GameState, Rect } from '../types';
import type { LevelConfig } from '../config/levels';
import type { DifficultyConfig } from '../config/difficulty';
import type { GameEvent } from '../events/gameEvents';

/** Tudo que os sistemas precisam em um passo da simulação. */
export interface SimContext {
  state: GameState; level: LevelConfig; difficulty: DifficultyConfig;
  solids: Rect[]; emit: (event: GameEvent) => void;
}
