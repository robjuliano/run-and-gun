import { FIXED_STEP } from '../../src/game/config/balance';
import { Simulation } from '../../src/game/systems/simulation';
import type { GameEvent } from '../../src/game/events/gameEvents';
import { botCommand } from '../../src/game/utils/bot';

export function playWithBot(sim: Simulation, maxSeconds = 600) {
  const events: GameEvent[] = [];
  let bossStart = 0, bossEnd = 0;
  const heals: number[] = [];
  while (sim.state.status === 'playing' && sim.state.time < maxSeconds) {
    for (const e of sim.step({ 'player-1': botCommand(sim) }, FIXED_STEP)) {
      events.push(e);
      if (e.type === 'bossEncounter') bossStart = sim.state.time;
      if (e.type === 'bossDefeated') bossEnd = sim.state.time;
      if (e.type === 'pickup') heals.push(sim.state.time);
    }
  }
  return { events, bossSeconds: bossEnd - bossStart, heals };
}
