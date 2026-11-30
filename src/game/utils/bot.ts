import type { Simulation } from '../systems/simulation';
import type { PlayerCommand } from '../types';

/** Jogador automático simples, usado em testes para provar que a fase pode ser concluída. */
export function botCommand(sim: Simulation): PlayerCommand {
  const s = sim.state, p = s.players[0]!;
  const cmd: PlayerCommand = { left: false, right: false, jump: false, crouch: false, fire: true, run: false };
  const bossActive = s.boss.mode !== 'dormant';
  const targets = s.enemies.filter((e) => e.alive && Math.abs(e.x - p.x) < 280).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
  const incoming = s.projectiles.find((q) => q.active && q.owner === 'enemy' && q.kind === 'orb' && (p.x - q.x) * Math.sign(q.vx) > -16 && Math.abs(q.x - p.x) < 48 && q.y > p.y - 34);
  const jump = () => { cmd.jump = !p.jumpHeld; };
  if (bossActive) {
    const home = sim.level.arena.left + 150;
    const bomb = s.projectiles.find((q) => q.active && q.kind === 'bomb' && Math.abs(q.targetX - p.x) < 40);
    if (bomb) { const away = bomb.targetX > p.x || p.x > home + 120 ? 'left' : 'right'; cmd[p.x < sim.level.arena.left + 30 ? 'right' : away] = true; cmd.run = true; }
    else if (Math.abs(p.x - home) > 60) cmd[p.x < home ? 'right' : 'left'] = true;
    else if (p.facing !== 1) cmd.right = true;
  } else if (targets[0]) {
    const e = targets[0], dx = e.x - p.x, dir = dx > 0 ? 'right' : 'left';
    if (p.facing !== Math.sign(dx)) cmd[dir] = true;
    if (e.y < p.y - 24 && p.onGround) jump();
    else if (e.y > p.y + 12 || Math.abs(dx) > 200) cmd[dir] = true;
  } else cmd.right = true;
  // Não fica atirando parado contra um obstáculo entre ele e um inimigo.
  if (!bossActive && targets[0]) {
    const enemy = targets[0];
    const blocked = sim.level.solids.some((r) => r.y < p.y - 18 && r.y + r.h > p.y - 18 && r.x < Math.max(p.x, enemy.x) && r.x + r.w > Math.min(p.x, enemy.x));
    if (blocked) cmd[enemy.x > p.x ? 'right' : 'left'] = true;
  }
  // Obstáculo (sólido ou caixa) logo à frente: pula.
  const dir = cmd.right ? 1 : cmd.left ? -1 : 0;
  const ahead = [...sim.level.solids, ...s.crates.filter((c) => c.alive)].some((r) => dir !== 0 && r.y < p.y - 1 && r.y + r.h > p.y - p.h && (dir > 0 ? r.x - p.x < 30 && r.x > p.x : p.x - (r.x + r.w) < 30 && r.x < p.x));
  if (ahead) jump();
  if (incoming && p.onGround) { if (incoming.y > p.y - 15) jump(); else { cmd.crouch = true; cmd.jump = false; cmd.left = cmd.right = false; } }
  return cmd;
}
