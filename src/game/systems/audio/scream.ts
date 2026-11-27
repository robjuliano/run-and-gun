/** Grito de desenho animado, sintetizado: voz fina que sobe, treme e despenca. Funciona em qualquer navegador. */
export type ScreamKind = 'yelp' | 'death' | 'cheer';

const SHAPES: Record<ScreamKind, { length: number; notes: [number, number][]; vibrato: number }> = {
  yelp: { length: 0.38, notes: [[0, 620], [0.3, 1250], [1, 800]], vibrato: 45 },
  death: { length: 1.25, notes: [[0, 800], [0.18, 1350], [0.55, 1150], [1, 260]], vibrato: 90 },
  cheer: { length: 0.8, notes: [[0, 600], [0.35, 900], [0.55, 760], [1, 1400]], vibrato: 55 },
};

export function scream(ctx: BaseAudioContext, out: AudioNode, kind: ScreamKind, pitch: number, volume = 0.3): AudioScheduledSourceNode[] {
  const { length, notes, vibrato } = SHAPES[kind];
  const at = ctx.currentTime, end = at + length;
  const voice = ctx.createOscillator(), wobble = ctx.createOscillator(), depth = ctx.createGain(), gain = ctx.createGain();
  voice.type = 'sawtooth';
  notes.forEach(([t, hz], i) => {
    if (i === 0) voice.frequency.setValueAtTime(hz * pitch, at);
    else voice.frequency.exponentialRampToValueAtTime(hz * pitch, at + t * length);
  });
  wobble.frequency.value = 13; depth.gain.value = vibrato; wobble.connect(depth).connect(voice.frequency);
  gain.gain.setValueAtTime(0.001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.03);
  gain.gain.setValueAtTime(volume, at + length * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.001, end);
  // Dois filtros imitam a boca aberta em "AAAH".
  for (const [hz, level] of [[1100, 1], [2700, 0.6]] as const) {
    const formant = ctx.createBiquadFilter(), mix = ctx.createGain();
    formant.type = 'bandpass'; formant.frequency.value = hz; formant.Q.value = 3; mix.gain.value = level * 2.2;
    voice.connect(formant).connect(mix).connect(gain);
  }
  gain.connect(out);
  for (const node of [voice, wobble]) { node.start(at); node.stop(end + 0.02); }
  return [voice, wobble];
}
