import type { GameEvent } from '../events/gameEvents';
import { t } from '../utils/i18n';

interface Particle { active: boolean; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; text: string }

/** Efeitos puramente visuais, com pool fixo de partículas. */
export class Effects {
  readonly pool: Particle[] = Array.from({ length: 220 }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, color: '', text: '' }));
  private cursor = 0;
  shake = 0;
  flash = 0;

  private add(p: Partial<Particle> & { x: number; y: number; life: number }): void {
    const slot = this.pool[this.cursor]!;
    this.cursor = (this.cursor + 1) % this.pool.length;
    Object.assign(slot, { vx: 0, vy: 0, size: 2, color: '#fff', text: '' }, p, { active: true, max: p.life });
  }

  private burst(x: number, y: number, count: number, speed: number, colors: string[], size: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
      this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.2 + Math.random() * 0.35, size: size * (0.5 + Math.random()), color: colors[i % colors.length]! });
    }
  }

  handle(event: GameEvent): void {
    switch (event.type) {
      case 'tentLanded': this.burst(event.x, event.y - 2, 18, 85, ['#c6b48c', '#eee2bc'], 3); this.shake = Math.max(this.shake, 0.15); break;
      case 'tentDestroyed': this.burst(event.x, event.y, 24, 100, ['#284f80', '#d4df29', '#a7bec7'], 4); this.shake = Math.max(this.shake, 0.15); break;
      case 'eggplantDestroyed': this.burst(event.x, event.y, 26, 120, ['#9e45cf', '#5c2388', '#9bc44c'], 5); this.shake = Math.max(this.shake, .2); break;
      case 'eggplantLanded': this.burst(event.x, event.y - 2, 18, 80, ['#c6b48c', '#a665b8'], 3); this.shake = Math.max(this.shake, .2); break;
      case 'impact': this.burst(event.x, event.y, 5, 70, ['#fff3a0', '#ffb02e'], 2); break;
      case 'enemyKilled': this.burst(event.x, event.y, 16, 110, ['#ffb02e', '#ff4d3d', '#fff4d6'], 3); this.add({ x: event.x, y: event.y - 16, vy: -26, life: 0.9, text: `+${event.score}`, color: '#fff3a0' }); break;
      case 'crateDestroyed': this.burst(event.x, event.y, 14, 120, ['#c98d4a', '#7a4c22'], 4); break;
      case 'explosion': this.burst(event.x, event.y, 18, event.size * 5, ['#fff3a0', '#ffb02e', '#ff4d3d', '#555063'], 5); this.shake = Math.max(this.shake, 0.18); break;
      case 'playerDamaged': this.burst(event.x, event.y, 8, 80, ['#ff4d3d'], 3); this.shake = Math.max(this.shake, 0.2); this.flash = 0.25; this.add({ x: event.x, y: event.y - 20, vy: -26, life: 0.8, text: `-${event.amount}`, color: '#ff7a6a' }); break;
      case 'pickup': this.add({ x: event.x, y: event.y, vy: -30, life: 1, text: t('+{n} VIDA', { n: event.heal }), color: '#8dff9a' }); break;
      case 'playerShot': this.add({ x: event.x, y: event.y + 2, vx: -20, vy: -60, life: 0.3, size: 1.5, color: '#e8c15a' }); break;
      case 'bossDefeated': this.burst(event.x, event.y, 60, 220, ['#fff3a0', '#ffb02e', '#ff4d3d'], 6); this.shake = 0.7; break;
      default: break;
    }
  }

  update(dt: number): void {
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt);
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (!p.text) p.vy += 220 * dt;
    }
  }

  draw(g: CanvasRenderingContext2D): void {
    g.textAlign = 'center'; g.font = 'bold 9px "Courier New", monospace';
    for (const p of this.pool) {
      if (!p.active) continue;
      g.globalAlpha = Math.min(1, (p.life / p.max) * 2);
      if (p.text) { g.fillStyle = '#000'; g.fillText(p.text, p.x + 1, p.y + 1); g.fillStyle = p.color; g.fillText(p.text, p.x, p.y); }
      else { g.fillStyle = p.color; g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
    }
    g.globalAlpha = 1;
  }
}
