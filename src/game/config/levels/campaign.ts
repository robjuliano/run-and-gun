import type { LevelConfig, SpawnPoint } from './types';

const NAMES = ['Bosque dos Barbados', 'Dunas da Discórdia', 'Porto Sem Lei', 'Forja de Fogo',
  'Bairro do Caos', 'Floresta Sombria', 'Estrada da Poeira', 'Docas da Meia-Noite', 'Vale das Cinzas',
  'Cidade Sitiada', 'Trilha dos Exilados', 'Deserto de Aço', 'Estaleiro Abandonado', 'Cratera Vermelha',
  'Última Quebrada', 'Selva dos Renegados', 'Tempestade de Areia', 'Porto dos Condenados', 'Fortaleza do Mayhem'];
const THEMES = ['forest', 'desert', 'docks', 'volcano', 'city'] as const;
const SECTION_NAMES = { city: ['Ruas Ocupadas', 'Viaduto', 'Último Quarteirão'], forest: ['Entrada do Bosque', 'Trilha Fechada', 'Clareira'],
  desert: ['Dunas', 'Oásis Seco', 'Cânion'], docks: ['Contêineres', 'Cais', 'Estaleiro'], volcano: ['Cinzas', 'Rio de Lava', 'Fortaleza'] };

/** Mapas próprios e determinísticos: geometrias, distribuição e mistura de inimigos variam por fase. */
function buildLevel(name: string, index: number): LevelConfig {
  const number = index + 2, theme = THEMES[index % THEMES.length]!;
  const groundY = 230, width = 6500 + index * 180, arenaLeft = width - 500;
  const gates = [Math.round((arenaLeft - 60) / 3), Math.round((arenaLeft - 60) * 2 / 3), arenaLeft - 60];
  const sections = gates.map((gate, section) => ({ name: SECTION_NAMES[theme][section]!, start: section ? gates[section - 1]! : 0, gate }));
  const solids = [{ x: 0, y: groundY, w: width, h: 40 }];
  const platforms: LevelConfig['platforms'] = [], crates: LevelConfig['crates'] = [], pickups: LevelConfig['pickups'] = [];
  const spawns: SpawnPoint[] = [];
  const enemyCount = 18 + index * 2;
  for (let section = 0; section < 3; section++) {
    const area = sections[section]!, length = area.gate - area.start;
    for (let j = 0; j < 2 + index % 2; j++) {
      const x = Math.round(area.start + length * (j + 1) / (3 + index % 2));
      const h = 16 + (index + j) % 3 * 7;
      solids.push({ x, y: groundY - h, w: 30 + (index % 3) * 10, h });
      platforms.push({ x: x + 110, y: 176 + (index % 3) * 4, w: 110, h: 8 });
    }
    for (let j = 0; j < 3; j++) crates.push({ x: Math.round(area.start + 220 + j * (length - 380) / 3), y: groundY, drops: true });
    for (let j = 0; j < 3; j++) pickups.push({ x: Math.round(area.start + 400 + j * (length - 520) / 3), y: groundY });
    const count = Math.floor(enemyCount / 3) + (section < enemyCount % 3 ? 1 : 0);
    for (let j = 0; j < count; j++) {
      let x = Math.round(area.start + 420 + j * (length - 560) / Math.max(1, count - 1));
      for (const block of solids.slice(1)) if (x > block.x - 20 && x < block.x + block.w + 20) x = block.x + block.w + 24;
      spawns.push({ id: `l${number}-s${spawns.length + 1}`, kind: (j + index + section) % (index > 10 ? 2 : 3) === 0 ? 'ranged' : 'melee',
        x, y: groundY, triggerX: Math.max(area.start + 80, x - 280), section });
    }
  }
  pickups.push({ x: arenaLeft + 70, y: groundY }, { x: arenaLeft + 150, y: groundY });
  return { id: `level-${number}`, name, theme, parTime: 240 + index * 12, width, groundY, playerStart: { x: 60, y: groundY },
    solids, platforms, crates, pickups, sections, spawns,
    tents: { maxDrops: 4 + Math.floor(index / 3), firstDrop: 14 + index % 4, minInterval: Math.max(12, 29 - index), intervalVariation: 10 },
    arena: { left: arenaLeft, trigger: arenaLeft + 140, bossX: width - 100, bossMinX: width - 190, bossMaxX: width - 50 } };
}

export const CAMPAIGN_LEVELS = NAMES.map(buildLevel);
