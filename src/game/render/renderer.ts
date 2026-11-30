import { PLAYER, TENTS, VIEW } from '../config/balance';
import { getCharacter, type CharacterConfig } from '../config/characters';
import type { AnimationName } from '../config/characters/types';
import { BOSS } from '../config/enemies/boss';
import type { LevelConfig } from '../config/levels';
import { rightLimit, sectionCleared } from '../systems/spawning/spawner';
import { nearbyTent } from '../systems/hazards/tents';
import type { EnemyState, GameState, PlayerState } from '../types';
import { clamp } from '../utils/math';
import { t } from '../utils/i18n';
import type { AssetStore } from './assets';
import { Background } from './background';
import { Effects } from './effects';
import { drawHud, text } from './hud';
import { bossSheet, crateSheet, eggplantSheet, makeCanvas, medkitSheet, meleeSheet, playerSheet, rangedSheet, tentSheet, type Sheet } from './sprites';

export function animationFor(p: PlayerState): AnimationName {
  if (!p.alive) return 'death';
  if (p.hurtTimer > 0) return 'hurt';
  if (p.crouching) return p.shootAnim > 0 ? 'crouchShoot' : 'crouch';
  if (!p.onGround) return 'jump';
  if (p.vx !== 0) return p.running ? 'run' : 'walk';
  return p.shootAnim > 0 ? 'shoot' : 'idle';
}

/** Lê o estado e desenha. Nunca altera a simulação. */
export class Renderer {
  cameraX = 0;
  readonly effects = new Effects();
  private g: CanvasRenderingContext2D;
  private background: Background;
  private sheets: { melee: Sheet; ranged: Sheet; boss: Sheet; crate: Sheet; medkit: Sheet; tent: Sheet; eggplant: Sheet };
  private players = new Map<string, Sheet>();
  private tinted = new Map<CanvasImageSource, HTMLCanvasElement>();
  private ground?: CanvasImageSource;
  bubble: { text: string; time: number } | null = null;
  banner: { text: string; time: number } | null = null;

  constructor(canvas: HTMLCanvasElement, private assets: AssetStore) {
    canvas.width = VIEW.width * VIEW.renderScale; canvas.height = VIEW.height * VIEW.renderScale;
    this.g = canvas.getContext('2d')!;
    this.background = new Background(assets);
    const custom = (path: string, fallback: () => Sheet): Sheet => {
      const base = fallback();
      const image = assets.image(path);
      return image ? { ...base, image } : base;
    };
    this.sheets = {
      melee: custom('assets/enemies/melee.png', meleeSheet), ranged: custom('assets/enemies/ranged.png', rangedSheet),
      boss: custom('assets/bosses/boss.png', bossSheet), crate: custom('assets/tilesets/crate.png', crateSheet),
      medkit: custom('assets/effects/medkit.png', medkitSheet),
      tent: tentSheet(),
      eggplant: eggplantSheet(),
    };
    this.ground = assets.image('assets/tilesets/ground.png');
  }

  characterSheet(c: CharacterConfig): Sheet {
    let sheet = this.players.get(c.id);
    if (!sheet) {
      const image = this.assets.image(c.spriteSheet.path);
      sheet = image ? { image, frameWidth: c.spriteSheet.frameWidth, frameHeight: c.spriteSheet.frameHeight } : playerSheet(c);
      this.players.set(c.id, sheet);
    }
    return sheet;
  }

  reset(): void { this.cameraX = 0; this.bubble = null; this.banner = null; this.effects.pool.forEach((p) => (p.active = false)); this.effects.shake = this.effects.flash = 0; }

  update(state: GameState, level: LevelConfig, localPlayerId: string, dt: number): void {
    const player = state.players.find((p) => p.id === localPlayerId)!;
    let target = clamp(player.x - VIEW.width * (player.facing === 1 ? 0.38 : 0.55), 0, level.width - VIEW.width);
    const limit = rightLimit(state, level);
    if (state.arenaLocked) target = level.arena.left;
    else if (limit < level.width) target = Math.min(target, limit - VIEW.width + 40);
    this.cameraX += (Math.max(0, target) - this.cameraX) * Math.min(1, dt * 5);
    this.effects.update(dt);
    if (this.bubble && (this.bubble.time -= dt) <= 0) this.bubble = null;
    if (this.banner && (this.banner.time -= dt) <= 0) this.banner = null;
  }

