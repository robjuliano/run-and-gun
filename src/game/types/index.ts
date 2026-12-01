export type DifficultyId = 'easy' | 'normal' | 'hard';
export type EnemyKind = 'melee' | 'ranged';

export interface Rect { x: number; y: number; w: number; h: number }

/** Intenção do jogador em um passo. Teclado, toque, bot ou rede produzem o mesmo formato. */
export interface PlayerCommand { left: boolean; right: boolean; jump: boolean; crouch: boolean; fire: boolean; run: boolean; interact?: boolean }

/** Corpo físico: x é o centro e y é a base (pés). */
export interface Body { x: number; y: number; w: number; h: number; vx: number; vy: number; onGround: boolean }

export interface PlayerState extends Body {
  id: string; characterId: string; facing: 1 | -1;
  health: number; maxHealth: number; alive: boolean;
  invulnerable: number; hurtTimer: number; fireTimer: number; shootAnim: number; deathTimer: number;
  crouching: boolean; running: boolean; jumpHeld: boolean; dropTimer: number; idleTimer: number;
  tentId?: string; interactHeld?: boolean;
}

export interface EnemyState extends Body {
  id: string; spawnId: string; kind: EnemyKind; section: number; facing: 1 | -1;
  health: number; maxHealth: number; alive: boolean;
  mode: 'patrol' | 'chase' | 'windup' | 'recover' | 'idle' | 'dead';
  timer: number; cooldown: number; homeX: number; hitFlash: number; deathTimer: number;
}

export type BossMode = 'dormant' | 'intro' | 'rest' | 'telegraph' | 'attack' | 'dying' | 'defeated';
export type BossAttack = 'volley' | 'mortar';

export interface BossState extends Body {
  id: string; health: number; maxHealth: number; mode: BossMode; attack: BossAttack;
  timer: number; shotsLeft: number; phase: 1 | 2; hitFlash: number; attackCount: number; dir: 1 | -1;
}

export interface Projectile {
  active: boolean; id: number; owner: 'player' | 'enemy'; ownerId: string; kind: 'bullet' | 'orb' | 'bomb';
  x: number; y: number; w: number; h: number; vx: number; vy: number; gravity: number; damage: number; life: number; targetX: number;
}

export interface CrateState { id: string; x: number; y: number; w: number; h: number; health: number; alive: boolean; drops: boolean; hitFlash: number }
export interface PickupState { id: string; x: number; y: number; vy: number; heal: number; active: boolean }

/** Barraca: x é o centro e y é a base, como nos corpos físicos. */
export interface TentState {
  id: string; x: number; y: number; w: number; h: number; vy: number; groundY: number;
  phase: 'warning' | 'falling' | 'landed'; timer: number; hitPlayers: string[];
  health: number; hitFlash: number;
}

export interface EggplantState {
  id: string; x: number; y: number; w: number; h: number; vy: number; groundY: number;
  health: number; hitFlash: number; phase: 'warning' | 'falling' | 'landed'; timer: number;
}

export type MatchStatus = 'playing' | 'victory' | 'defeat';

export interface RunStats {
  shots: number; hits: number; damageTaken: number; healing: number;
  meleeKills: number; rangedKills: number; tentsEntered: number; tentsDestroyed: number; eggplantsDestroyed: number;
}

/** Estado completo e serializável (JSON) de uma partida. Não guarda nada de renderização. */
export interface GameState {
  levelId: string; difficulty: DifficultyId; status: MatchStatus;
  time: number; tick: number; score: number; kills: number; seed: number; nextId: number;
  players: PlayerState[]; enemies: EnemyState[]; boss: BossState;
  projectiles: Projectile[]; crates: CrateState[]; pickups: PickupState[];
  tents: TentState[]; tentDrops: number; nextTentAt: number;
  eggplants: EggplantState[]; eggplantDrops: number; nextEggplantAt: number;
  spawned: string[]; openGates: number[]; arenaLocked: boolean;
  stats: RunStats;
}
