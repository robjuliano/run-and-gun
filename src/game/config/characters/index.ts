import { BABU, BEARDED666, BORGES, BRI, HEROS, JAQUES, JOSE, JULIO, LEANDRO, MIKE, ROB, SEJONES, TOOM } from './friends';
import { ROOKIE } from './rookie';
import { ANIMATION_NAMES, AUDIO_EVENTS, type CharacterConfig } from './types';

/** Para adicionar um personagem: crie o arquivo de configuração e inclua-o nesta lista. */
export const CHARACTERS: CharacterConfig[] = [ROB, JAQUES, JOSE, BRI, HEROS, LEANDRO, TOOM, BABU, BORGES, JULIO, SEJONES, BEARDED666, MIKE, ROOKIE];
export const DEFAULT_CHARACTER_ID = ROB.id;

export function getCharacter(id: string): CharacterConfig {
  return CHARACTERS.find((c) => c.id === id) ?? ROB;
}

export function validateCharacter(c: CharacterConfig): string[] {
  const errors: string[] = [];
  if (!/^[a-z0-9-]+$/.test(c.id)) errors.push('id deve usar letras minúsculas, números e hífen');
  if (!c.name.trim()) errors.push('nome vazio');
  for (const key of ['maxHealth', 'walkSpeed', 'runSpeed', 'jumpForce', 'damage', 'fireCooldown'] as const) {
    if (!(c[key] > 0)) errors.push(`${key} deve ser maior que zero`);
  }
  if (!(c.spriteSheet.frameWidth > 0 && c.spriteSheet.frameHeight > 0)) errors.push('frame inválido');
  for (const name of ANIMATION_NAMES) if (!c.animations[name]?.frames.length) errors.push(`animação ausente: ${name}`);
  for (const event of AUDIO_EVENTS) if (!Array.isArray(c.audio[event])) errors.push(`áudio ausente: ${event}`);
  return errors;
}
export type { CharacterConfig } from './types';
