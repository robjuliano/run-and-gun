import { AUDIO_EVENTS, type AudioEvent, type VoiceLine } from '../../config/characters/types';

export interface VoiceRule { priority: number; cooldown: number; chance: number }
export const VOICE_RULES: Record<AudioEvent, VoiceRule> = {
  select: { priority: 3, cooldown: 0.5, chance: 1 },
  levelStart: { priority: 3, cooldown: 1, chance: 1 },
  shoot: { priority: 0, cooldown: 9, chance: 0.12 },
  damage: { priority: 2, cooldown: 3, chance: 0.7 },
  enemyDefeated: { priority: 1, cooldown: 6, chance: 0.5 },
  lowHealth: { priority: 3, cooldown: 12, chance: 1 },
  bossEncounter: { priority: 4, cooldown: 5, chance: 1 },
  death: { priority: 5, cooldown: 0, chance: 1 },
  victory: { priority: 5, cooldown: 0, chance: 1 },
  idle: { priority: 0, cooldown: 15, chance: 1 },
};
export const GLOBAL_GAP = 0.8;
export const DEFAULT_LINE_SECONDS = 1.3;

export interface VoiceChoice { event: AudioEvent; line: VoiceLine; index: number; interrupt: boolean }

/** Decide se e qual fala toca: sorteio sem repetição seguida, cooldown por evento e sem sobreposição. */
export class VoiceDirector {
  private readyAt = new Map<AudioEvent, number>();
  private lastIndex = new Map<AudioEvent, number>();
  private busyUntil = 0;
  private currentPriority = -1;

  constructor(private lines: Record<AudioEvent, VoiceLine[]>, private random: () => number = Math.random) {}

  request(event: AudioEvent, now: number): VoiceChoice | null {
    const options = this.lines[event] ?? [];
    const rule = VOICE_RULES[event];
    if (!AUDIO_EVENTS.includes(event) || options.length === 0) return null;
    if (now < (this.readyAt.get(event) ?? 0)) return null;
    const busy = now < this.busyUntil;
    // Só uma fala mais importante interrompe a atual.
    if (busy && rule.priority <= this.currentPriority) return null;
    if (!busy && now < this.busyUntil + GLOBAL_GAP && this.busyUntil > 0 && rule.priority < 3) return null;
    if (this.random() >= rule.chance) return null;
    const last = this.lastIndex.get(event);
    const candidates = options.map((_, i) => i).filter((i) => options.length === 1 || i !== last);
    const index = candidates[Math.min(candidates.length - 1, Math.floor(this.random() * candidates.length))]!;
    this.lastIndex.set(event, index);
    this.readyAt.set(event, now + rule.cooldown);
    this.busyUntil = now + DEFAULT_LINE_SECONDS;
    this.currentPriority = rule.priority;
    return { event, line: options[index]!, index, interrupt: busy };
  }

  /** Ajusta a ocupação quando a duração real do arquivo é conhecida. */
  setDuration(now: number, seconds: number, priority?: number): void {
    this.busyUntil = now + seconds;
    if (priority !== undefined) this.currentPriority = priority;
  }
}
