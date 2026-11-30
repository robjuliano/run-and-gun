import type { DifficultyId, EnemyKind, Rect } from '../../types';

export interface SpawnPoint { id: string; kind: EnemyKind; x: number; y: number; triggerX: number; section: number; onlyOn?: DifficultyId[] }
export interface Section { name: string; start: number; gate: number }
export interface LevelConfig {
  id: string; name: string; width: number; groundY: number; playerStart: { x: number; y: number };
  solids: Rect[]; platforms: Rect[];
  crates: { x: number; y: number; drops: boolean }[];
  pickups: { x: number; y: number }[];
  sections: Section[]; spawns: SpawnPoint[];
  arena: { left: number; trigger: number; bossX: number; bossMinX: number; bossMaxX: number };
  theme?: 'city' | 'forest' | 'desert' | 'docks' | 'volcano';
  parTime?: number;
  tents?: { maxDrops: number; firstDrop: number; minInterval: number; intervalVariation: number };
}
