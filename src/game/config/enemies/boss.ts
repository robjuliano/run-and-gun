export const BOSS = {
  id: 'boss-1', name: 'TRATOR DO SÍNDICO', width: 72, height: 62, health: 1350, score: 2000,
  contactDamage: 15, moveSpeed: 22, introTime: 1.8, deathTime: 2.6, phase2Ratio: 0.5,
  phases: {
    1: { rest: 1.7, telegraph: 0.75, volleyShots: 4, volleyGap: 0.62, orbSpeed: 150, bombs: 3, bombGap: 0.4, speedScale: 1 },
    2: { rest: 1.05, telegraph: 0.55, volleyShots: 6, volleyGap: 0.48, orbSpeed: 185, bombs: 5, bombGap: 0.28, speedScale: 1.7 },
  },
  orb: { damage: 12, size: 8, lowHeight: 8, highHeight: 25 },
  bomb: { damage: 16, size: 8, flightTime: 1.15, gravity: 420, radius: 24, spread: 54 },
} as const;
