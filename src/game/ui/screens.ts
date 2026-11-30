import { CHARACTERS, getCharacter } from '../config/characters';
import { DIFFICULTIES } from '../config/difficulty';
import { formatTime } from '../render/hud';
import { cleanName, type RankingResult } from '../systems/ranking';
import type { GameState } from '../types';
import type { Settings } from '../utils/settings';

export interface MenuActions {
  play(): void; menu(): void; restart(): void; resume(): void;
  open(screen: 'select' | 'settings' | 'controls' | 'ranking'): void;
  /** Nome digitado no formulário do ranking (já limpo e não vazio). */
  saveName(name: string): void;
  selectCharacter(id: string): void; changeSettings(patch: Partial<Settings>): void; uiSound(): void;
}

type Child = Node | string;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

/** Telas em HTML sobre o canvas: responsivas, acessíveis por teclado e toque. */
export class Screens {
  current: string | null = null;
  private timer: number | undefined;

  constructor(private root: HTMLElement, private actions: MenuActions) {
    window.addEventListener('keydown', (e) => {
      if (!this.current) return;
      if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); return; }
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      const delta = ['ArrowDown', 'KeyS'].includes(e.code) ? 1 : ['ArrowUp', 'KeyW'].includes(e.code) ? -1 : 0;
      if (!delta) return;
      e.preventDefault();
      const buttons = [...this.root.querySelectorAll('button')];
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      buttons[(index + delta + buttons.length) % buttons.length]?.focus();
    });
  }

  hide(): void { window.clearTimeout(this.timer); this.current = null; this.root.replaceChildren(); (document.activeElement as HTMLElement | null)?.blur(); }

  private button(label: string, id: string, onClick: () => void): HTMLButtonElement {
    const b = el('button', { type: 'button', 'data-action': id }, label);
    b.addEventListener('click', () => { this.actions.uiSound(); onClick(); });
    return b;
  }

  private show(name: string, solid: boolean, focusDelay: number, ...children: Child[]): void {
    this.hide();
    this.current = name;
    this.root.append(el('section', { class: `screen${solid ? ' solid' : ''}`, 'data-screen': name }, ...children));
    // Nas telas de fim, os botões esperam um instante para não serem acionados sem querer.
    const buttons = [...this.root.querySelectorAll('button')];
    if (focusDelay) for (const b of buttons) b.disabled = true;
    this.timer = window.setTimeout(() => { for (const b of buttons) b.disabled = false; (this.root.querySelector<HTMLButtonElement>('[aria-pressed=true], [data-focus]') ?? buttons[0])?.focus({ preventScroll: true }); }, focusDelay);
  }

  main(playerName = ''): void {
    this.show('menu', true, 0, el('h1', {}, 'FIRE BEARD'), el('p', {}, 'Run and gun entre amigos'),
      ...(playerName ? [el('p', { class: 'player' }, `Jogador: ${playerName}`)] : []),
      el('div', { class: 'menu' },
        this.button('Jogar', 'play', () => this.actions.play()),
        this.button('Selecionar personagem', 'select', () => this.actions.open('select')),
        this.button('Ranking', 'ranking', () => this.actions.open('ranking')),
        this.button('Configurações', 'settings', () => this.actions.open('settings')),
        this.button('Controles', 'controls', () => this.actions.open('controls'))));
  }

  select(selected: string, portrait: (id: string) => HTMLElement): void {
    const previousScroll = this.root.querySelector('.roster-scroll')?.scrollTop;
    const character = getCharacter(selected);
    const cards = CHARACTERS.map((c) => {
      const pick = this.button(c.id === selected ? '✔ Selecionado' : 'Selecionar', `pick-${c.id}`, () => this.actions.selectCharacter(c.id));
      pick.setAttribute('aria-pressed', String(c.id === selected));
      const image = portrait(c.id);
      image.setAttribute('aria-label', `Retrato de ${c.name}`);
      return el('div', { class: `card char${c.id === selected ? ' is-selected' : ''}` }, image, el('div', {}, el('h2', {}, c.name), el('p', { class: 'char-description' }, c.description), ...(c.catchphrase ? [el('p', { class: 'quote' }, `“${c.catchphrase}”`)] : []),
        el('p', { class: 'char-stats' }, el('span', {}, `Vida ${c.maxHealth} · Dano ${c.damage}`), el('span', {}, `Vel. ${c.walkSpeed}/${c.runSpeed}`)), pick));
    });
    this.show('select', true, 0,
      el('header', { class: 'selection-header' }, this.button('← Voltar', 'back', () => this.actions.menu()),
        el('div', { class: 'selection-heading' }, el('h2', { id: 'selection-title' }, 'Escolha seu personagem'), el('p', {}, `${CHARACTERS.length} personagens · Escolha e entre na ação`))),
      el('div', { class: 'roster-scroll', role: 'region', 'aria-labelledby': 'selection-title' }, el('div', { class: 'roster' }, ...cards)),
      el('footer', { class: 'selection-footer' }, el('div', { class: 'selection-details' }, el('p', { class: 'selection-summary', 'aria-live': 'polite' }, 'Selecionado: ', el('strong', {}, character.name)), el('p', { class: 'selection-description' }, character.description)),
        this.button(`Jogar com ${character.name}`, 'play', () => this.actions.play())));
    const scroller = this.root.querySelector('.roster-scroll')!;
    if (previousScroll !== undefined) scroller.scrollTop = previousScroll;
    else this.root.querySelector('[aria-pressed=true]')?.closest('.char')?.scrollIntoView({ block: 'nearest' });
  }

  settings(settings: Settings): void {
    const slider = (label: string, key: 'music' | 'sfx' | 'voice') => {
      const input = el('input', { type: 'range', min: '0', max: '100', step: '5', id: key, value: String(Math.round(settings[key] * 100)) });
      const out = el('span', {}, `${input.value}%`);
      input.addEventListener('input', () => { out.textContent = `${input.value}%`; this.actions.changeSettings({ [key]: Number(input.value) / 100 }); });
      return el('div', { class: 'slider' }, el('label', { for: key }, label), input, out);
    };
    const subtitles: HTMLButtonElement = this.button('', 'subtitles', () => {
      settings.subtitles = !settings.subtitles; this.actions.changeSettings({ subtitles: settings.subtitles }); label();
    });
    const label = () => { subtitles.textContent = `Balões de fala: ${settings.subtitles ? 'SIM' : 'NÃO'}`; };
    label();
    const style: HTMLButtonElement = this.button('', 'voice-style', () => {
      settings.funnyVoice = !settings.funnyVoice; this.actions.changeSettings({ funnyVoice: settings.funnyVoice }); styleLabel();
    });
    const styleLabel = () => { style.textContent = `Voz: ${settings.funnyVoice ? 'FINA (engraçada)' : 'NORMAL'}`; };
    styleLabel();
    this.show('settings', true, 0, el('h2', {}, 'Configurações'),
      el('div', { class: 'card' }, slider('Música', 'music'), slider('Efeitos', 'sfx'), slider('Vozes', 'voice'), el('p', {}, `Dificuldade: ${DIFFICULTIES.normal.label}`)),
      el('div', { class: 'menu' }, style, subtitles, this.button('Voltar', 'back', () => this.actions.menu())));
  }

  controls(): void {
    const row = (a: string, k: string, t: string) => el('tr', {}, el('td', {}, a), el('td', {}, k), el('td', {}, t));
    this.show('controls', true, 0, el('h2', {}, 'Controles'),
      el('div', { class: 'card' }, el('table', {}, row('Ação', 'Teclado', 'Toque'), row('Mover', 'A/D ◀ ▶', '◀ ▶'), row('Correr', 'Shift', 'toque 2x'),
        row('Pular', 'W ▲', 'PULO'), row('Agachar', 'S ▼', '▼'), row('Atirar', 'Espaço', 'FOGO'), row('Barraca: entrar/sair', 'E', 'ENTRAR / SAIR'), row('Pausar', 'ESC', 'II'), row('Descer', 'S + W', '▼ + PULO'))),
      el('p', {}, 'Tiro rosa baixo: pule. Tiro alto: agache.'),
      el('div', { class: 'menu' }, this.button('Voltar', 'back', () => this.actions.menu())));
  }

  /** Formulário do nome usado no ranking. */
  private nameForm(current: string, label: string): HTMLFormElement {
    const input = el('input', { type: 'text', id: 'player-name', maxlength: '16', placeholder: 'Seu nome', autocomplete: 'nickname', enterkeyhint: 'done', spellcheck: 'false' });
    input.value = current;
    const save = el('button', { type: 'submit', 'data-action': 'save-name' }, label);
    const form = el('form', { class: 'name-form' }, el('label', { for: 'player-name' }, 'Nome no ranking'), el('div', {}, input, save));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = cleanName(input.value);
      if (!name) { input.focus(); return; }
      this.actions.uiSound();
      this.actions.saveName(name);
    });
    return form;
  }

  ranking(name: string): void {
    const hint = name ? `Jogando como ${name}. Partidas com pontos entram sozinhas.` : 'Salve seu nome e jogue: partidas com pontos entram no ranking.';
    this.show('ranking', true, 0, el('h2', {}, 'Ranking'), this.nameForm(name, 'Salvar'), el('p', { class: 'hint', 'data-name-hint': '' }, hint),
      el('div', { class: 'card ranking', 'data-ranking': '' }, el('p', {}, 'Carregando...')),
      el('div', { class: 'menu' }, this.button('Voltar', 'back', () => this.actions.menu())));
  }

  /** Preenche a área do ranking da tela atual com a lista (ou uma mensagem). */
  fillRanking(data: RankingResult | string, me?: string): void {
    const area = this.root.querySelector('[data-ranking]');
    if (!area) return;
    if (typeof data === 'string') { area.replaceChildren(el('p', {}, data)); return; }
    const rows = data.top.map((r, i) => {
      const mine = data.position === i + 1 || (data.position === undefined && !!me && r.name === me);
      return el('tr', mine ? { class: 'mine' } : {}, el('td', {}, `${i + 1}º`), el('td', {}, `${r.won ? '🏆 ' : ''}${r.name}`),
        el('td', {}, getCharacter(r.character).name), el('td', {}, String(r.score)), el('td', {}, formatTime(r.time)));
    });
    const note = data.position ? `Você ficou em ${data.position}º lugar!` : data.position === null ? 'Dessa vez não entrou no ranking.' : '';
    area.replaceChildren(
      ...(note ? [el('p', { class: 'note' }, note)] : []),
      rows.length ? el('table', {}, el('tr', {}, el('th', {}, '#'), el('th', {}, 'Nome'), el('th', {}, 'Personagem'), el('th', {}, 'Pontos'), el('th', {}, 'Tempo')), ...rows)
        : el('p', {}, 'Ninguém no ranking ainda. Seja o primeiro!'));
  }

  pause(): void {
    this.show('pause', false, 0, el('h2', {}, 'Pausa'), el('div', { class: 'menu' },
      this.button('Continuar', 'resume', () => this.actions.resume()),
      this.button('Reiniciar fase', 'restart', () => this.actions.restart()),
      this.button('Voltar ao menu', 'menu', () => this.actions.menu())));
  }

  /** Fim de partida. Sem nome salvo, mostra o formulário para entrar no ranking. */
  result(state: GameState, playerName: string): void {
    const won = state.status === 'victory';
    const row = (a: string, b: string) => el('tr', {}, el('td', {}, a), el('td', {}, b));
    const rows = [row('Pontuação', String(state.score))];
    if (won) rows.push(row('Inimigos derrotados', String(state.kills)), row('Tempo', formatTime(state.time)));
    this.show(won ? 'victory' : 'defeat', false, 700, el('h2', {}, won ? 'VITÓRIA!' : 'VOCÊ CAIU'), el('div', { class: 'card' }, el('table', {}, ...rows)),
      ...(playerName ? [] : [this.nameForm('', 'Entrar no ranking')]),
      el('div', { class: 'card ranking', 'data-ranking': '' }, el('p', {}, playerName ? 'Enviando para o ranking...' : 'Diga seu nome para salvar esta partida no ranking.')),
      el('div', { class: 'menu' }, this.restartButton(won), this.button('Voltar ao menu', 'menu', () => this.actions.menu())));
  }

  /** Mostra o nome como salvo (some o formulário). */
  nameSaved(name: string): void {
    const form = this.root.querySelector('.name-form');
    if (this.current === 'ranking') {
      this.root.querySelector<HTMLInputElement>('#player-name')!.value = name;
      const hint = this.root.querySelector('[data-name-hint]');
      if (hint) hint.textContent = `✔ Nome salvo: ${name}. Agora jogue e faça pontos para aparecer aqui.`;
    } else form?.remove();
  }

  private restartButton(won: boolean): HTMLButtonElement {
    const b = this.button(won ? 'Jogar novamente' : 'Tentar novamente', 'restart', () => this.actions.restart());
    b.dataset.focus = '';
    return b;
  }
}
