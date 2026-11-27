import { voiceLines } from './lines';
import type { AudioEvent, CharacterConfig, CharacterLook } from './types';

type Stats = Partial<Pick<CharacterConfig, 'maxHealth' | 'walkSpeed' | 'runSpeed' | 'jumpForce' | 'damage' | 'fireCooldown' | 'voicePitch'>>;
interface Spec extends Stats { id: string; name: string; description: string; look: CharacterLook; catchphrase?: string; texts?: Partial<Record<AudioEvent, string[]>> }

/** Preenche o que é comum a todos (animações, atributos padrão, caminhos de arquivos). */
export function defineCharacter({ texts, ...spec }: Spec): CharacterConfig {
  return {
    avatar: `assets/characters/${spec.id}-avatar.png`,
    spriteSheet: { path: `assets/characters/${spec.id}.png`, frameWidth: 32, frameHeight: 40 },
    animations: {
      idle: { frames: [0, 1], fps: 2, loop: true },
      walk: { frames: [2, 3, 4, 5], fps: 8, loop: true },
      run: { frames: [6, 7, 8, 9], fps: 12, loop: true },
      jump: { frames: [10], fps: 1, loop: false },
      crouch: { frames: [11], fps: 1, loop: false },
      shoot: { frames: [12, 13], fps: 14, loop: true },
      crouchShoot: { frames: [14, 11], fps: 14, loop: true },
      hurt: { frames: [15], fps: 1, loop: false },
      death: { frames: [16, 17, 18], fps: 4, loop: false },
    },
    maxHealth: 100, walkSpeed: 85, runSpeed: 145, jumpForce: 340, damage: 10, fireCooldown: 0.18, voicePitch: 1,
    special: { id: 'none', name: 'Em breve', description: 'Habilidade especial reservada para versões futuras.', enabled: false, cooldown: 0 },
    audio: voiceLines(spec.id, texts, spec.catchphrase),
    ...spec,
  };
}
