import { CHARACTERS, getCharacter } from '../config/characters';
import { formatTime } from '../render/hud';
import { cleanName, type RankingResult, type RankingRow, type CampaignRow, type RankingQuery } from '../systems/ranking';
import type { GameState } from '../types';
import type { Settings } from '../utils/settings';
import { LEVEL_ORDER, LEVELS } from '../config/levels';
import { freshProgress, isUnlocked, rankIndex, RANKS, type Progress, type ProgressReward } from '../systems/progression';
import { maximumScore } from '../systems/scoring';
import { getLanguage, languageLocale, LANGUAGES, t, type Language } from '../utils/i18n';
import { activeSpawns } from '../systems/spawning/spawner';
import { AIR_PRODUCTS, FLIGHT, type FlightState } from '../systems/flight';

export interface MenuActions {
  play(): void; menu(): void; restart(): void; resume(): void;
  open(screen: 'select' | 'settings' | 'controls' | 'ranking' | 'campaign' | 'progress'): void;
  chooseLevel(id: string): void; nextLevel(): void;
  launchFlight(): void; landFlight(): void;
  /** Nome digitado no formulário do ranking (já limpo e não vazio). */
  saveName(name: string): void;
  rankingFilter(query: RankingQuery): void; retryRanking(): void;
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
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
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
    this.timer = window.setTimeout(() => { for (const b of buttons) b.disabled = b.hasAttribute('data-locked'); (this.root.querySelector<HTMLButtonElement>('[aria-pressed=true], [data-focus]') ?? buttons[0])?.focus({ preventScroll: true }); }, focusDelay);
  }

  main(playerName = '', progress: Progress = freshProgress()): void {
    this.show('menu', true, 0, el('h1', {}, 'FIRE BEARD'), el('p', {}, t('Run and gun entre amigos')), this.languagePicker('menu-language'),
      ...(playerName ? [el('p', { class: 'player' }, t('Jogador: {name}', { name: playerName }))] : []),
      el('div', { class: 'menu' },
        this.button(t('Jogar · Fase {n}', { n: LEVEL_ORDER.findIndex((l) => l.id === progress.selectedLevel) + 1 }), 'play', () => this.actions.play()),
        this.button(t('Campanha · 20 fases'), 'campaign', () => this.actions.open('campaign')),
        this.button(t('Selecionar personagem'), 'select', () => this.actions.open('select')),
        this.button(t('Nível: {name}', { name: t(RANKS[rankIndex(progress)]!.name) }), 'progress', () => this.actions.open('progress')),
        this.button(t('Ranking'), 'ranking', () => this.actions.open('ranking')),
        this.button(t('Configurações'), 'settings', () => this.actions.open('settings')),
        this.button(t('Controles'), 'controls', () => this.actions.open('controls'))));
  }

  private languagePicker(id: string): HTMLElement {
    const select = el('select', { id, 'data-language': '', 'aria-label': t('Idioma') }, ...LANGUAGES.map((language) => el('option', { value: language }, { pt: 'Português', en: 'English', es: 'Español' }[language])));
    select.value = getLanguage();
    select.addEventListener('change', () => this.actions.changeSettings({ language: select.value as Language }));
    return el('div', { class: 'language-picker' }, el('label', { for: id }, t('Idioma')), select);
  }

  private rankPanel(progress: Progress, reward?: ProgressReward | null): HTMLElement {
    const index = rankIndex(progress), rank = RANKS[index]!, next = RANKS[index + 1];
    const ratio = !next ? 1 : next.xp === null ? progress.perfect.length / LEVEL_ORDER.length : (progress.xp - rank.xp!) / (next.xp - rank.xp!);
    const label = !next ? t('Título máximo conquistado!') : next.xp === null ? t('{n}/20 fases com pontuação máxima para BEARD OF MAYHEM', { n: progress.perfect.length }) : t('{xp} XP · faltam {remaining} XP para {rank}', { xp: progress.xp, remaining: next.xp - progress.xp, rank: t(next.name) });
    const bar = el('progress', { max: '100', value: String(Math.max(0, Math.min(100, ratio * 100))), 'aria-label': label });
    return el('div', { class: 'card rank-panel', 'data-player-rank': '' },
      ...(reward ? [el('p', { class: 'rank-reward' }, `${reward.promoted ? t('RANK UP!') + ' · ' : ''}+${reward.xp} XP${reward.perfect ? ' · ' + t('PONTUAÇÃO MÁXIMA!') : ''}`)] : []),
      el('h2', {}, t(rank.name)), bar, el('p', {}, label));
  }

  progress(progress: Progress): void {
    const index = rankIndex(progress);
    this.show('progress', true, 0,
      el('header', { class: 'selection-header' }, this.button(t('← Voltar'), 'back', () => this.actions.menu()), el('h2', {}, t('Sua jornada'))),
      el('div', { class: 'collection-scroll' }, this.rankPanel(progress),
        el('p', { class: 'progress-note' }, t('10 pontos = 1 XP · vitória = +200 XP. Progresso salvo neste navegador.')),
        el('p', { class: 'progress-note' }, t('Pontuação máxima em {n}/20 fases. BEARD OF MAYHEM exige as 20, independentemente do XP.', { n: progress.perfect.length })),
        el('div', { class: 'rank-list' }, ...RANKS.map((r, i) => el('div', { class: `rank-step${i === index ? ' current' : ''}` },
          el('strong', {}, `${i < index ? '✔ ' : i === index ? '► ' : ''}${i + 1}. ${t(r.name)}`),
          el('span', {}, r.xp === null ? t('Máxima nas 20 fases') : `${r.xp} XP`))))));
  }

  campaign(progress: Progress): void {
    this.show('campaign', true, 0,
      el('header', { class: 'selection-header' }, this.button(t('← Voltar'), 'back', () => this.actions.menu()),
        el('div', { class: 'selection-heading' }, el('h2', {}, t('Campanha · 20 fases')), el('p', {}, t('{wins}/20 vitórias · {perfect}/20 pontuações máximas', { wins: progress.completed.length, perfect: progress.perfect.length })))),
      el('div', { class: 'collection-scroll' }, el('p', { class: 'progress-note' }, t('Vença para liberar a próxima. Para a máxima: todos os inimigos e caixas, chefe derrotado dentro do tempo-alvo.')),
        el('div', { class: 'campaign-grid' }, ...LEVEL_ORDER.map((level, i) => {
          const unlocked = isUnlocked(progress, level.id), perfect = progress.perfect.includes(level.id);
          const play = this.button(unlocked ? t('Jogar fase') : t('Vença a fase {n}', { n: i }), `level-${i + 1}`, () => this.actions.chooseLevel(level.id));
          if (!unlocked) { play.disabled = true; play.dataset.locked = ''; }
          return el('article', { class: `card campaign-card theme-${level.theme ?? 'city'}${perfect ? ' perfect' : ''}`, 'data-level': level.id },
            el('p', { class: 'stage-number' }, `${t('FASE {n}', { n: i + 1 })} · ${t(perfect ? '★ MÁXIMA' : progress.completed.includes(level.id) ? '✔ CONCLUÍDA' : unlocked ? 'LIBERADA' : 'BLOQUEADA')}`),
            el('h2', {}, t(level.name)), el('p', {}, t('{enemies} inimigos · até {tents} barracas', { enemies: level.spawns.length, tents: level.tents?.maxDrops ?? 3 })),
            el('p', {}, t('Melhor: {score} / {max}', { score: progress.best[level.id] ?? 0, max: maximumScore(level) })),
            el('p', {}, t('Tempo-alvo: {time}', { time: formatTime(level.parTime ?? 180) })), play);
        }))));
  }

  select(selected: string, portrait: (id: string) => HTMLElement): void {
    const previousScroll = this.root.querySelector('.roster-scroll')?.scrollTop;
    const character = getCharacter(selected);
    const cards = CHARACTERS.map((c) => {
      const pick = this.button(t(c.id === selected ? '✔ Selecionado' : 'Selecionar'), `pick-${c.id}`, () => this.actions.selectCharacter(c.id));
      pick.setAttribute('aria-pressed', String(c.id === selected));
      const image = portrait(c.id);
      image.setAttribute('aria-label', t('Retrato de {name}', { name: c.name }));
      return el('div', { class: `card char${c.id === selected ? ' is-selected' : ''}` }, image, el('div', {}, el('h2', {}, c.name), el('p', { class: 'char-description' }, t(c.description)), ...(c.catchphrase ? [el('p', { class: 'quote' }, `“${c.catchphrase}”`)] : []),
        el('p', { class: 'char-stats' }, el('span', {}, t('Vida {hp} · Dano {damage}', { hp: c.maxHealth, damage: c.damage })), el('span', {}, t('Vel. {speed}', { speed: `${c.walkSpeed}/${c.runSpeed}` }))), pick));
    });
    this.show('select', true, 0,
      el('header', { class: 'selection-header' }, this.button(t('← Voltar'), 'back', () => this.actions.menu()),
        el('div', { class: 'selection-heading' }, el('h2', { id: 'selection-title' }, t('Escolha seu personagem')), el('p', {}, t('{n} personagens · Escolha e entre na ação', { n: CHARACTERS.length })))),
      el('div', { class: 'roster-scroll', role: 'region', 'aria-labelledby': 'selection-title' }, el('div', { class: 'roster' }, ...cards)),
      el('footer', { class: 'selection-footer' }, el('div', { class: 'selection-details' }, el('p', { class: 'selection-summary', 'aria-live': 'polite' }, t('Selecionado: '), el('strong', {}, character.name)), el('p', { class: 'selection-description' }, t(character.description))),
        this.button(t('Jogar com {name}', { name: character.name }), 'play', () => this.actions.play())));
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
    const label = () => { subtitles.textContent = t('Balões de fala: {value}', { value: t(settings.subtitles ? 'SIM' : 'NÃO') }); };
    label();
    const style: HTMLButtonElement = this.button('', 'voice-style', () => {
      settings.funnyVoice = !settings.funnyVoice; this.actions.changeSettings({ funnyVoice: settings.funnyVoice }); styleLabel();
    });
    const styleLabel = () => { style.textContent = t('Voz: {style}', { style: t(settings.funnyVoice ? 'FINA (engraçada)' : 'NORMAL') }); };
    styleLabel();
    this.show('settings', true, 0, el('h2', {}, t('Configurações')), this.languagePicker('language'),
      el('div', { class: 'card' }, slider(t('Música'), 'music'), slider(t('Efeitos'), 'sfx'), slider(t('Vozes'), 'voice'), el('p', {}, t('Dificuldade: {name}', { name: t('Normal') }))),
      el('div', { class: 'menu' }, style, subtitles, this.button(t('Voltar'), 'back', () => this.actions.menu())));
  }

  controls(): void {
    const row = (a: string, k: string, touch: string) => el('tr', {}, el('td', {}, t(a)), el('td', {}, t(k)), el('td', {}, t(touch)));
    this.show('controls', true, 0, el('h2', {}, t('Controles')),
      el('div', { class: 'card' }, el('table', {}, row('Ação', 'Teclado', 'Toque'), row('Mover', 'A/D ◀ ▶', '◀ ▶'), row('Correr', 'Shift', 'toque 2x'),
        row('Pular', 'W ▲', 'PULO'), row('Agachar', 'S ▼', '▼'), row('Atirar', 'Espaço', 'FOGO'), row('Barraca: entrar/sair', 'E', 'ENTRAR / SAIR'), row('Pausar', 'ESC', 'II'), row('Descer', 'S + W', '▼ + PULO'))),
      el('p', {}, t('Tiro rosa baixo: pule. Tiro alto: agache.')),
      el('div', { class: 'menu' }, this.button(t('Voltar'), 'back', () => this.actions.menu())));
  }

  /** Formulário do nome usado no ranking. */
  private nameForm(current: string, label: string): HTMLFormElement {
    const input = el('input', { type: 'text', id: 'player-name', maxlength: '16', placeholder: t('Seu nome'), autocomplete: 'nickname', enterkeyhint: 'done', spellcheck: 'false' });
    input.value = current;
    const save = el('button', { type: 'submit', 'data-action': 'save-name' }, label);
    const form = el('form', { class: 'name-form' }, el('label', { for: 'player-name' }, t('Nome no ranking')), el('div', {}, input, save));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = cleanName(input.value);
      if (!name) { input.focus(); return; }
      this.actions.uiSound();
      this.actions.saveName(name);
    });
    return form;
  }

  ranking(name: string, query: RankingQuery = { view: 'all' }): void {
    const draft = this.current === 'ranking' ? this.root.querySelector<HTMLInputElement>('#player-name')?.value ?? name : name;
    const editing = this.current === 'ranking' && !!this.root.querySelector<HTMLDetailsElement>('.ranking-identity')?.open;
    const filtering = this.current === 'ranking' && !!this.root.querySelector<HTMLDetailsElement>('.ranking-filter-panel')?.open;
    const hint = name ? t('Jogando como {name}. Partidas com pontos entram sozinhas.', { name }) : t('Salve seu nome e jogue: partidas com pontos entram no ranking.');
    const tab = (view: 'all' | 'stage' | 'campaign', label: string) => {
      const button = this.button(t(label), `ranking-${view}`, () => this.actions.rankingFilter({ ...query, view }));
      button.setAttribute('aria-pressed', String((query.view ?? 'all') === view)); return button;
    };
    const stage = el('select', { id: 'ranking-level', 'aria-label': t('Fase') },
      ...LEVEL_ORDER.map((level, i) => el('option', { value: level.id }, `${i + 1}. ${t(level.name)}`)), el('option', { value: 'legacy' }, t('Registros antigos')));
    stage.value = query.levelId ?? LEVEL_ORDER[0]!.id;
    stage.addEventListener('change', () => this.actions.rankingFilter({ ...query, levelId: stage.value }));
    const difficulty = el('select', { id: 'ranking-difficulty', 'aria-label': t('Dificuldade') }, ...(['normal', 'easy', 'hard'] as const).map((id) => el('option', { value: id }, t({ normal: 'Normal', easy: 'Fácil', hard: 'Difícil' }[id]))));
    const difficultyLabel = t({ easy: 'Fácil', normal: 'Normal', hard: 'Difícil' }[(query.difficulty ?? 'normal') as 'easy' | 'normal' | 'hard']);
    difficulty.value = query.difficulty ?? 'normal'; difficulty.disabled = query.view !== 'campaign' && query.levelId === 'legacy';
    difficulty.addEventListener('change', () => this.actions.rankingFilter({ ...query, difficulty: difficulty.value }));
    this.show('ranking', true, 0,
      el('header', { class: 'selection-header' }, this.button(t('← Voltar'), 'back', () => this.actions.menu()), el('h2', {}, t('Ranking'))),
      el('div', { class: 'collection-scroll ranking-page' },
        el('details', { class: 'ranking-identity', ...(!name || editing ? { open: '' } : {}) }, el('summary', {}, name ? `${t('Jogador: {name}', { name })} · ${t('Alterar nome')}` : t('Nome no ranking')), this.nameForm(draft, t('Salvar')), el('p', { class: 'hint', 'data-name-hint': '' }, hint)),
        el('div', { class: 'ranking-tabs', 'aria-label': t('Tipo de ranking') }, tab('all', 'Geral'), tab('stage', 'Por fase'), tab('campaign', 'Campanha')),
        ...(query.view === 'all' ? [] : [el('details', { class: 'ranking-filter-panel', ...(filtering ? { open: '' } : {}) }, el('summary', {}, `${t('Filtros')} · ${query.view === 'campaign' ? t('Campanha') : t(query.levelId === 'legacy' ? 'Registros antigos' : LEVELS[query.levelId ?? LEVEL_ORDER[0]!.id]!.name)} · ${difficultyLabel}`),
          el('div', { class: 'ranking-filters' }, ...(query.view === 'campaign' ? [] : [el('label', { for: 'ranking-level' }, t('Fase')), stage]), el('label', { for: 'ranking-difficulty' }, t('Dificuldade')), difficulty))]),
        el('p', { class: 'progress-note' }, t(query.view === 'all' ? 'Melhores pontuações de todas as fases e dificuldades, incluindo o histórico anterior.' : query.view === 'campaign' ? 'Ordem: fases perfeitas, fases concluídas, XP e soma das melhores pontuações.' : 'Melhor partida de cada jogador nesta fase e dificuldade.')),
        el('div', { class: 'ranking-board', 'data-ranking': '', 'aria-live': 'polite' }, el('p', {}, t('Carregando...'))),
        el('p', { class: 'progress-note' }, t('Perfil online vinculado a este navegador. A campanha online conta os novos envios; seu progresso local é mantido.'))));
  }

  /** Preenche a área do ranking da tela atual com a lista (ou uma mensagem). */
  fillRanking(data: RankingResult | string): void {
    const area = this.root.querySelector('[data-ranking]');
    if (!area) return;
    if (typeof data === 'string') { area.replaceChildren(el('p', {}, data)); return; }
    const me = data.me;
    const note = data.position ? t('Sua melhor posição nesta lista: #{n}', { n: data.position }) : '';
    const mine = me ? el('div', { class: 'ranking-me' }, el('strong', {}, `${me.name} · ${t(me.rank)}`), el('p', {}, t('{xp} XP · {completed}/20 fases · {perfect}/20 perfeitas', { xp: me.xp, completed: me.completed.length, perfect: me.perfect.length }))) : null;
    const rows = data.view === 'campaign' ? (data.campaign ?? []).map((profile, i) => this.campaignRecord(profile, i + 1, profile.id === me?.id)) : data.top.map((run, i) => this.matchRecord(run, i + 1, run.playerId !== undefined && run.playerId === me?.id, data.view === 'all'));
    area.replaceChildren(...(mine ? [mine] : []), ...(note ? [el('p', { class: 'note' }, note)] : []),
      ...(data.levelId === 'legacy' ? [el('p', { class: 'progress-note' }, t('Registros antigos não possuem fase nem estatísticas e não entram na campanha.'))] : []),
      ...(data.submitted ? [el('p', { class: 'note' }, t(data.duplicate ? 'Partida já registrada. O XP não foi duplicado.' : data.improved ? 'Novo melhor resultado nesta fase!' : 'Partida registrada. Seu melhor resultado foi mantido.'))] : []),
      ...(data.submitted && !data.top.some((r) => r.runId === data.submitted!.runId) ? [this.matchRecord({ ...data.submitted, at: data.submitted.at ?? '', rank: me?.rank, totalXp: me?.xp }, undefined, true)] : []),
      ...(rows.length ? rows : [el('p', {}, t('Ninguém no ranking ainda. Seja o primeiro!'))]));
  }

  rankingError(message: string): void {
    this.fillRanking(message);
    this.root.querySelector('[data-ranking]')?.append(this.button(t('Tentar envio novamente'), 'retry-ranking', () => this.actions.retryRanking()));
  }

  private rankingField(label: string, value: string): HTMLElement {
    return el('span', { class: 'ranking-field', 'data-label': t(label) }, value);
  }

  private matchRecord(run: RankingRow, position?: number, mine = false, general = false): HTMLElement {
    const character = CHARACTERS.find((c) => c.id === run.character)?.name ?? run.character;
    const percentage = run.maxScore ? new Intl.NumberFormat(languageLocale(), { maximumFractionDigits: 1 }).format(run.score / run.maxScore * 100) + '%' : '—';
    const record = el('details', { class: `ranking-record${mine ? ' mine' : ''}`, 'data-ranking-run': run.runId ?? 'legacy' },
      el('summary', { class: 'ranking-row stage-row' }, el('span', { class: 'ranking-position' }, position ? `#${position}` : '↳'),
        el('span', {}, el('strong', {}, `${run.name}${mine ? ' · ' + t('Você') : ''}`),
          el('span', { class: `ranking-rank${run.rank ? '' : ' unknown'}`, 'data-player-level': run.rank ?? 'unknown' }, run.rank ? `${t('Nível')}: ${t(run.rank)}` : t('Nível não registrado')),
          ...(run.totalXp !== undefined ? [el('small', {}, `${run.totalXp} XP`)] : []),
          ...(general ? [el('small', {}, run.levelId && LEVELS[run.levelId] ? `${t(LEVELS[run.levelId]!.name)} · ${t({ easy: 'Fácil', normal: 'Normal', hard: 'Difícil' }[run.difficulty ?? 'normal'])}` : t('Registros antigos'))] : [])),
        this.rankingField('Personagem', character), this.rankingField('Pontos', String(run.score)), this.rankingField('Máxima', percentage), this.rankingField('Tempo', formatTime(run.time)),
        el('span', { class: 'ranking-status', 'aria-label': t(run.perfect ? 'Pontuação máxima' : run.won ? 'Vitória' : 'Derrota') }, run.perfect ? '★' : run.won ? '🏆' : '—'), el('span', { class: 'ranking-expand' }, t('Detalhes'))), this.matchDetails(run));
    return record;
  }

  private matchDetails(run: RankingRow): HTMLElement {
    const level = run.levelId ? LEVELS[run.levelId] : undefined;
    const date = run.at && Number.isFinite(Date.parse(run.at)) ? new Intl.DateTimeFormat(languageLocale(), { dateStyle: 'short', timeStyle: 'short' }).format(new Date(run.at)) : t('Não informado');
    const pairs: [string, string][] = [['Resultado', t(run.won ? 'Vitória' : 'Derrota')], ['Data e hora', date], ['Personagem', CHARACTERS.find((c) => c.id === run.character)?.name ?? run.character]];
    pairs.push(['Nível', run.rank ? t(run.rank) : t('Nível não registrado')]);
    if (run.totalXp !== undefined) pairs.push(['XP total', String(run.totalXp)]);
    if (run.schema === 2 && level && run.stats) {
      const s = run.stats, enemies = activeSpawns(level, run.difficulty ?? 'normal').length;
      pairs.push(['Fase', `${LEVEL_ORDER.indexOf(level) + 1}. ${t(level.name)}`], ['Dificuldade', t({ easy: 'Fácil', normal: 'Normal', hard: 'Difícil' }[run.difficulty ?? 'normal'])],
        ['Pontuação / máxima', `${run.score} / ${run.maxScore}`], ['Pontuação máxima', t(run.perfect ? 'SIM' : 'NÃO')], ['Tempo', formatTime(run.time)], ['Tempo-alvo', formatTime(level.parTime ?? 180)], ['Inimigos derrotados', `${run.kills} / ${enemies}`],
        ['Caixas destruídas', `${run.cratesDestroyed} / ${level.crates.length}`], ['Vida final', `${run.health} / ${getCharacter(run.character).maxHealth}`], ['Tiros disparados', String(s.shots)], ['Acertos', String(s.hits)],
        ['Precisão', s.shots ? new Intl.NumberFormat(languageLocale(), { style: 'percent', maximumFractionDigits: 1 }).format(s.hits / s.shots) : '—'],
        ['Dano recebido', String(s.damageTaken)], ['Vida recuperada', String(s.healing)], ['Entradas em barracas', String(s.tentsEntered)], ['Barracas destruídas', String(s.tentsDestroyed)], ['Berinjelas destruídas', String(s.eggplantsDestroyed)], ['XP ganho', String(run.xp)]);
    }
    return el('div', { class: 'match-details' },
      ...(!level ? [el('p', { class: 'progress-note' }, t('Registros antigos não possuem fase nem estatísticas e não entram na campanha.'))] : []),
      el('dl', {}, ...pairs.flatMap(([label, value]) => [el('dt', {}, t(label)), el('dd', {}, value)])),
      ...(run.stats ? [el('p', { class: 'progress-note' }, t('Precisão considera acertos em inimigos e objetos destrutíveis.'))] : []));
  }

  private campaignRecord(profile: CampaignRow, position: number, mine: boolean): HTMLElement {
    const levels = [...profile.levels].sort((a, b) => LEVEL_ORDER.findIndex((l) => l.id === a.levelId) - LEVEL_ORDER.findIndex((l) => l.id === b.levelId));
    return el('details', { class: `ranking-record${mine ? ' mine' : ''}`, 'data-ranking-profile': profile.id },
      el('summary', { class: 'ranking-row campaign-row' }, el('span', { class: 'ranking-position' }, `#${position}`),
        el('strong', {}, `${profile.name}${mine ? ' · ' + t('Você') : ''}`), this.rankingField('Nível', t(profile.rank)), this.rankingField('XP', String(profile.xp)),
        this.rankingField('Concluídas', `${profile.completed.length}/20`), this.rankingField('Perfeitas', `${profile.perfect.length}/20`), el('span', { class: 'ranking-expand' }, t('Detalhes'))),
      el('div', { class: 'campaign-details' }, el('p', { class: 'note' }, t('Soma das melhores pontuações: {n}', { n: profile.totalBestScore })),
        ...levels.map((run) => el('details', { class: 'campaign-stage-detail' }, el('summary', {}, `${t(LEVELS[run.levelId!]!.name)} · ${run.score} / ${run.maxScore}${run.perfect ? ' ★' : ''}`), this.matchDetails(run)))));
  }

  pause(): void {
    this.show('pause', false, 0, el('h2', {}, t('Pausa')), el('div', { class: 'menu' },
      this.button(t('Continuar'), 'resume', () => this.actions.resume()),
      this.button(t('Reiniciar fase'), 'restart', () => this.actions.restart()),
      this.button(t('Voltar ao menu'), 'menu', () => this.actions.menu())));
  }

  /** Fim de partida. Sem nome salvo, mostra o formulário para entrar no ranking. */
  result(state: GameState, playerName: string, progress: Progress = freshProgress(), reward?: ProgressReward | null): void {
    const won = state.status === 'victory';
    const row = (a: string, b: string) => el('tr', {}, el('td', {}, a), el('td', {}, b));
    const level = LEVELS[state.levelId]!;
    const next = LEVEL_ORDER[LEVEL_ORDER.indexOf(level) + 1];
    const rows = [row(t('Pontuação / máxima'), `${state.score} / ${maximumScore(level, state.difficulty)}`)];
    if (won) rows.push(row(t('Inimigos derrotados'), String(state.kills)), row(t('Tempo'), formatTime(state.time)));
    this.show(won ? 'victory' : 'defeat', false, 700, el('h2', {}, t(won ? 'VITÓRIA!' : 'VOCÊ CAIU')), el('div', { class: 'card' }, el('table', {}, ...rows)),
      this.rankPanel(progress, reward),
      el('div', { class: 'menu' }, ...(won && next ? [this.button(t('Próxima fase →'), 'next-level', () => this.actions.nextLevel())] : []), this.restartButton(won), this.button(t('Voltar ao menu'), 'menu', () => this.actions.menu())),
      ...(playerName ? [] : [this.nameForm('', t('Entrar no ranking'))]),
      el('div', { class: 'card ranking', 'data-ranking': '' }, el('p', {}, t(playerName ? 'Enviando para o ranking...' : 'Diga seu nome para salvar esta partida no ranking.'))));
  }

  flightIntro(route: number, destination: string): void {
    this.show('flight-intro', false, 0, el('h2', {}, t('MISSÃO AÉREA')),
      el('div', { class: 'card flight-brief' }, el('p', { class: 'note' }, t('Rota {n} · Destino: {name}', { n: route, name: t(destination) })),
        el('p', {}, t('Pilote, atire e enfrente as ondas por {n} segundos. Depois, derrote o chefe para pousar.', { n: FLIGHT.duration })),
        el('p', { class: 'progress-note' }, t('Você tem 3 vidas. Tiros e colisões causam dano.')),
        el('p', { class: 'progress-note' }, t('Colete BALM: tiro triplo, rajada em leque e tempestade de plasma.')),
        el('details', { class: 'flight-controls' }, el('summary', {}, t('Como pilotar')),
          ...Object.values(AIR_PRODUCTS).map((product) => el('p', { class: 'progress-note' }, `${product.name}: ${t(product.effect)}`)),
          el('p', {}, t('WASD ou setas para pilotar · Espaço para atirar')),
          el('p', {}, t('No celular, use ▲ e ▼ para subir e descer, ◀ e ▶ para os lados e FOGO para atirar.')),
          el('p', { class: 'progress-note' }, t('A missão aérea tem pontuação própria e não altera o XP nem as fases perfeitas.')))),
      el('div', { class: 'menu' }, this.button(t('Decolar'), 'launch-flight', () => this.actions.launchFlight()), this.button(t('Voltar ao menu'), 'menu', () => this.actions.menu())));
  }

  flightResult(state: FlightState, destination: string): void {
    const won = state.status === 'victory';
    this.show(won ? 'flight-victory' : 'flight-defeat', false, 0, el('h2', {}, t(won ? 'CHEFE DERROTADO!' : 'AVIÃO ABATIDO')),
      el('div', { class: 'card flight-brief' }, el('p', {}, `${t('Pontos')}: ${state.score}`), el('p', {}, `${t('Inimigos derrotados')}: ${state.kills}`),
        el('p', {}, `${t('Tiro')}: ${state.weaponLevel}/3 · ${t('Bônus coletados')}: ${state.collected}`),
        el('p', {}, t(won ? 'Prepare-se para desembarcar em {name}.' : 'Tente novamente. Sua vitória na fase anterior está salva.', { name: t(destination) }))),
      el('div', { class: 'menu' }, this.button(t(won ? 'Pousar e continuar →' : 'Tentar novamente'), won ? 'land-flight' : 'retry-flight', () => won ? this.actions.landFlight() : this.actions.launchFlight()),
        this.button(t('Voltar ao menu'), 'menu', () => this.actions.menu())));
  }

  /** Mostra o nome como salvo (some o formulário). */
  nameSaved(name: string): void {
    const form = this.root.querySelector('.name-form');
    if (this.current === 'ranking') {
      this.root.querySelector<HTMLInputElement>('#player-name')!.value = name;
      const hint = this.root.querySelector('[data-name-hint]');
      if (hint) hint.textContent = t('✔ Nome salvo: {name}. Agora jogue e faça pontos para aparecer aqui.', { name });
      const identity = this.root.querySelector('.ranking-identity > summary');
      if (identity) identity.textContent = `${t('Jogador: {name}', { name })} · ${t('Alterar nome')}`;
    } else form?.remove();
  }

  private restartButton(won: boolean): HTMLButtonElement {
    const b = this.button(t(won ? 'Jogar novamente' : 'Tentar novamente'), 'restart', () => this.actions.restart());
    b.dataset.focus = '';
    return b;
  }
}
