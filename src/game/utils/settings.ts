import { LANGUAGES, type Language } from './i18n';
export interface Settings { language: Language; music: number; sfx: number; voice: number; subtitles: boolean; funnyVoice: boolean; characterId: string; /** Nome usado no ranking ('' = ainda não informado). */ playerName: string }
export const DEFAULT_SETTINGS: Settings = { language: 'pt', music: 0.6, sfx: 0.8, voice: 0.9, subtitles: true, funnyVoice: true, characterId: 'rob', playerName: '' };
const KEY = 'quebrada.settings.v1'; // chave mantida do nome antigo do jogo para não perder o que já foi salvo
type Store = Pick<Storage, 'getItem' | 'setItem'>;

export function loadSettings(store?: Store): Settings {
  const result = { ...DEFAULT_SETTINGS };
  try {
    const saved = JSON.parse((store ?? localStorage).getItem(KEY) ?? '{}') as Record<string, unknown>;
    for (const key of ['music', 'sfx', 'voice'] as const) {
      const v = saved[key]; if (typeof v === 'number' && v >= 0 && v <= 1) result[key] = v;
    }
    for (const key of ['subtitles', 'funnyVoice'] as const) { const v = saved[key]; if (typeof v === 'boolean') result[key] = v; }
    if (typeof saved.characterId === 'string') result.characterId = saved.characterId;
    if (LANGUAGES.includes(saved.language as Language)) result.language = saved.language as Language;
    if (typeof saved.playerName === 'string' && saved.playerName.length <= 16) result.playerName = saved.playerName;
  } catch { /* armazenamento indisponível ou corrompido */ }
  return result;
}

export function saveSettings(settings: Settings, store?: Store): void {
  try { (store ?? localStorage).setItem(KEY, JSON.stringify(settings)); } catch { /* ignora */ }
}
