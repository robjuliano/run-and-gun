import type { PlayerCommand } from '../types';
import type { SfxName } from './audio/eventMap';

export const FLIGHT = { width: 480, height: 270, duration: 30, health: 3, pickupInterval: 7, bossBonus: 2000 };
export const AIR_PRODUCTS = {
  balm: { name: 'BALM Leave-in', color: '#f597c3', effect: 'Melhora os tiros' },
  oil: { name: 'Beard Oil', color: '#bc98f3', effect: 'Escudo contra 1 impacto por 10s' },
  aftershave: { name: 'After Shave', color: '#68cbff', effect: 'Recupera 1 vida' },
  shampoo: { name: 'Barley Shampoo', color: '#d0c080', effect: 'Remove os tiros inimigos' },
} as const;
export type AirPickupKind = keyof typeof AIR_PRODUCTS;
export const AIR_WEAPONS = [
  { name: 'Tiro duplo', cooldown: 0.18, damage: 1, offsets: [-7, 7], angles: [0, 0] },
  { name: 'Tiro triplo', cooldown: 0.16, damage: 1, offsets: [-10, 0, 10], angles: [-0.08, 0, 0.08] },
  { name: 'Rajada em leque', cooldown: 0.14, damage: 1, offsets: [-12, -6, 0, 6, 12], angles: [-0.25, -0.12, 0, 0.12, 0.25] },
  { name: 'Tempestade de plasma', cooldown: 0.12, damage: 2, offsets: [-14, -7, 0, 7, 14], angles: [-0.22, -0.1, 0, 0.1, 0.22] },
] as const;
export interface AirTarget { x: number; y: number; hp: number; kind: 'plane' | 'eggplant'; phase: number; fired: boolean }
export interface AirBullet { x: number; y: number; vx: number; vy: number; hostile: boolean; power?: number }
export interface AirBurst { x: number; y: number; life: number }
export interface AirPickup { x: number; y: number; phase: number; kind?: AirPickupKind }
export interface AirBoss {
  x: number; y: number; hp: number; maxHp: number; mode: 'entering' | 'fighting' | 'dying' | 'defeated';
  timer: number; attack: number; aimX: number; aimY: number; hitFlash: number;
}
export interface FlightState {
  time: number; status: 'playing' | 'victory' | 'defeat'; health: number; score: number; kills: number;
  x: number; y: number; invulnerable: number; cooldown: number; spawnAt: number; seed: number;
  targets: AirTarget[]; bullets: AirBullet[]; bursts: AirBurst[];
  weaponLevel: number; collected: number; nextPickupAt: number; pickups: AirPickup[]; upgradeFlash: number; boss: AirBoss | null;
  nextSupportAt: number; supportDrops: number; shield: number; shieldTimer: number; cleanseFlash: number; pickupNotice: string;
}
/** Etapa independente: nunca altera a pontuação nem as conquistas das fases terrestres. */
export class FlightSimulation {
  readonly state: FlightState;
  constructor(readonly destination: string, readonly route: number, seed = 1) {
    this.state = { time: 0, status: 'playing', health: FLIGHT.health, score: 0, kills: 0, x: 240, y: 218,
      invulnerable: 0, cooldown: 0, spawnAt: 1.5, seed: seed >>> 0, targets: [], bullets: [], bursts: [],
      weaponLevel: 0, collected: 0, nextPickupAt: 4, pickups: [], upgradeFlash: 0, boss: null,
      nextSupportAt: 12, supportDrops: 0, shield: 0, shieldTimer: 0, cleanseFlash: 0, pickupNotice: '' };
  }
  private random(): number { this.state.seed = (Math.imul(this.state.seed, 1664525) + 1013904223) >>> 0; return this.state.seed / 4294967296; }
  step(command: PlayerCommand, dt: number): SfxName[] {
    const s = this.state, sounds: SfxName[] = [];
    if (s.status !== 'playing') return sounds;
    s.time += dt; s.invulnerable = Math.max(0, s.invulnerable - dt); s.cooldown = Math.max(0, s.cooldown - dt); s.upgradeFlash = Math.max(0, s.upgradeFlash - dt);
    s.shieldTimer = Math.max(0, s.shieldTimer - dt); if (s.shieldTimer === 0) s.shield = 0;
    s.cleanseFlash = Math.max(0, s.cleanseFlash - dt);
    let dx = Number(command.right) - Number(command.left), dy = Number(command.crouch) - Number(command.jump);
    const length = Math.hypot(dx, dy); if (length > 1) { dx /= length; dy /= length; }
    s.x = Math.max(18, Math.min(462, s.x + dx * 150 * dt)); s.y = Math.max(56, Math.min(246, s.y + dy * 150 * dt));
    if (command.fire && s.cooldown === 0) {
      const weapon = AIR_WEAPONS[s.weaponLevel]!;
      s.cooldown = weapon.cooldown;
      weapon.offsets.forEach((offset, i) => s.bullets.push({ x: s.x + offset, y: s.y - 20, vx: Math.sin(weapon.angles[i]!) * 320, vy: -Math.cos(weapon.angles[i]!) * 320, hostile: false, power: s.weaponLevel }));
      sounds.push('shoot');
    }
    if (s.time >= s.nextPickupAt && s.weaponLevel < 3 && s.pickups.length < 2 && s.boss?.mode !== 'dying') {
      s.nextPickupAt = s.time + FLIGHT.pickupInterval;
      s.pickups.push({ x: Math.max(36, Math.min(444, s.x + (this.random() - 0.5) * 150)), y: 42, phase: this.random() * Math.PI * 2, kind: 'balm' });
    }
    if (s.time >= s.nextSupportAt && s.pickups.length < 2 && s.boss?.mode !== 'dying') {
      const kinds = ['oil', 'shampoo', 'aftershave'] as const;
      const kind = s.health === 1 ? 'aftershave' : kinds[s.supportDrops % kinds.length]!;
      s.supportDrops++; s.nextSupportAt = s.time + 12;
      s.pickups.push({ x: Math.max(36, Math.min(444, s.x + (this.random() - 0.5) * 150)), y: 42, phase: this.random() * Math.PI * 2, kind });
    }
    for (const pickup of s.pickups) {
      pickup.y += 24 * dt;
      if (Math.abs(pickup.x - s.x) < 25 && Math.abs(pickup.y - s.y) < 28) {
        const kind = pickup.kind ?? 'balm';
        pickup.y = 500; s.collected++; s.score += 100; s.upgradeFlash = 2; sounds.push('pickup');
        if (kind === 'balm') { s.weaponLevel = Math.min(3, s.weaponLevel + 1); s.cooldown = 0; s.pickupNotice = 'TIRO MELHORADO!'; }
        if (kind === 'oil') { s.shield = 1; s.shieldTimer = 10; s.pickupNotice = 'Beard Oil · Escudo ativado!'; }
        if (kind === 'aftershave') { s.pickupNotice = s.health < FLIGHT.health ? 'After Shave · +1 vida!' : 'After Shave · Vida cheia · +100 pontos'; s.health = Math.min(FLIGHT.health, s.health + 1); }
        if (kind === 'shampoo') { s.bullets = s.bullets.filter((b) => !b.hostile); s.cleanseFlash = 0.6; s.pickupNotice = 'Barley Shampoo · Tiros removidos!'; }
      }
    }
    s.pickups = s.pickups.filter((p) => p.y < 290);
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
    if (!s.boss && s.time >= FLIGHT.duration) {
      const hp = 260 + this.route * 8;
      s.boss = { x: 240, y: -60, hp, maxHp: hp, mode: 'entering', timer: 2, attack: 0, aimX: s.x, aimY: s.y, hitFlash: 0 };
      sounds.push('enemyShot');
    }
    const boss = s.boss;
    if (boss) {
      boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      if (boss.mode === 'entering' || boss.mode === 'fighting') boss.x = 240 + Math.sin((s.time - FLIGHT.duration) * 0.65) * 115;
      if (boss.mode === 'entering') {
        boss.y = Math.min(78, boss.y + 65 * dt);
        if (boss.y === 78) { boss.mode = 'fighting'; boss.timer = 1.8; boss.aimX = s.x; boss.aimY = s.y; }
      } else if (boss.mode === 'fighting') {
        const previousTimer = boss.timer; boss.timer -= dt;
        if (previousTimer > 0.65 && boss.timer <= 0.65) { boss.aimX = s.x; boss.aimY = s.y; }
        if (boss.timer <= 0) {
          const enraged = boss.hp <= boss.maxHp / 2;
          const aim = Math.atan2(boss.aimX - boss.x, boss.aimY - boss.y);
          const angles = boss.attack % 2 ? [-0.8, -0.53, -0.26, 0, 0.26, 0.53, 0.8] : [-0.18, 0, 0.18].map((angle) => angle + aim);
          for (const angle of angles) s.bullets.push({ x: boss.x, y: boss.y + 25, vx: Math.sin(angle) * (enraged ? 105 : 85), vy: Math.cos(angle) * (enraged ? 105 : 85), hostile: true });
          boss.attack++; boss.timer = enraged ? 1.25 : 1.9; sounds.push('enemyShot');
        }
      } else if (boss.mode === 'dying') {
        boss.timer -= dt;
        if (Math.floor((boss.timer + dt) * 12) !== Math.floor(boss.timer * 12)) s.bursts.push({ x: boss.x + (this.random() - 0.5) * 90, y: boss.y + (this.random() - 0.5) * 50, life: 0.55 });
        if (boss.timer <= 0) { boss.mode = 'defeated'; s.status = 'victory'; sounds.push('gate'); }
      }
    }
    const damage = (x: number, y: number) => {
      if (s.invulnerable > 0 || s.boss?.mode === 'dying' || s.status !== 'playing') return;
      if (s.shield > 0) { s.shield = 0; s.shieldTimer = 0; s.invulnerable = 0.7; s.bursts.push({ x, y, life: 0.2 }); sounds.push('hit'); return; }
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
          bullet.y = -500; target.hp -= AIR_WEAPONS[bullet.power ?? 0]!.damage;
          if (target.hp <= 0) { s.kills++; s.score += target.kind === 'plane' ? 100 : 150; s.bursts.push({ x: target.x, y: target.y, life: 0.4 }); sounds.push('explosion'); }
        } else if (boss && boss.mode === 'fighting' && Math.abs(bullet.x - boss.x) < 52 && Math.abs(bullet.y - boss.y) < 29) {
          bullet.y = -500; boss.hp = Math.max(0, boss.hp - AIR_WEAPONS[bullet.power ?? 0]!.damage); boss.hitFlash = 0.07;
          if (boss.hp === 0) {
            boss.mode = 'dying'; boss.timer = 1.4; s.score += FLIGHT.bossBonus; s.bursts.push({ x: boss.x, y: boss.y, life: 0.6 }); sounds.push('explosion');
            s.targets.forEach((e) => e.hp = 0); s.bullets.forEach((b) => { if (b.hostile) b.y = 500; });
          }
        }
      }
    }
    if (boss?.mode === 'fighting' && Math.abs(s.x - boss.x) < 58 && Math.abs(s.y - boss.y) < 38) damage(s.x, s.y);
    for (const target of s.targets) {
      if (target.hp > 0 && Math.abs(target.x - s.x) < 22 && Math.abs(target.y - s.y) < 24) {
        target.hp = 0; s.bursts.push({ x: target.x, y: target.y, life: 0.4 }); damage(s.x, s.y);
      }
    }
    s.targets = s.targets.filter((e) => e.hp > 0 && e.y < 310);
    s.bullets = s.bullets.filter((b) => b.y > -30 && b.y < 300 && b.x > -20 && b.x < 500);
    s.bursts.forEach((b) => b.life -= dt); s.bursts = s.bursts.filter((b) => b.life > 0);
    return sounds;
  }
}
