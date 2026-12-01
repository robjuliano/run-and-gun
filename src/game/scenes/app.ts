import { FIXED_STEP } from '../config/balance';
import { getCharacter } from '../config/characters';
import { LEVELS, LEVEL_ORDER, DEFAULT_LEVEL_ID } from '../config/levels';
import type { GameEvent } from '../events/gameEvents';
import type { AssetStore } from '../render/assets';
import { Renderer } from '../render/renderer';
import { portraitCanvas } from '../render/portrait';
import { AudioManager } from '../systems/audio/audioManager';
import { SFX_FOR_EVENT, VOICE_FOR_EVENT } from '../systems/audio/eventMap';
import { bindInput } from '../systems/input/domBindings';
import { InputManager } from '../systems/input/inputManager';
import { fetchRanking, submitScore, type RankingQuery } from '../systems/ranking';
import { Simulation } from '../systems/simulation';
import { nearbyTent } from '../systems/hazards/tents';
import type { PlayerCommand } from '../types';
import { Screens } from '../ui/screens';
import { loadSettings, saveSettings, type Settings } from '../utils/settings';
import { Progression } from '../systems/progression';
import { getLanguage, setLanguage, languageLocale, t } from '../utils/i18n';
import { FlightSimulation } from '../systems/flight';
import { drawFlight } from '../render/flightRenderer';

export type Scene = 'menu' | 'select' | 'settings' | 'controls' | 'ranking' | 'campaign' | 'progress' | 'playing' | 'paused' | 'result' | 'flight-intro' | 'flight' | 'flight-result';
const LOCAL_PLAYER = 'player-1';

/** Gerencia as cenas e o laço principal. Existe um único requestAnimationFrame por aplicação. */
export class App {
  scene: Scene = 'menu';
  sim: Simulation | null = null;
  flight: FlightSimulation | null = null;
  readonly settings: Settings = loadSettings();
  readonly progression = new Progression();
  readonly input = new InputManager();
  readonly audio: AudioManager;
  readonly renderer: Renderer;
  /** Usado pelos testes: substitui o comando do jogador local (ex.: bot). */
  autopilot: ((sim: Simulation) => PlayerCommand) | null = null;
  speed = 1;
  private screens: Screens;
  private last = 0;
  private accumulator = 0;
  private endDelay = 0;
  private touchMode: boolean;
  private demo = new Simulation();
  /** Partida já enviada ao ranking (evita envio duplicado). */
  private submitted: Simulation | null = null;
  private submitting: Simulation | null = null;
  private rankingQuery: RankingQuery = { view: 'all' };
  private rankingRequest = 0;

  constructor(private assets: AssetStore, private dom: { canvas: HTMLCanvasElement; ui: HTMLElement; touch: HTMLElement; pause: HTMLElement; rotate: HTMLElement }) {
    setLanguage(this.settings.language);
    this.translateControls();
    this.renderer = new Renderer(dom.canvas, assets);
    this.audio = new AudioManager(assets, this.settings);
    this.audio.onSubtitle = (t) => { this.renderer.bubble = { text: t, time: 1.6 }; };
    this.audio.setCharacter(getCharacter(this.settings.characterId));
    this.touchMode = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
    this.screens = new Screens(dom.ui, {
      play: () => this.start(), restart: () => this.flight ? this.launchFlight() : this.start(this.sim?.level.id), menu: () => this.toMenu(), resume: () => this.resume(),
      chooseLevel: (id) => { if (this.progression.select(id)) this.start(id); },
      nextLevel: () => this.beginFlight(),
      launchFlight: () => this.launchFlight(), landFlight: () => { if (this.flight?.state.status === 'victory') this.start(this.flight.destination); },
      open: (name) => this.open(name),
      selectCharacter: (id) => { this.changeSettings({ characterId: id }); this.audio.setCharacter(getCharacter(id)); this.audio.voice('select'); this.open('select'); },
      changeSettings: (patch) => this.changeSettings(patch),
      saveName: (name) => this.saveName(name),
      rankingFilter: (query) => { this.rankingQuery = query; this.screens.ranking(this.settings.playerName, query); this.loadRanking(); },
      retryRanking: () => this.submitResult(),
      uiSound: () => { this.audio.unlock(); this.audio.sfx('ui'); },
    });
    bindInput(this.input, dom.touch, () => this.scene === 'playing' || this.scene === 'flight');
    this.bindWindow();
    this.toMenu();
    requestAnimationFrame((t) => this.frame(t));
  }