  private sprite(sheet: Sheet, frame: number, x: number, y: number, flip: boolean, white = false): void {
    const { frameWidth: w, frameHeight: h } = sheet;
    const g = this.g;
    g.save();
    g.translate(Math.round(x), Math.round(y));
    if (flip) g.scale(-1, 1);
    g.drawImage(white ? this.whiteVersion(sheet) : sheet.image, frame * w, 0, w, h, -w / 2, -h, w, h);
    g.restore();
  }

  private whiteVersion(sheet: Sheet): HTMLCanvasElement {
    let canvas = this.tinted.get(sheet.image);
    if (!canvas) {
      const source = sheet.image as HTMLCanvasElement;
      const [c, g] = makeCanvas(source.width, source.height);
      g.drawImage(source, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      this.tinted.set(sheet.image, (canvas = c));
    }
    return canvas;
  }

  draw(state: GameState, level: LevelConfig, localPlayerId: string): void {
    const g = this.g;
    g.setTransform(VIEW.renderScale, 0, 0, VIEW.renderScale, 0, 0);
    g.imageSmoothingEnabled = false;
    this.background.draw(g, this.cameraX, level);
    g.save();
    const shake = this.effects.shake > 0 ? (Math.random() - 0.5) * 5 : 0;
    g.translate(Math.round(-this.cameraX + shake), Math.round(shake / 2));
    this.drawTerrain(level);
    this.drawGate(state, level);
    for (const c of state.crates) if (c.alive) { this.sprite(this.sheets.crate, 0, c.x + c.w / 2, c.y + c.h, false, c.hitFlash > 0); }
    for (const item of state.pickups) if (item.active) this.sprite(this.sheets.medkit, 0, item.x, item.y - 1 - Math.abs(Math.sin(state.time * 4)) * 3, false);
    for (const e of state.enemies) this.drawEnemy(e, state.time);
    this.drawBoss(state);
    this.drawTents(state);
    this.drawEggplants(state);
    for (const p of state.players) this.drawPlayer(p, state.time);
    this.drawProjectiles(state, level);
    this.effects.draw(g);
    const local = state.players.find((p) => p.id === localPlayerId)!;
    if (this.bubble) this.drawBubble(this.bubble.text, local.x, local.y - local.h - 18);
    else if (local.alive) {
      const tent = nearbyTent(state, local);
      if (tent) this.drawBubble(t(local.tentId ? 'E ou movimento: sair' : 'E: entrar · tiros: destruir'), tent.x, tent.y - tent.h - 10);
    }
    g.restore();
    if (this.effects.flash > 0) { g.fillStyle = `rgba(255,40,30,${this.effects.flash})`; g.fillRect(0, 0, VIEW.width, VIEW.height); }
    drawHud(g, state, level, localPlayerId);
    this.drawGuidance(state, level, local);
    if (this.banner) text(g, this.banner.text, VIEW.width / 2, 78, '#ffb02e', 18, 'center');
  }

  private drawGuidance(state: GameState, level: LevelConfig, player: PlayerState): void {
    if (state.boss.mode !== 'dormant') return;
    const limit = rightLimit(state, level);
    const blink = Math.floor(state.time * 3) % 2 === 0;
    const section = level.sections.findIndex((_, i) => !state.openGates.includes(i));
    if (section >= 0 && player.x > limit - 60 && !sectionCleared(state, level, section)) text(this.g, t('LIMPE A ÁREA!'), VIEW.width / 2, 55, '#ff7a6a', 14, 'center');
    else if (blink && !state.enemies.some((e) => e.alive)) text(this.g, t('AVANCE ▶'), VIEW.width - 10, 55, '#fff3a0', 12, 'right');
    if (state.time < 6) text(this.g, t(level.name).toUpperCase(), VIEW.width / 2, 100, '#fff4d6', 12, 'center');
  }

  private drawTerrain(level: LevelConfig): void {
    const g = this.g;
    const left = this.cameraX - 20, right = this.cameraX + VIEW.width + 20;
    const palette = { city: ['#3b3744', '#8d8796'], forest: ['#354d32', '#85ad52'], desert: ['#9f6e42', '#edc67c'], docks: ['#344957', '#8bafb8'], volcano: ['#3d2834', '#dc7145'] }[level.theme ?? 'city'];
    for (const s of level.solids) {
      if (s.x > right || s.x + s.w < left) continue;
      if (this.ground) { g.fillStyle = g.createPattern(this.ground, 'repeat')!; g.fillRect(s.x, s.y, s.w, s.h); continue; }
      const isFloor = s.y >= level.groundY;
      g.fillStyle = isFloor ? palette[0]! : '#8b5a44'; g.fillRect(s.x, s.y, s.w, s.h);
      g.fillStyle = isFloor ? palette[1]! : '#c98d6a'; g.fillRect(s.x, s.y, s.w, 3);
      g.fillStyle = isFloor ? '#2a2732' : '#5c3a30';
      for (let y = s.y + 9; y < s.y + s.h; y += 9) g.fillRect(s.x, y, s.w, 1);
      for (let x = Math.max(s.x, Math.floor(left / 24) * 24); x < Math.min(s.x + s.w, right); x += 24) g.fillRect(x, s.y + 3, 1, s.h - 3);
    }
    for (const p of level.platforms) {
      g.fillStyle = '#120c18'; g.fillRect(p.x - 1, p.y - 1, p.w + 2, 8);
      g.fillStyle = '#d9a441'; g.fillRect(p.x, p.y, p.w, 3);
      g.fillStyle = '#7d5a2a'; g.fillRect(p.x, p.y + 3, p.w, 3);
      g.fillStyle = 'rgba(18,12,24,.55)';
      for (const x of [p.x + 6, p.x + p.w - 9]) g.fillRect(x, p.y + 6, 3, level.groundY - p.y - 6);
    }
  }

  private drawGate(state: GameState, level: LevelConfig): void {
    const limit = rightLimit(state, level);
    if (limit >= level.width) return;
    for (let y = 120; y < level.groundY; y += 10) {
      this.g.fillStyle = (y / 10 + Math.floor(state.time * 6)) % 2 === 0 ? '#ffb02e' : '#120c18';
      this.g.fillRect(limit, y, 5, 10);
    }
  }

  private drawEnemy(e: EnemyState, time: number): void {
    const g = this.g;
    if (!e.alive) g.globalAlpha = e.deathTimer * 2;
    const sheet = this.sheets[e.kind];
    let frame = 0;
    if (e.kind === 'melee') frame = e.mode === 'windup' ? 4 : e.mode === 'recover' ? 5 : e.vx !== 0 ? Math.floor(time * 8) % 4 : 1;
    else frame = e.mode === 'windup' ? 1 : e.cooldown > 1.4 ? 2 : 0;
    this.sprite(sheet, frame, e.x, e.y + 1, e.facing === -1, e.hitFlash > 0);
    g.globalAlpha = 1;
    // Aviso de ataque: dá tempo de reagir.
    if (e.mode === 'windup') text(g, '!', e.x, e.y - e.h - 8, '#ff4d3d', 14, 'center');
  }

  private drawBoss(state: GameState): void {
    const b = state.boss;
    if (b.mode === 'defeated') return;
    const frame = b.mode === 'telegraph' && Math.floor(state.time * 10) % 2 === 0 ? 1 : b.phase === 2 ? 2 : 0;
    const jitter = b.mode === 'dying' ? (Math.random() - 0.5) * 6 : 0;
    if (b.mode === 'dying') this.g.globalAlpha = Math.max(0.15, b.timer / BOSS.deathTime);
    this.sprite(this.sheets.boss, frame, b.x + jitter, b.y + 1, false, b.hitFlash > 0);
    this.g.globalAlpha = 1;
    if (b.mode === 'telegraph') text(this.g, t(b.attack === 'volley' ? '! RAJADA !' : '! BOMBAS !'), b.x, b.y - b.h - 18, '#ff4d3d', 12, 'center');
  }

  private drawPlayer(p: PlayerState, time: number): void {
    if (p.tentId) return;
    const character = getCharacter(p.characterId);
    const name = animationFor(p);
    const anim = character.animations[name];
    const elapsed = name === 'death' ? PLAYER.deathDuration - p.deathTimer : time;
    const step = Math.floor(elapsed * anim.fps);
    const frame = anim.frames[anim.loop ? step % anim.frames.length : Math.min(step, anim.frames.length - 1)]!;
    if (p.alive && p.invulnerable > 0 && Math.floor(time * 16) % 2 === 0) this.g.globalAlpha = 0.35;
    this.sprite(this.characterSheet(character), frame, p.x, p.y + 1, p.facing === -1);
    this.g.globalAlpha = 1;
  }

  private drawTents(state: GameState): void {
    const g = this.g;
    for (const tent of state.tents) {
      if (tent.phase !== 'landed') {
        g.fillStyle = 'rgba(255,74,52,.25)'; g.fillRect(tent.x - tent.w / 2, tent.groundY - 4, tent.w, 4);
        if (Math.floor(state.time * 7) % 2 === 0) text(g, t('▼ BARRACA! ▼'), tent.x, 28, '#fff36a', 10, 'center');
      }
      if (tent.phase === 'warning') continue;
      g.globalAlpha = tent.phase === 'landed' ? Math.min(1, tent.timer) : 1;
      this.sprite(this.sheets.tent, 0, tent.x, tent.y, false, tent.hitFlash > 0);
      if (tent.phase === 'landed' && state.players.some((p) => p.tentId === tent.id)) {
        g.fillStyle = '#284f80'; g.beginPath(); g.moveTo(tent.x - 28, tent.y - 9); g.lineTo(tent.x - 5, tent.y - 40); g.lineTo(tent.x + 9, tent.y - 8); g.closePath(); g.fill();
        text(g, t('ABRIGADO'), tent.x, tent.y - 18, '#fff36a', 8, 'center');
      }
      if (tent.phase === 'landed' && tent.health < TENTS.health) {
        g.fillStyle = '#120c18'; g.fillRect(tent.x - 20, tent.y - tent.h - 5, 40, 3);
        g.fillStyle = '#ffb02e'; g.fillRect(tent.x - 20, tent.y - tent.h - 5, 40 * tent.health / TENTS.health, 3);
      }
      g.globalAlpha = 1;
    }
  }

  private drawEggplants(state: GameState): void {
    const g = this.g;
    for (const eggplant of state.eggplants) {
      if (eggplant.phase !== 'landed') {
        g.fillStyle = 'rgba(191,78,231,.5)'; g.fillRect(eggplant.x - eggplant.w / 2, eggplant.groundY - 4, eggplant.w, 4);
        if (Math.floor(state.time * 7) % 2 === 0) text(g, t('▼ BERINJELA! ▼'), eggplant.x, 48, '#e0a4ff', 10, 'center');
      }
      if (eggplant.phase === 'warning') continue;
      g.globalAlpha = eggplant.phase === 'landed' ? Math.min(1, eggplant.timer) : 1;
      this.sprite(this.sheets.eggplant, 0, eggplant.x, eggplant.y, false, eggplant.hitFlash > 0);
      g.globalAlpha = 1;
    }
  }

  private drawProjectiles(state: GameState, level: LevelConfig): void {
    const g = this.g;
    for (const p of state.projectiles) {
      if (!p.active) continue;
      const x = Math.round(p.x - p.w / 2), y = Math.round(p.y - p.h / 2);
      if (p.kind === 'bullet') { g.fillStyle = '#ff9d2e'; g.fillRect(x - 1, y - 1, p.w + 2, p.h + 2); g.fillStyle = '#fff3a0'; g.fillRect(x, y, p.w, p.h); }
      else {
        g.fillStyle = '#120c18'; g.fillRect(x - 2, y - 2, p.w + 4, p.h + 4);
        g.fillStyle = p.kind === 'bomb' ? '#ff4d3d' : '#ff5fd2'; g.fillRect(x, y, p.w, p.h);
        g.fillStyle = '#fff'; g.fillRect(x + 2, y + 1, 2, 2);
        if (p.kind === 'bomb') { g.strokeStyle = '#ff4d3d'; g.lineWidth = 1; g.strokeRect(p.targetX - 14, level.groundY - 3, 28, 2); }
      }
    }
  }

  private drawBubble(value: string, x: number, y: number): void {
    const g = this.g;
    g.font = 'bold 9px "Courier New", monospace';
    const w = g.measureText(value).width + 10;
    const cx = clamp(x, this.cameraX + w / 2 + 3, this.cameraX + VIEW.width - w / 2 - 3);
    g.fillStyle = '#000'; g.fillRect(cx - w / 2 - 1, y - 10, w + 2, 15);
    g.fillStyle = '#fff4d6'; g.fillRect(cx - w / 2, y - 9, w, 13);
    g.fillStyle = '#171026'; g.textAlign = 'center'; g.fillText(value, cx, y);
  }
}
