/**
 * Trilha rock/metal chiptune, sintetizada na hora (sem arquivos): guitarra distorcida com power chords
 * e palm mute, baixo, guitarra solo com eco e bateria. Um arquivo em assets/audio/music/ tem prioridade.
 *
 * Notação de cada compasso (16 semicolcheias):
 * - gtr: tokens separados por espaço. `x` = palm mute (curto), `O` = acorde aberto (soa até o próximo token),
 *   com número opcional de semitons acima da tônica (`x3`, `O5`); `-` = segura; `.` = silêncio.
 * - lead/harm: notas (`E5`, `F#4`, `Bb5`), `-` segura, `.` silêncio.
 * - kick/snare/hat: 16 caracteres, `x` toca, `.` não toca. `crash` toca o prato no início do compasso.
 */
export type SongName = 'level' | 'boss';

interface Bar { chord: string; gtr: string; kick: string; snare: string; hat: string; lead?: string; harm?: string; crash?: boolean }
interface Song { bpm: number; loopFrom: number; bars: Bar[] }

// ---------- Composição ----------
const GALLOP = 'x . x x x . x x x . x x x . x x';
const D8 = { kick: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' };
const ROCK = { kick: 'x.....x.x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' };
const HALF = { kick: 'x..x..x.x..x..x.', snare: '........x.......', hat: 'x...x...x...x...' };
const RIFF_B = 'x x . x3 x . x5 . x x . x7 x6 x5 x3 .';
const HALF_GTR = 'x . . x . . x . x . . x . . x .';

const LEVEL: Song = {
  bpm: 150, loopFrom: 2,
  bars: [
    // Introdução
    { chord: 'E2', gtr: 'x x x x x x x x x x x x x x x x', kick: '................', snare: '................', hat: 'x.x.x.x.x.x.x.x.' },
    { chord: 'E2', gtr: 'x x x x x x x x O - - - - - - -', kick: 'x.......x.......', snare: '........x.xxxxxx', hat: '................' },
    // A: galope
    { chord: 'E2', gtr: GALLOP, ...D8, crash: true },
    { chord: 'E2', gtr: GALLOP, ...D8 },
    { chord: 'C2', gtr: GALLOP, ...D8 },
    { chord: 'D2', gtr: GALLOP, ...D8 },
    // A2: galope com duas guitarras solo
    { chord: 'E2', gtr: GALLOP, ...D8, crash: true, lead: 'B4 - E5 - F#5 - G5 - F#5 - E5 - D5 - E5 -', harm: 'G4 - B4 - D5 - E5 - D5 - B4 - A4 - B4 -' },
    { chord: 'E2', gtr: GALLOP, ...D8, lead: 'G5 - F#5 - E5 - D5 - E5 - - - - - - -', harm: 'E5 - D5 - B4 - A4 - B4 - - - - - - -' },
    { chord: 'C2', gtr: GALLOP, ...D8, lead: 'E5 - - - G5 - - - F#5 - E5 - D5 - C5 -', harm: 'C5 - - - E5 - - - D5 - C5 - B4 - A4 -' },
    { chord: 'D2', gtr: GALLOP, ...D8, lead: 'D5 - - - - - - - F#5 - - - A5 - - -', harm: 'A4 - - - - - - - D5 - - - F#5 - - -' },
    // B: riff pesado
    { chord: 'E2', gtr: RIFF_B, ...ROCK, crash: true },
    { chord: 'E2', gtr: RIFF_B, ...ROCK },
    { chord: 'G2', gtr: 'x x . x x . x3 . x x . x x x2 x .', ...ROCK },
    { chord: 'A2', gtr: 'x x . x x . x3 . O - - - O2 - - -', ...ROCK, snare: '....x.......x.xx' },
    // Refrão
    { chord: 'E2', gtr: 'O - - - - - - - O - - - O - - -', ...ROCK, crash: true, lead: 'E5 - - - G5 - - - B5 - A5 - G5 - E5 -' },
    { chord: 'C2', gtr: 'O - - - - - - - O - - - O - - -', ...ROCK, lead: 'G5 - - - E5 - - - C5 - D5 - E5 - - -' },
    { chord: 'G2', gtr: 'O - - - - - - - O - - - O - - -', ...ROCK, lead: 'D5 - - - B4 - - - G4 - A4 - B4 - D5 -' },
    { chord: 'D2', gtr: 'O - - - - - - - O - - - O - - -', ...ROCK, lead: 'F#5 - - - - - E5 - D5 - - - A4 - - -' },
    { chord: 'E2', gtr: 'O - - - - - - - O - - - O - - -', ...ROCK, crash: true, lead: 'E5 - - - G5 - - - B5 - A5 - G5 - E5 -', harm: 'B4 - - - E5 - - - G5 - F#5 - E5 - B4 -' },
    { chord: 'C2', gtr: 'O - - - - - - - O - - - O - - -', ...ROCK, lead: 'G5 - - - E5 - - - C6 - B5 - A5 - - -', harm: 'E5 - - - C5 - - - G5 - G5 - E5 - - -' },
    { chord: 'G2', gtr: 'O - - - - - - - O - - - O - - -', ...ROCK, lead: 'B5 - - - A5 - - - G5 - F#5 - G5 - A5 -', harm: 'G5 - - - E5 - - - D5 - D5 - D5 - E5 -' },
    { chord: 'B2', gtr: 'O - - - - - - - O - - - O - O -', ...ROCK, snare: '....x.......xxxx', lead: 'B5 - - - - - - - - - - - . . . .', harm: 'F#5 - - - - - - - - - - - . . . .' },
    // Breakdown
    { chord: 'E2', gtr: HALF_GTR, ...HALF, crash: true },
    { chord: 'E2', gtr: 'x . . x . . x . x1 . . x1 x3 x1 x .', ...HALF, snare: '........x...xxxx' },
  ],
};

const BOSS_RIFF = 'x x x1 x x x3 x x x1 x x x6 x5 x3 x1 x';
const BLAST = { kick: 'xxxxxxxxxxxxxxxx', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' };
const STABS = 'O - - - O1 - - - O6 - - - O5 - O1 -';

const BOSS: Song = {
  bpm: 180, loopFrom: 1,
  bars: [
    { chord: 'E2', gtr: 'O - - - - - - - O1 - - - O6 - - -', kick: 'x.......x.......', snare: '............xxxx', hat: '................', crash: true },
    { chord: 'E2', gtr: BOSS_RIFF, ...BLAST, crash: true },
    { chord: 'E2', gtr: BOSS_RIFF, ...BLAST },
    { chord: 'E2', gtr: BOSS_RIFF, ...BLAST },
    { chord: 'E2', gtr: 'x x x1 x x x3 x x O6 - - - O5 - - -', ...BLAST },
    { chord: 'E2', gtr: STABS, ...BLAST, crash: true, lead: 'E6 - - - F6 - - - Bb5 - - - A5 - F5 -' },
    { chord: 'E2', gtr: STABS, ...BLAST, lead: 'E5 - F5 - G5 - Bb5 - A5 - G5 - F5 - E5 -' },
    { chord: 'G2', gtr: 'O - - - O1 - - - O6 - - - O4 - O1 -', ...BLAST, crash: true, lead: 'G5 - - - Ab5 - - - Db6 - - - C6 - Ab5 -' },
    { chord: 'F2', gtr: 'O - - - - - - - O - - - O - O -', ...BLAST, snare: '....x.......xxxx', lead: 'F5 - - - E5 - - - F5 - - - E5 - - -' },
    { chord: 'E2', gtr: BOSS_RIFF, ...BLAST, crash: true },
    { chord: 'E2', gtr: 'x x x1 x x x3 x x x1 x x x6 O5 - - -', ...BLAST },
    { chord: 'E2', gtr: HALF_GTR, ...HALF, crash: true },
    { chord: 'E2', gtr: 'x . . x1 . . x . x6 . . x5 x3 x1 x .', ...HALF, snare: '........x...xxxx' },
  ],
};

export const SONGS: Record<SongName, Song> = { level: LEVEL, boss: BOSS };

// ---------- Notas ----------
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const cache = new Map<string, number>();
/** Frequência de uma nota como "F#4" ou "Bb5". */
export function noteHz(name: string): number {
  let hz = cache.get(name);
  if (hz === undefined) {
    const m = /^([A-G])(#|b)?(\d)$/.exec(name);
    if (!m) throw new Error(`Nota inválida: ${name}`);
    const midi = 12 * (Number(m[3]) + 1) + SEMI[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    hz = 440 * 2 ** ((midi - 69) / 12);
    cache.set(name, hz);
  }
  return hz;
}

interface Event { step: number; length: number; token: string }
/** Converte uma linha de tokens em eventos com duração (em semicolcheias, até o fim do compasso). */
export function parseLine(line: string): Event[] {
  const tokens = line.trim().split(/\s+/);
  if (tokens.length !== 16) throw new Error(`Compasso precisa de 16 tokens: "${line}"`);
  const events: Event[] = [];
  tokens.forEach((token, step) => {
    if (token === '-' || token === '.') return;
    let length = 1;
    while (step + length < 16 && tokens[step + length] === '-') length++;
    events.push({ step, length, token });
  });
  return events;
}

interface CompiledBar { root: number; gtr: Event[]; lead: Event[]; harm: Event[]; kick: string; snare: string; hat: string; crash: boolean }
function compile(song: Song): CompiledBar[] {
  return song.bars.map((bar) => {
    for (const d of [bar.kick, bar.snare, bar.hat]) if (d.length !== 16) throw new Error(`Bateria precisa de 16 passos: "${d}"`);
    return {
      root: noteHz(bar.chord), gtr: parseLine(bar.gtr), lead: bar.lead ? parseLine(bar.lead) : [], harm: bar.harm ? parseLine(bar.harm) : [],
      kick: bar.kick, snare: bar.snare, hat: bar.hat, crash: !!bar.crash,
    };
  });
}
const COMPILED = new Map<SongName, CompiledBar[]>();
const compiled = (name: SongName) => { let c = COMPILED.get(name); if (!c) { c = compile(SONGS[name]); COMPILED.set(name, c); } return c; };

export const stepSeconds = (name: SongName): number => 60 / SONGS[name].bpm / 4;

/** Compasso tocado no passo global `step` (a introdução toca uma vez; depois repete a partir de loopFrom). */
export function barAt(name: SongName, step: number): number {
  const { bars, loopFrom } = SONGS[name];
  const bar = Math.floor(step / 16);
  return bar < bars.length ? bar : loopFrom + ((bar - bars.length) % (bars.length - loopFrom));
}

// ---------- Instrumentos ----------
function distortion(ctx: BaseAudioContext, amount: number): WaveShaperNode {
  const shaper = ctx.createWaveShaper(), n = 1024, curve = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i * 2) / n - 1; curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x)); }
  shaper.curve = curve; shaper.oversample = '2x';
  return shaper;
}

