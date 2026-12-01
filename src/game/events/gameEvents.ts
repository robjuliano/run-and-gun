/** Eventos de jogo emitidos pela simulação. Áudio, efeitos e (no futuro) rede apenas os consomem. */
export type GameEvent =
  | { type: 'levelStart'; playerId: string }
  | { type: 'playerShot'; playerId: string; x: number; y: number }
  | { type: 'playerJump'; playerId: string }
  | { type: 'playerDamaged'; playerId: string; amount: number; x: number; y: number }
  | { type: 'lowHealth'; playerId: string }
  | { type: 'playerDied'; playerId: string }
  | { type: 'playerIdle'; playerId: string }
  | { type: 'enemySpawned'; enemyId: string; x: number; y: number }
  | { type: 'enemyShot'; x: number; y: number }
  | { type: 'enemyKilled'; enemyId: string; kind: 'melee' | 'ranged'; byPlayerId: string; score: number; x: number; y: number }
  | { type: 'impact'; x: number; y: number }
  | { type: 'explosion'; x: number; y: number; size: number }
  | { type: 'crateDestroyed'; x: number; y: number }
  | { type: 'pickup'; playerId: string; heal: number; x: number; y: number }
  | { type: 'gateOpened'; section: number }
  | { type: 'tentLanded'; x: number; y: number }
  | { type: 'tentEntered'; playerId: string; x: number; y: number }
  | { type: 'tentDestroyed'; x: number; y: number }
  | { type: 'eggplantLanded'; x: number; y: number }
  | { type: 'eggplantDestroyed'; x: number; y: number }
  | { type: 'bossEncounter' }
  | { type: 'bossPhase2' }
  | { type: 'bossDefeated'; x: number; y: number }
  | { type: 'victory' }
  | { type: 'defeat' };

export type GameEventType = GameEvent['type'];
