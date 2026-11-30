import type { AudioEvent } from '../../config/characters/types';
import type { GameEventType } from '../../events/gameEvents';

/** Evento de jogo -> evento de voz do personagem. `select` é disparado pelo menu. */
export const VOICE_FOR_EVENT: Partial<Record<GameEventType, AudioEvent>> = {
  levelStart: 'levelStart', playerShot: 'shoot', playerDamaged: 'damage', enemyKilled: 'enemyDefeated',
  lowHealth: 'lowHealth', bossEncounter: 'bossEncounter', playerDied: 'death', victory: 'victory', playerIdle: 'idle',
};
export type SfxName = 'shoot' | 'enemyShot' | 'jump' | 'hit' | 'hurt' | 'explosion' | 'pickup' | 'gate' | 'ui';
export const SFX_FOR_EVENT: Partial<Record<GameEventType, SfxName>> = {
  playerShot: 'shoot', enemyShot: 'enemyShot', playerJump: 'jump', impact: 'hit', playerDamaged: 'hurt', enemyKilled: 'explosion',
  explosion: 'explosion', crateDestroyed: 'explosion', tentDestroyed: 'explosion', bossDefeated: 'explosion', pickup: 'pickup', gateOpened: 'gate',
  eggplantDestroyed: 'explosion', eggplantLanded: 'hit',
};
