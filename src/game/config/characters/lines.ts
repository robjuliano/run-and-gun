import type { AudioEvent, VoiceLine } from './types';

const FILE_NAMES: Record<AudioEvent, string> = {
  select: 'select', levelStart: 'level-start', shoot: 'shoot', damage: 'damage', enemyDefeated: 'enemy-defeated',
  lowHealth: 'low-health', bossEncounter: 'boss', death: 'death', victory: 'victory', idle: 'idle',
};

const DEFAULT_TEXTS: Record<AudioEvent, string[]> = {
  select: ['Bora!', 'Deixa comigo!'], levelStart: ['Partiu quebrada!', 'Hoje tem!'], shoot: ['Toma!', 'Segura essa!'],
  damage: ['Ai!', 'Aí não!', 'Na barba não!'], enemyDefeated: ['Um a menos!', 'Chora!', 'Próximo!'],
  lowHealth: ['Tô só o pó...', 'Cadê a coxinha?'], bossEncounter: ['Ih, rapaz...', 'É o chefe!'],
  death: ['Fui de base...', 'Cuidem da minha barba...'], victory: ['É CAMPEÃO!', 'Fácil demais!'], idle: ['Vai ficar parado?', 'Dormiu no controle?'],
};

/**
 * Monta as falas de um personagem: textos provisórios (substitua pelos bordões reais em `custom`)
 * e os caminhos assets/audio/voices/<id>/<evento>-<n>.mp3.
 */
export function voiceLines(id: string, custom: Partial<Record<AudioEvent, string[]>> = {}, catchphrase?: string): Record<AudioEvent, VoiceLine[]> {
  // O bordão é a única fala na seleção, no início e na vitória, e entra no sorteio ao derrotar inimigos.
  const signature: Partial<Record<AudioEvent, string[]>> = catchphrase
    ? { select: [catchphrase], levelStart: [catchphrase], victory: [catchphrase], enemyDefeated: [catchphrase, ...DEFAULT_TEXTS.enemyDefeated] }
    : {};
  const entries = (Object.keys(FILE_NAMES) as AudioEvent[]).map((event) => [
    event,
    (custom[event] ?? signature[event] ?? DEFAULT_TEXTS[event]).map((text, i) => ({ text, file: `assets/audio/voices/${id}/${FILE_NAMES[event]}-${i + 1}.mp3` })),
  ]);
  return Object.fromEntries(entries) as Record<AudioEvent, VoiceLine[]>;
}
