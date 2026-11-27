/** Fala textos com a voz do próprio aparelho (Web Speech API), quando não há arquivo gravado. */
export interface SpeakOptions { lang: string; pitch: number; rate: number; volume: number; onEnd: () => void; onFail: () => void }

export class Speech {
  private current: SpeechSynthesisUtterance | null = null;

  private get synth(): SpeechSynthesis | undefined {
    return typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined' ? speechSynthesis : undefined;
  }

  /** Retorna false se o aparelho não tiver como falar o idioma. */
  speak(text: string, options: SpeakOptions): boolean {
    const synth = this.synth;
    if (!synth) return false;
    const voices = synth.getVoices();
    const normalize = (lang: string) => lang.toLowerCase().replace('_', '-');
    const wanted = normalize(options.lang);
    const voice = voices.find((v) => normalize(v.lang) === wanted) ?? voices.find((v) => normalize(v.lang).startsWith(wanted.slice(0, 2)));
    // Lista vazia pode significar "ainda carregando": tenta assim mesmo.
    if (voices.length > 0 && !voice) return false;
    this.stop();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.lang;
    if (voice) utterance.voice = voice;
    utterance.pitch = options.pitch; utterance.volume = options.volume; utterance.rate = options.rate;
    utterance.onend = () => { if (this.current === utterance) { this.current = null; options.onEnd(); } };
    utterance.onerror = () => { if (this.current === utterance) { this.current = null; options.onFail(); } };
    this.current = utterance;
    synth.speak(utterance);
    return true;
  }

  stop(): void {
    this.current = null;
    this.synth?.cancel();
  }
}
