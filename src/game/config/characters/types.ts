export const AUDIO_EVENTS = ['select', 'levelStart', 'shoot', 'damage', 'enemyDefeated', 'lowHealth', 'bossEncounter', 'death', 'victory', 'idle'] as const;
export type AudioEvent = (typeof AUDIO_EVENTS)[number];

/** `file` é relativo a public/. Sem arquivo (ou ausente no build), toca um som sintetizado e mostra `text`. */
export interface VoiceLine { file?: string; text?: string; /** Idioma da voz do aparelho (padrão pt-BR). */ lang?: string }

export const ANIMATION_NAMES = ['idle', 'walk', 'run', 'jump', 'crouch', 'shoot', 'crouchShoot', 'hurt', 'death'] as const;
export type AnimationName = (typeof ANIMATION_NAMES)[number];
export interface AnimationDef { frames: number[]; fps: number; loop: boolean }

export interface CharacterLook {
  skin: string; hair: string; hairStyle: 'short' | 'curly' | 'bald';
  shirt: string; pants: string; shoes: string; accent: string;
  /** Boné; sem ele o cabelo aparece. */
  cap?: { color: string; brim: string; patch?: string; backward?: boolean };
  /** `length` em pixels abaixo do queixo (0 a 8). */
  beard?: { color: string; tip?: string; length: number };
  glasses?: 'clear' | 'dark';
  glassesFrame?: string;
  vest?: string; sleeves?: string; emblem?: string; headband?: string;
  wide?: boolean;
}

export interface CharacterConfig {
  id: string; name: string; description: string;
  /** Bordão exibido na seleção e falado no jogo. */
  catchphrase?: string;
  avatar: string;
  spriteSheet: { path: string; frameWidth: number; frameHeight: number };
  animations: Record<AnimationName, AnimationDef>;
  maxHealth: number; walkSpeed: number; runSpeed: number; jumpForce: number; damage: number; fireCooldown: number;
  special: { id: string; name: string; description: string; enabled: boolean; cooldown: number };
  audio: Record<AudioEvent, VoiceLine[]>;
  /** Aparência do sprite provisório gerado por código. */
  look: CharacterLook;
  voicePitch: number;
}
