import { CHARACTERS } from './characters';
import { LEVEL_ORDER } from './levels';
import { COMBAT, SCORING } from './balance';
import { BOSS } from './enemies/boss';
import { ENEMIES } from './enemies';
import { RANKS } from '../systems/progression';
import { activeSpawns } from '../systems/spawning/spawner';
import { maximumScore } from '../systems/scoring';

/** Exportado no build para o servidor validar as mesmas regras usadas pelo jogo. */
export function createRankingCatalog() {
  return {
    version: 1,
    levels: LEVEL_ORDER.map((level) => ({
      id: level.id, name: level.name, crates: level.crates.length, parTime: level.parTime ?? 180,
      difficulties: Object.fromEntries((['easy', 'normal', 'hard'] as const).map((difficulty) => {
        const spawns = activeSpawns(level, difficulty);
        return [difficulty, { enemies: spawns.length, melee: spawns.filter((s) => s.kind === 'melee').length, ranged: spawns.filter((s) => s.kind === 'ranged').length, maxScore: maximumScore(level, difficulty) }];
      })),
    })),
    characters: Object.fromEntries(CHARACTERS.map((c) => [c.id, { maxHealth: c.maxHealth, fireCooldown: c.fireCooldown }])),
    ranks: RANKS,
    points: { melee: ENEMIES.melee.score, ranged: ENEMIES.ranged.score, crate: COMBAT.crateScore, boss: BOSS.score, timeLimit: SCORING.timeBonusLimit, perSecond: SCORING.timeBonusPerSecond },
  };
}
