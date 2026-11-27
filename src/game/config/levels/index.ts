import { LEVEL_1 } from './level1';
import type { LevelConfig } from './types';

export const LEVELS: Record<string, LevelConfig> = { [LEVEL_1.id]: LEVEL_1 };
export const DEFAULT_LEVEL_ID = LEVEL_1.id;
export type { LevelConfig } from './types';
