import { VIEW } from '../config/balance';
import { BOSS } from '../config/enemies/boss';
import type { LevelConfig } from '../config/levels';
import { activeSpawns } from '../systems/spawning/spawner';
import { LEVEL_ORDER } from '../config/levels';
import { t } from '../utils/i18n';
import type { GameState } from '../types';

export const formatTime = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function text(g: CanvasRenderingContext2D, value: string, x: number, y: number, color = '#fff4d6', size = 10, align: CanvasTextAlign = 'left'): void {
  g.font = `bold ${size}px "Courier New", monospace`; g.textAlign = align;
  g.fillStyle = '#000'; g.fillText(value, x + 1, y + 1);
  g.fillStyle = color; g.fillText(value, x, y);
}

function bar(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ratio: number, color: string): void {
  g.fillStyle = '#000'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle = '#3a2a3e'; g.fillRect(x, y, w, h);
  g.fillStyle = color; g.fillRect(x, y, Math.ceil(w * Math.max(0, ratio)), h);
}

export function drawHud(g: CanvasRenderingContext2D, state: GameState, level: LevelConfig, localPlayerId: string): void {
  const player = state.players.find((p) => p.id === localPlayerId)!;
  const ratio = player.health / player.maxHealth;
  text(g, t('VIDA'), 8, 15);
  bar(g, 52, 8, 74, 8, ratio, ratio > 0.3 ? '#5fd35f' : '#ff4d3d');
  text(g, `${player.health}`, 132, 15);
  text(g, t('PONTOS {n}', { n: String(state.score).padStart(6, '0') }), VIEW.width - 8, 15, '#ffb02e', 10, 'right');
  text(g, t('ABATES {kills}/{total}', { kills: state.kills, total: activeSpawns(level, state.difficulty).length }), VIEW.width - 8, 27, '#fff4d6', 9, 'right');
  text(g, t('TEMPO {time}', { time: formatTime(state.time) }), 8, 29, '#fff4d6', 9);
  text(g, t('FASE {n}/20', { n: LEVEL_ORDER.indexOf(level) + 1 }), VIEW.width / 2, 38, '#fff4d6', 8, 'center');
  const boss = state.boss;
  if (boss.mode !== 'dormant' && boss.mode !== 'defeated') {
    text(g, t(BOSS.name) + (boss.phase === 2 ? t(' — FURIOSO!') : ''), VIEW.width / 2, 250, '#ffb02e', 9, 'center');
    bar(g, 90, 256, 300, 7, boss.health / boss.maxHealth, boss.phase === 2 ? '#ff4d3d' : '#e07a2e');
  }
}
