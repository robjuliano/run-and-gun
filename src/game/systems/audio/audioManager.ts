import type { AssetStore } from '../../render/assets';
import type { CharacterConfig } from '../../config/characters';
import type { AudioEvent } from '../../config/characters/types';
import type { Settings } from '../../utils/settings';
import { VoiceDirector, type VoiceChoice } from './voiceDirector';
import type { SfxName } from './eventMap';
import { Speech } from './speech';
import { scream, type ScreamKind } from './scream';
import { MusicPlayer } from './music';
import { languageLocale, localizedVoice } from '../../utils/i18n';

const SCREAMS: Partial<Record<AudioEvent, ScreamKind>> = { damage: 'yelp', death: 'death', victory: 'cheer' };

type Channel = 'music' | 'sfx' | 'voice';
export type MusicTrack = 'level' | 'boss';

// frequência inicial, frequência final, duração, onda, volume
const TONES: Record<Exclude<SfxName, 'explosion'>, [number, number, number, OscillatorType, number]> = {
  shoot: [620, 120, 0.07, 'square', 0.14], enemyShot: [300, 90, 0.12, 'sawtooth', 0.14], jump: [220, 520, 0.13, 'square', 0.12],
  hit: [180, 70, 0.05, 'triangle', 0.25], hurt: [240, 60, 0.28, 'sawtooth', 0.3], pickup: [520, 1300, 0.22, 'square', 0.18],
  gate: [330, 990, 0.35, 'triangle', 0.3], ui: [700, 900, 0.06, 'square', 0.15],
};

