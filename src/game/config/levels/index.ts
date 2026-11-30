import { LEVEL_1 } from './level1';
import type { LevelConfig } from './types';
import { CAMPAIGN_LEVELS } from './campaign';

export const LEVEL_ORDER: LevelConfig[] = [LEVEL_1, ...CAMPAIGN_LEVELS];
export const LEVELS: Record<string, LevelConfig> = Object.fromEntries(LEVEL_ORDER.map((level) => [level.id, level]));
export const DEFAULT_LEVEL_ID = LEVEL_1.id;
export type { LevelConfig } from './types';
