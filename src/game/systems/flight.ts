import type { PlayerCommand } from '../types';
import type { SfxName } from './audio/eventMap';

export const FLIGHT = { width: 480, height: 270, duration: 30, health: 3 };
export interface AirTarget { x: number; y: number; hp: number; kind: 'plane' | 'eggplant'; phase: number; fired: boolean }
export interface AirBullet { x: number; y: number; vx: number; vy: number; hostile: boolean }
export interface AirBurst { x: number; y: number; life: number }
export interface FlightState {
  time: number; status: 'playing' | 'victory' | 'defeat'; health: number; score: number; kills: number;
  x: number; y: number; invulnerable: number; cooldown: number; spawnAt: number; seed: number;
  targets: AirTarget[]; bullets: AirBullet[]; bursts: AirBurst[];
}
/** Etapa independente: nunca altera a pontuação nem as conquistas das fases terrestres. */
export class FlightSimulation {
  readonly state: FlightState;
  constructor(readonly destination: string, readonly route: number, seed = 1) {
    this.state = { time: 0, status: 'playing', health: FLIGHT.health, score: 0, kills: 0, x: 240, y: 218,
      invulnerable: 0, cooldown: 0, spawnAt: 1.5, seed: seed >>> 0, targets: [], bullets: [], bursts: [] };
  }
  private random(): number { this.state.seed = (Math.imul(this.state.seed, 1664525) + 1013904223) >>> 0; return this.state.seed / 4294967296; }
  step(command: PlayerCommand, dt: number): SfxName[] {
    const s = this.state, sounds: SfxName[] = [];
    if (s.status !== 'playing') return sounds;
    s.time += dt; s.invulnerable = Math.max(0, s.invulnerable - dt); s.cooldown = Math.max(0, s.cooldown - dt);
    let dx = Number(command.right) - Number(command.left), dy = Number(command.crouch) - Number(command.jump);
    const length = Math.hypot(dx, dy); if (length > 1) { dx /= length; dy /= length; }
    s.x = Math.max(18, Math.min(462, s.x + dx * 150 * dt)); s.y = Math.max(56, Math.min(246, s.y + dy * 150 * dt));
    if (command.fire && s.cooldown === 0) {
      s.cooldown = 0.18;
      s.bullets.push({ x: s.x - 7, y: s.y - 17, vx: 0, vy: -300, hostile: false }, { x: s.x + 7, y: s.y - 17, vx: 0, vy: -300, hostile: false });
      sounds.push('shoot');
    }
    if (s.time >= s.spawnAt && s.time < FLIGHT.duration - 3) {
      s.spawnAt = s.time + Math.max(0.6, 1.3 - this.route * 0.025);
      const count = this.route > 8 && this.random() > 0.5 ? 2 : 1;
      for (let i = 0; i < count; i++) s.targets.push({ x: 32 + this.random() * 416, y: -24 - i * 38, hp: 2, kind: this.random() < 0.2 ? 'eggplant' : 'plane', phase: this.random() * Math.PI * 2, fired: false });
    }
    for (const target of s.targets) {
      target.y += (38 + this.route * 1.5) * dt;
      target.x = Math.max(18, Math.min(462, target.x + Math.sin(s.time * 2 + target.phase) * 16 * dt));
      if (!target.fired && target.kind === 'plane' && target.y > 38) {
        target.fired = true;
        const distance = Math.max(1, Math.hypot(s.x - target.x, s.y - target.y));
        s.bullets.push({ x: target.x, y: target.y + 15, vx: (s.x - target.x) / distance * 75, vy: (s.y - target.y) / distance * 75, hostile: true });
      }
    }
    const damage = (x: number, y: number) => {
      if (s.invulnerable > 0) return;
      s.health--; s.invulnerable = 1.4; s.bursts.push({ x, y, life: 0.35 }); sounds.push('hurt');
      if (s.health === 0) s.status = 'defeat';
    };
    for (const bullet of s.bullets) {
      bullet.x += bullet.vx * dt; bullet.y += bullet.vy * dt;
      if (bullet.hostile) {
        if (Math.abs(bullet.x - s.x) < 9 && Math.abs(bullet.y - s.y) < 13) { bullet.y = 500; damage(s.x, s.y); }
      } else {
        const target = s.targets.find((e) => e.hp > 0 && Math.abs(bullet.x - e.x) < 15 && Math.abs(bullet.y - e.y) < 17);
        if (target) {
          bullet.y = -500; target.hp--;
          if (target.hp === 0) { s.kills++; s.score += target.kind === 'plane' ? 100 : 150; s.bursts.push({ x: target.x, y: target.y, life: 0.4 }); sounds.push('explosion'); }
        }
      }
    }
    for (const target of s.targets) {
      if (target.hp > 0 && Math.abs(target.x - s.x) < 22 && Math.abs(target.y - s.y) < 24) {
        target.hp = 0; s.bursts.push({ x: target.x, y: target.y, life: 0.4 }); damage(s.x, s.y);
      }
    }
    s.targets = s.targets.filter((e) => e.hp > 0 && e.y < 310);
    s.bullets = s.bullets.filter((b) => b.y > -30 && b.y < 300 && b.x > -20 && b.x < 500);
    s.bursts.forEach((b) => b.life -= dt); s.bursts = s.bursts.filter((b) => b.life > 0);
    if (s.status === 'playing' && s.time >= FLIGHT.duration) { s.time = FLIGHT.duration; s.status = 'victory'; sounds.push('gate'); }
    return sounds;
  }
}