/** Instrumentos ligados a uma saída. Criado a cada música; parar = silenciar e desligar a saída. */
class Band {
  readonly out: GainNode;
  private guitar: GainNode;
  private lead: GainNode;
  private drums: GainNode;
  private noise: AudioBuffer;

  constructor(private ctx: BaseAudioContext, destination: AudioNode) {
    this.out = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.15;
    this.out.connect(comp).connect(destination);

    // Guitarra base: distorção forte e "caixa" de amplificador (passa-altas + passa-baixas + realce de médios).
    this.guitar = ctx.createGain(); this.guitar.gain.value = 0.9;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
    const cab = ctx.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3800; cab.Q.value = 0.9;
    const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1500; mid.gain.value = 4;
    const gtrOut = ctx.createGain(); gtrOut.gain.value = 0.16;
    this.guitar.connect(distortion(ctx, 60)).connect(hp).connect(cab).connect(mid).connect(gtrOut).connect(this.out);

    // Guitarra solo: menos distorção e eco.
    this.lead = ctx.createGain(); this.lead.gain.value = 0.8;
    const leadTone = ctx.createBiquadFilter(); leadTone.type = 'lowpass'; leadTone.frequency.value = 4200;
    const leadOut = ctx.createGain(); leadOut.gain.value = 0.15;
    this.lead.connect(distortion(ctx, 12)).connect(leadTone).connect(leadOut).connect(this.out);
    const delay = ctx.createDelay(1); delay.delayTime.value = 0.3;
    const feedback = ctx.createGain(); feedback.gain.value = 0.28;
    const wet = ctx.createGain(); wet.gain.value = 0.35;
    leadOut.connect(delay).connect(feedback).connect(delay);
    delay.connect(wet).connect(this.out);

    this.drums = ctx.createGain(); this.drums.gain.value = 0.85; this.drums.connect(this.out);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  private env(at: number, peak: number, length: number, release = 0.03): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + 0.004);
    g.gain.setValueAtTime(peak, at + Math.max(0.005, length - release));
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    return g;
  }

  private osc(type: OscillatorType, hz: number, at: number, length: number, into: AudioNode, detune = 0): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.value = hz; o.detune.value = detune;
    o.connect(into); o.start(at); o.stop(at + length + 0.02);
    return o;
  }

  /** Power chord (tônica, quinta e oitava), dobrado e levemente desafinado para engrossar. */
  powerChord(root: number, at: number, length: number, palm: boolean): void {
    const dur = palm ? Math.min(length, 0.11) : length;
    const tone = this.ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = palm ? 900 : 2600;
    const g = this.env(at, palm ? 0.5 : 0.42, dur, palm ? 0.06 : 0.05);
    g.connect(tone).connect(this.guitar);
    for (const semis of [0, 7, 12]) for (const cents of [-9, 9]) this.osc('sawtooth', root * 2 ** (semis / 12), at, dur, g, cents);
    // Baixo uma oitava abaixo, segue a guitarra.
    const bass = this.env(at, 0.24, Math.min(length, palm ? 0.14 : length), 0.04);
    const bassTone = this.ctx.createBiquadFilter(); bassTone.type = 'lowpass'; bassTone.frequency.value = 520;
    bass.connect(bassTone).connect(this.out);
    this.osc('square', root / 2, at, length, bass);
    this.osc('triangle', root / 2, at, length, bass);
  }

  leadNote(hz: number, at: number, length: number, level = 1): void {
    const g = this.env(at, 0.5 * level, length, Math.min(0.08, length / 3));
    g.connect(this.lead);
    const voice = this.osc('sawtooth', hz, at, length, g);
    this.osc('square', hz, at, length, g, 6);
    // Vibrato que entra depois do ataque, como um guitarrista segurando a nota.
    if (length > 0.25) {
      const lfo = this.ctx.createOscillator(), depth = this.ctx.createGain();
      lfo.frequency.value = 6; depth.gain.setValueAtTime(0, at); depth.gain.linearRampToValueAtTime(18, at + 0.2);
      lfo.connect(depth).connect(voice.detune); lfo.start(at); lfo.stop(at + length + 0.02);
    }
  }

  private noiseHit(at: number, length: number, type: BiquadFilterType, hz: number, peak: number, q = 0.7): void {
    const src = this.ctx.createBufferSource(); src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    src.connect(f).connect(g).connect(this.drums); src.start(at, Math.random() * 0.4); src.stop(at + length + 0.02);
  }

  kick(at: number): void {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(160, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.11);
    g.gain.setValueAtTime(0.95, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
    o.connect(g).connect(this.drums); o.start(at); o.stop(at + 0.26);
    this.noiseHit(at, 0.012, 'highpass', 3000, 0.25);
  }

  snare(at: number): void {
    this.noiseHit(at, 0.17, 'bandpass', 1900, 0.55, 0.6);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(200, at); o.frequency.exponentialRampToValueAtTime(140, at + 0.08);
    g.gain.setValueAtTime(0.35, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
    o.connect(g).connect(this.drums); o.start(at); o.stop(at + 0.12);
  }

  hat(at: number): void { this.noiseHit(at, 0.035, 'highpass', 7500, 0.16); }
  crash(at: number): void { this.noiseHit(at, 1.3, 'highpass', 4200, 0.3); }
}

/** Agenda tudo o que toca no passo global `step`, no instante `at`. */
function playStep(band: Band, name: SongName, step: number, at: number): void {
  const bar = compiled(name)[barAt(name, step)]!;
  const s = step % 16, dt = stepSeconds(name);
  if (s === 0 && bar.crash) band.crash(at);
  if (bar.kick[s] === 'x') band.kick(at);
  if (bar.snare[s] === 'x') band.snare(at);
  if (bar.hat[s] === 'x') band.hat(at);
  for (const e of bar.gtr) if (e.step === s) {
    const semis = Number(e.token.slice(1) || 0);
    band.powerChord(bar.root * 2 ** (semis / 12), at, e.length * dt, e.token[0] === 'x');
  }
  for (const e of bar.lead) if (e.step === s) band.leadNote(noteHz(e.token), at, e.length * dt);
  for (const e of bar.harm) if (e.step === s) band.leadNote(noteHz(e.token), at, e.length * dt, 0.75);
}

/** Toca uma música em loop no AudioContext do jogo, agendando um pouco à frente. */
export class MusicPlayer {
  private band: Band | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private ctx: AudioContext, private destination: AudioNode) {}

  play(name: SongName): void {
    this.stop();
    const band = new Band(this.ctx, this.destination);
    this.band = band;
    let step = 0, next = this.ctx.currentTime + 0.08;
    const dt = stepSeconds(name);
    const tick = () => {
      if (next < this.ctx.currentTime) next = this.ctx.currentTime + 0.05;
      while (next < this.ctx.currentTime + 0.25) { playStep(band, name, step, next); step++; next += dt; }
    };
    tick();
    this.timer = setInterval(tick, 60);
  }

  stop(): void {
    clearInterval(this.timer);
    const band = this.band;
    if (!band) return;
    this.band = null;
    const now = this.ctx.currentTime;
    band.out.gain.setValueAtTime(band.out.gain.value, now);
    band.out.gain.linearRampToValueAtTime(0, now + 0.08);
    setTimeout(() => band.out.disconnect(), 400);
  }
}

/** Agenda `seconds` de uma música de uma vez (usado para gerar amostras com OfflineAudioContext). */
export function renderSong(ctx: BaseAudioContext, destination: AudioNode, name: SongName, seconds: number): void {
  const band = new Band(ctx, destination), dt = stepSeconds(name);
  for (let step = 0; step * dt < seconds; step++) playStep(band, name, step, 0.05 + step * dt);
}