  private bindWindow(): void {
    for (const type of ['pointerdown', 'keydown'] as const) window.addEventListener(type, () => this.audio.unlock(), { capture: true });
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' || e.repeat) return;
      if (this.scene === 'playing' || this.scene === 'flight') this.pause();
      else if (this.scene === 'paused') this.resume();
      else if (['select', 'settings', 'controls', 'ranking', 'campaign', 'progress', 'flight-intro', 'flight-result'].includes(this.scene)) this.toMenu();
    });
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !this.touchMode) { this.touchMode = true; this.syncControls(); } });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (this.scene === 'playing' || this.scene === 'flight') this.pause(); this.audio.suspend(); }
      else this.audio.resume();
    });
    this.dom.pause.addEventListener('click', () => this.pause());
    let skipped = false;
    const orientation = () => {
      const show = this.touchMode && innerHeight > innerWidth && !skipped;
      this.dom.rotate.classList.toggle('hidden', !show);
      if (show && (this.scene === 'playing' || this.scene === 'flight')) this.pause();
    };
    this.dom.rotate.querySelector('button')!.addEventListener('click', () => { skipped = true; orientation(); });
    window.addEventListener('resize', orientation);
    orientation();
  }

  private changeSettings(patch: Partial<Settings>): void {
    Object.assign(this.settings, patch);
    saveSettings(this.settings);
    this.audio.applySettings();
    if (patch.language) {
      setLanguage(patch.language); this.audio.stopVoices(); this.translateControls();
      if (this.scene === 'settings') this.open('settings'); else this.toMenu();
    }
  }

  private translateControls(): void {
    document.documentElement.lang = languageLocale();
    this.dom.canvas.setAttribute('aria-label', t('Área do jogo'));
    this.dom.pause.setAttribute('aria-label', t('Pausar'));
    const labels = { left: 'Esquerda', right: 'Direita', crouch: 'Agachar', jump: 'Pular', fire: 'Atirar', interact: 'Entrar na barraca' };
    for (const [button, label] of Object.entries(labels)) this.dom.touch.querySelector(`[data-btn="${button}"]`)?.setAttribute('aria-label', t(label));
    for (const [button, label] of [['jump', 'PULO'], ['fire', 'FOGO'], ['interact', 'ENTRAR']]) {
      const node = this.dom.touch.querySelector(`[data-btn="${button}"]`); if (node) node.textContent = t(label!);
    }
    this.dom.rotate.querySelector('p')!.textContent = t('Gire o aparelho para a horizontal');
    this.dom.rotate.querySelector('button')!.textContent = t('Jogar assim mesmo');
  }

  private syncControls(): void {
    const playing = this.scene === 'playing' || this.scene === 'flight';
    this.dom.touch.classList.toggle('hidden', !(playing && this.touchMode));
    this.dom.pause.classList.toggle('hidden', !playing);
    this.translateControls();
    if (this.flight) {
      const up = this.dom.touch.querySelector<HTMLElement>('[data-btn="jump"]')!;
      up.textContent = '▲'; up.setAttribute('aria-label', t('Subir'));
      this.dom.touch.querySelector('[data-btn="crouch"]')?.setAttribute('aria-label', t('Descer'));
      this.dom.touch.querySelector('[data-btn="interact"]')?.classList.add('hidden');
    }
  }

  private setScene(scene: Scene): void { this.scene = scene; this.input.clear(); this.syncControls(); }

  toMenu(): void {
    this.sim = null;
    this.flight = null;
    this.renderer.reset();
    this.setScene('menu');
    this.audio.stopVoices();
    this.audio.playMusic(null);
    this.screens.main(this.settings.playerName, this.progression.data);
  }

  open(name: 'select' | 'settings' | 'controls' | 'ranking' | 'campaign' | 'progress'): void {
    this.setScene(name);
    if (name === 'select') this.screens.select(this.settings.characterId, (id) => this.portrait(id));
    else if (name === 'settings') this.screens.settings(this.settings);
    else if (name === 'ranking') { this.rankingQuery = { view: 'all' }; this.screens.ranking(this.settings.playerName, this.rankingQuery); this.loadRanking(); }
    else if (name === 'campaign') this.screens.campaign(this.progression.data);
    else if (name === 'progress') this.screens.progress(this.progression.data);
    else this.screens.controls();
  }

  private loadRanking(): void {
    const request = ++this.rankingRequest;
    fetchRanking(this.rankingQuery).then((data) => { if (this.scene === 'ranking' && request === this.rankingRequest) this.screens.fillRanking(data); })
      .catch(() => { if (this.scene === 'ranking' && request === this.rankingRequest) this.screens.fillRanking(t('Ranking indisponível agora (sem conexão com o servidor).')); });
  }

  private saveName(name: string): void {
    this.changeSettings({ playerName: name });
    this.screens.nameSaved(name);
    if (this.scene === 'ranking') this.loadRanking();
    else if (this.scene === 'result') this.submitResult();
  }

  /** Envia a partida que acabou de terminar, uma única vez, se já houver nome. */
  private submitResult(): void {
    const sim = this.sim;
    if (!sim || !this.settings.playerName || this.submitted === sim || this.submitting === sim || this.autopilot) return;
    if (sim.state.score <= 0) { this.screens.fillRanking(t('Faça pelo menos 1 ponto para entrar no ranking.')); return; }
    this.submitting = sim;
    submitScore(this.settings.playerName, sim.state.players[0]?.characterId ?? this.settings.characterId, sim.state)
      .then((data) => { this.submitted = sim; if (this.sim === sim && this.scene === 'result') this.screens.fillRanking(data); })
      .catch(() => { if (this.sim === sim && this.scene === 'result') this.screens.rankingError(t('Não deu para salvar no ranking. Tente novamente mais tarde.')); })
      .finally(() => { if (this.submitting === sim) this.submitting = null; });
  }

  private portrait(id: string): HTMLElement {
    const character = getCharacter(id);
    return this.assets.image(character.avatar) ?? portraitCanvas(character.look);
  }

  start(levelId = this.progression.data.selectedLevel): void {
    if (!this.progression.select(levelId)) return;
    this.flight = null;
    const character = getCharacter(this.settings.characterId);
    this.sim = new Simulation({ levelId, players: [{ id: LOCAL_PLAYER, characterId: character.id }], seed: (Date.now() % 100000) + 1 });
    this.audio.setCharacter(character);
    this.renderer.reset();
    this.accumulator = 0; this.endDelay = 0;
    this.screens.hide();
    this.setScene('playing');
    this.audio.resume();
    this.audio.playMusic(null);
    this.audio.playMusic('level');
  }

  pause(): void {
    if (this.scene !== 'playing' && this.scene !== 'flight') return;
    this.setScene('paused');
    this.audio.stopVoices();
    this.screens.pause();
  }

  resume(): void {
    if (this.scene !== 'paused') return;
    this.screens.hide();
    this.setScene(this.flight ? 'flight' : 'playing');
  }

  private beginFlight(): void {
    const index = LEVEL_ORDER.findIndex((l) => l.id === this.sim?.level.id), next = LEVEL_ORDER[index + 1];
    if (this.sim?.state.status !== 'victory' || !next) return;
    this.flight = new FlightSimulation(next.id, index + 1, Date.now());
    this.audio.stopVoices(); this.audio.playMusic(null);
    this.setScene('flight-intro'); this.screens.flightIntro(index + 1, next.name);
  }

  private launchFlight(): void {
    if (!this.flight) return;
    this.flight = new FlightSimulation(this.flight.destination, this.flight.route, Date.now());
    this.accumulator = 0; this.screens.hide(); this.setScene('flight');
    this.audio.resume(); this.audio.playMusic('level');
  }

  private handle(event: GameEvent): void {
    this.renderer.effects.handle(event);
    const sfx = SFX_FOR_EVENT[event.type];
    if (sfx) this.audio.sfx(sfx);
    const voice = VOICE_FOR_EVENT[event.type];
    if (voice) this.audio.voice(voice);
    if (event.type === 'tentLanded') this.audio.announce(t('Barraca Armada'), getLanguage() === 'pt' ? 'assets/audio/announcer/tent-landed.mp3' : '');
    if (event.type === 'tentEntered') this.audio.announce('Assa Fadaaaaaa!', 'assets/audio/announcer/tent-entered.mp3', 'pt-BR');
    if (event.type === 'bossEncounter') { this.audio.playMusic('boss'); this.renderer.banner = { text: t('CHEFÃO!'), time: 1.8 }; }
    if (event.type === 'gateOpened') this.renderer.banner = { text: t('ÁREA LIMPA!'), time: 1.4 };
    if (event.type === 'bossPhase2') this.renderer.banner = { text: t('ELE FICOU BRAVO!'), time: 1.6 };
    if (event.type === 'victory' || event.type === 'defeat') this.audio.playMusic(null);
  }

  /** Avança a simulação em passos fixos. */
  advance(seconds: number): void {
    if (this.scene === 'flight' && this.flight) {
      this.accumulator = Math.min(this.accumulator + seconds, FIXED_STEP * 5 * this.speed);
      while (this.accumulator >= FIXED_STEP && this.scene === 'flight') {
        this.accumulator -= FIXED_STEP;
        const hadBoss = !!this.flight.state.boss;
        for (const sound of this.flight.step(this.input.sample(), FIXED_STEP)) this.audio.sfx(sound);
        if (!hadBoss && this.flight.state.boss) { this.audio.playMusic('boss'); this.audio.voice('bossEncounter'); }
        if (this.flight.state.status !== 'playing') {
          this.audio.playMusic(null); this.setScene('flight-result');
          this.screens.flightResult(this.flight.state, LEVELS[this.flight.destination]!.name);
        }
      }
      return;
    }
    const sim = this.sim;
    if (!sim || this.scene !== 'playing') return;
    this.accumulator = Math.min(this.accumulator + seconds, FIXED_STEP * 5 * this.speed);
    while (this.accumulator >= FIXED_STEP) {
      this.accumulator -= FIXED_STEP;
      const manual = this.input.sample();
      const command = this.autopilot ? this.autopilot(sim) : manual;
      for (const event of sim.step({ [LOCAL_PLAYER]: command }, FIXED_STEP)) this.handle(event);
      this.renderer.update(sim.state, sim.level, LOCAL_PLAYER, FIXED_STEP);
      if (sim.state.status !== 'playing') {
        this.endDelay += FIXED_STEP;
        if (this.endDelay === FIXED_STEP) { const reward = this.progression.record(sim.state); this.setScene('result'); this.screens.result(sim.state, this.settings.playerName, this.progression.data, reward); this.submitResult(); break; }
      }
    }
  }

  private frame(time: number): void {
    const delta = this.last ? Math.min(0.1, (time - this.last) / 1000) : 0;
    this.last = time;
    this.advance(delta * this.speed);
    if (this.flight) drawFlight(this.dom.canvas, this.flight, getCharacter(this.settings.characterId).name, this.assets.image('assets/branding/gluehair.png'));
    else if (this.sim) {
      const local = this.sim.state.players.find((p) => p.id === LOCAL_PLAYER)!;
      const interact = this.dom.touch.querySelector<HTMLButtonElement>('[data-btn="interact"]')!;
      interact.classList.toggle('hidden', !local.alive || (!local.tentId && !nearbyTent(this.sim.state, local)));
      interact.textContent = t(local.tentId ? 'SAIR' : 'ENTRAR');
      interact.setAttribute('aria-label', t(local.tentId ? 'Sair da barraca' : 'Entrar na barraca'));
      if (this.scene === 'result') this.renderer.update(this.sim.state, this.sim.level, LOCAL_PLAYER, delta);
      this.renderer.draw(this.sim.state, this.sim.level, LOCAL_PLAYER);
    } else this.renderer.draw(this.demo.state, LEVELS[DEFAULT_LEVEL_ID]!, LOCAL_PLAYER);
    requestAnimationFrame((t) => this.frame(t));
  }
}