/** WebAudio com três canais independentes. Sem arquivo personalizado, sintetiza o som. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private gains = {} as Record<Channel, GainNode>;
  private buffers = new Map<string, AudioBuffer | null>();
  private director!: VoiceDirector;
  private voiceNodes: AudioScheduledSourceNode[] = [];
  private speech = new Speech();
  private voiceRequest = 0;
  private lastSfx = new Map<SfxName, number>();
  private track: MusicTrack | null = null;
  private music: MusicPlayer | null = null;
  private musicSource: AudioBufferSourceNode | null = null;
  private noise: AudioBuffer | null = null;
  private clock = () => performance.now() / 1000;
  private pitch = 1;
  private catchphrase?: string;
  onSubtitle: (text: string) => void = () => {};

  constructor(private assets: AssetStore, private settings: Settings) {}

  /** Navegadores só liberam áudio após um gesto do usuário. */
  unlock(): void {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return;
      this.ctx = new AudioContext();
      for (const channel of ['music', 'sfx', 'voice'] as const) {
        const gain = this.ctx.createGain(); gain.connect(this.ctx.destination); this.gains[channel] = gain;
      }
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.applySettings();
      if (this.track) { const t = this.track; this.track = null; this.playMusic(t); }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
  }

  applySettings(): void {
    if (!this.ctx) return;
    this.gains.music.gain.value = this.settings.music * 0.5;
    this.gains.sfx.gain.value = this.settings.sfx;
    this.gains.voice.gain.value = this.settings.voice;
  }

  setCharacter(character: CharacterConfig): void {
    this.director = new VoiceDirector(character.audio);
    this.pitch = character.voicePitch;
    this.catchphrase = character.catchphrase;
  }

  sfx(name: SfxName): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - (this.lastSfx.get(name) ?? -1) < 0.05) return;
    this.lastSfx.set(name, now);
    void this.load(`assets/audio/sfx/${name}`).then((buffer) => {
      if (buffer) { this.playBuffer(buffer, 'sfx'); return; }
      if (name === 'explosion') {
        const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
        source.buffer = this.noise; filter.type = 'lowpass'; filter.frequency.value = 900;
        gain.gain.setValueAtTime(0.5, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        source.connect(filter).connect(gain).connect(this.gains.sfx); source.start(); source.stop(ctx.currentTime + 0.4);
      } else {
        const [from, to, length, wave, volume] = TONES[name];
        this.tone('sfx', from, to, ctx.currentTime, length, wave, volume);
      }
    });
  }

  /** Ordem de preferência: arquivo gravado, voz do aparelho, balbucio sintetizado. */
  voice(event: AudioEvent): VoiceChoice | null {
    const choice = this.director?.request(event, this.clock());
    if (!choice) return null;
    if (choice.interrupt) this.stopVoices();
    choice.line = localizedVoice(choice.line, this.catchphrase);
    const { text, file, lang } = choice.line;
    if (this.settings.subtitles && text) this.onSubtitle(text);
    if (this.settings.voice <= 0) return choice;
    const request = ++this.voiceRequest;
    // Estimativa de duração para não sobrepor falas.
    if (text) this.director.setDuration(this.clock(), 0.6 + text.length * 0.07);
    const funny = this.settings.funnyVoice;
    const speak = () => {
      const kind = funny ? SCREAMS[event] : undefined;
      if (kind && this.ctx) {
        this.voiceNodes.push(...scream(this.ctx, this.gains.voice, kind, this.pitch));
        // Ao apanhar, só o grito; na morte e na vitória o texto vem depois dele.
        if (kind === 'yelp') return;
      }
      const spoken = !!text && this.speech.speak(text, {
        lang: lang ?? 'pt-BR', volume: this.settings.voice,
        // Voz fina: tom no máximo (com pequena diferença entre personagens) e fala acelerada.
        pitch: funny ? Math.min(2, 1.8 * this.pitch) : this.pitch, rate: funny ? 1.25 : 1.05,
        onEnd: () => this.director.setDuration(this.clock(), 0),
        onFail: () => this.babble(choice),
      });
      if (!spoken) this.babble(choice);
    };
    const hasFile = !!file && !!this.assets.url(file);
    // Sem arquivo, fala na hora (alguns celulares exigem que seja logo após o toque).
    if (!hasFile || !this.ctx) { speak(); return choice; }
    void this.load(file).then((buffer) => {
      if (request !== this.voiceRequest) return;
      if (!buffer) { speak(); return; }
      this.director.setDuration(this.clock(), buffer.duration);
      const source = this.playBuffer(buffer, 'voice');
      // Gravações também ficam finas ("esquilo") no modo Voz Fina.
      if (funny) { source.playbackRate.value = 1.45; this.director.setDuration(this.clock(), buffer.duration / 1.45); }
      this.voiceNodes.push(source);
    });
    return choice;
  }

  /** Avisos do cenário têm prioridade sobre as falas comuns do personagem. */
  announce(text: string, file: string, lang = languageLocale()): void {
    this.stopVoices();
    const request = this.voiceRequest;
    this.director?.setDuration(this.clock(), 2, 4);
    if (this.settings.subtitles) this.onSubtitle(text);
    if (this.settings.voice <= 0) return;
    const speak = () => this.speech.speak(text, {
      lang, pitch: 1, rate: 1.05, volume: this.settings.voice,
      onEnd: () => {}, onFail: () => {},
    });
    if (!this.ctx) { speak(); return; }
    void this.load(file).then((buffer) => {
      if (request !== this.voiceRequest) return;
      if (!buffer) { speak(); return; }
      this.director?.setDuration(this.clock(), buffer.duration);
      this.voiceNodes.push(this.playBuffer(buffer, 'voice'));
    });
  }

  private babble(choice: VoiceChoice): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const syllables = Math.min(6, Math.max(2, Math.round((choice.line.text?.length ?? 8) / 4)));
    for (let i = 0; i < syllables; i++) {
      const base = (170 + ((i * 67 + choice.index * 41) % 130)) * this.pitch * (this.settings.funnyVoice ? 3 : 1);
      this.voiceNodes.push(this.tone('voice', base, base * 0.8, ctx.currentTime + i * 0.09, 0.075, 'square', 0.09));
    }
  }

  stopVoices(): void {
    this.voiceRequest++;
    this.speech.stop();
    for (const node of this.voiceNodes) { try { node.stop(); } catch { /* já parou */ } }
    this.voiceNodes = [];
  }

  playMusic(track: MusicTrack | null): void {
    if (this.track === track) return;
    this.track = track;
    this.music?.stop();
    this.musicSource?.stop(); this.musicSource = null;
    const ctx = this.ctx;
    if (!ctx || !track) return;
    void this.load(`assets/audio/music/${track}`).then((buffer) => {
      if (this.track !== track) return;
      if (buffer) { this.musicSource = this.playBuffer(buffer, 'music'); this.musicSource.loop = true; return; }
      // Sem arquivo: trilha rock/metal sintetizada (systems/audio/music.ts).
      this.music ??= new MusicPlayer(ctx, this.gains.music);
      this.music.play(track);
    });
  }

  suspend(): void { this.stopVoices(); void this.ctx?.suspend().catch(() => {}); }
  resume(): void { void this.ctx?.resume().catch(() => {}); }

  private tone(channel: Channel, from: number, to: number, at: number, length: number, wave: OscillatorType, volume: number): OscillatorNode {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, at); osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + length);
    gain.gain.setValueAtTime(volume, at); gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(gain).connect(this.gains[channel]); osc.start(at); osc.stop(at + length + 0.02);
    return osc;
  }

  private playBuffer(buffer: AudioBuffer, channel: Channel): AudioBufferSourceNode {
    const source = this.ctx!.createBufferSource();
    source.buffer = buffer; source.connect(this.gains[channel]); source.start();
    return source;
  }

  /** Aceita caminho com ou sem extensão. Ausente ou corrompido = null (usa o sintetizado). */
  private async load(path: string | undefined): Promise<AudioBuffer | null> {
    if (!path || !this.ctx) return null;
    const cached = this.buffers.get(path);
    if (cached !== undefined) return cached;
    const url = [path, `${path}.mp3`, `${path}.ogg`, `${path}.wav`, `${path}.m4a`].map((p) => this.assets.url(p)).find(Boolean);
    let buffer: AudioBuffer | null = null;
    if (url) {
      try { buffer = await this.ctx.decodeAudioData(await (await fetch(url)).arrayBuffer()); }
      catch { console.warn(`Áudio inválido, usando sintetizado: ${path}`); }
    }
    this.buffers.set(path, buffer);
    return buffer;
  }
}
