import type { EnemyKind } from '../../types';

export interface EnemyConfig {
  kind: EnemyKind; name: string; width: number; height: number; health: number; score: number;
  speed: number; chaseSpeed: number; patrolRadius: number;
  detectRange: number; attackRange: number; windup: number; cooldown: number; damage: number;
  jumpForce: number; muzzleHeight: number; projectileSpeed: number;
}

export const ENEMIES: Record<EnemyKind, EnemyConfig> = {
  melee: { kind: 'melee', name: 'Marreteiro', width: 16, height: 28, health: 30, score: 100, speed: 28, chaseSpeed: 66, patrolRadius: 50, detectRange: 210, attackRange: 24, windup: 0.38, cooldown: 0.9, damage: 15, jumpForce: 320, muzzleHeight: 0, projectileSpeed: 0 },
  ranged: { kind: 'ranged', name: 'Atirador', width: 16, height: 30, health: 20, score: 150, speed: 0, chaseSpeed: 0, patrolRadius: 0, detectRange: 270, attackRange: 270, windup: 0.45, cooldown: 1.7, damage: 10, jumpForce: 0, muzzleHeight: 24, projectileSpeed: 150 },
};
