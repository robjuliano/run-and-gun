import type { LevelConfig, SpawnPoint } from './types';
import type { EnemyKind, Rect } from '../../types';

const G = 230; // altura do chão
const block = (x: number, w: number, h: number): Rect => ({ x, y: G - h, w, h });
const ledge = (x: number, y: number, w: number): Rect => ({ x, y, w, h: 8 });
const spawn = (n: number, section: number, kind: EnemyKind, x: number, triggerX: number, y = G): SpawnPoint =>
  ({ id: `s${n}`, kind, x, y, triggerX, section });

export const LEVEL_1: LevelConfig = {
  id: 'level-1', name: 'Centro da Quebrada', width: 6820, groundY: G, playerStart: { x: 60, y: G },
  solids: [
    { x: 0, y: G, w: 6820, h: 40 },
    // trecho inicial
    block(520, 34, 22), block(1180, 120, 18), block(1204, 72, 34),
    // trecho intermediário
    block(2050, 40, 30), block(2560, 220, 20), block(3180, 36, 36), block(3620, 90, 18), block(3710, 90, 36), block(3800, 90, 18),
    // trecho final
    block(4650, 44, 32), block(5150, 200, 22), block(5700, 40, 34),
  ],
  platforms: [
    ledge(820, 180, 110), ledge(1820, 182, 100), ledge(2330, 176, 120), ledge(2940, 180, 130),
    ledge(3380, 174, 100), ledge(4440, 180, 100), ledge(4960, 172, 110), ledge(5480, 180, 130),
    ledge(6360, 178, 70),
  ],
  crates: [
    { x: 360, y: G, drops: false }, { x: 960, y: G, drops: true }, { x: 1500, y: G, drops: false },
    { x: 2210, y: G, drops: true }, { x: 2880, y: G, drops: false }, { x: 3520, y: G, drops: true },
    { x: 4050, y: G, drops: false }, { x: 4860, y: G, drops: true }, { x: 5580, y: G, drops: false },
    { x: 6050, y: G, drops: true },
  ],
  pickups: [{ x: 4380, y: G }, { x: 6395, y: 178 }, { x: 6560, y: G }],
  sections: [
    { name: 'Rua da Feira', start: 0, gate: 1700 },
    { name: 'Obra Embargada', start: 1700, gate: 4300 },
    { name: 'Pátio do Condomínio', start: 4300, gate: 6260 },
  ],
  spawns: [
    spawn(1, 0, 'melee', 700, 380), spawn(2, 0, 'ranged', 1030, 700), spawn(3, 0, 'melee', 1480, 1160),
    spawn(4, 1, 'melee', 2240, 1910), spawn(5, 1, 'ranged', 2390, 2070, 176), spawn(6, 1, 'melee', 2900, 2560),
    spawn(7, 1, 'ranged', 3080, 2750), spawn(8, 1, 'melee', 3500, 3160), spawn(9, 1, 'melee', 4040, 3700),
    spawn(10, 1, 'ranged', 4170, 3860),
    spawn(11, 2, 'melee', 4900, 4560), spawn(12, 2, 'ranged', 5010, 4690, 172), spawn(13, 2, 'melee', 5600, 5260),
    spawn(14, 2, 'ranged', 5950, 5620), spawn(15, 2, 'melee', 6120, 5800),
  ],
  arena: { left: 6320, trigger: 6460, bossX: 6720, bossMinX: 6630, bossMaxX: 6770 },
};
