/** Valores globais de balanceamento. Valores por entidade ficam em config/characters e config/enemies. */
export const VIEW = { width: 480, height: 270, renderScale: 2 } as const;
export const FIXED_STEP = 1 / 60;

export const PHYSICS = { gravity: 950, maxFall: 520 } as const;

export const PLAYER = {
  width: 14, standHeight: 30, crouchHeight: 18,
  muzzleStand: 19, muzzleCrouch: 10, muzzleOffsetX: 10,
  invulnerability: 1.2, hurtDuration: 0.22, knockback: 90,
  deathDuration: 1.7, lowHealthRatio: 0.3, idleSeconds: 10, dropThroughTime: 0.22,
} as const;

export const COMBAT = {
  poolSize: 96, playerBulletSpeed: 360, playerBulletLife: 0.9, bulletWidth: 8, bulletHeight: 3,
  crateHealth: 30, crateScore: 25, pickupHeal: 30,
} as const;

export const SCORING = { timeBonusLimit: 240, timeBonusPerSecond: 10 } as const;

export const TENTS = {
  maxDrops: 3, firstDrop: 18, minInterval: 32, intervalVariation: 16,
  width: 76, height: 50, warningTime: 1, gravity: 520, damage: 20, landedDuration: 18, health: 30, interactRange: 12,
} as const;

export const EGGPLANTS = { width: 42, height: 68, health: 40, damage: 30, gravity: 420, maxFall: 120, warningTime: 1.2, landedDuration: 7, firstDrop: 28, interval: 45 } as const;
