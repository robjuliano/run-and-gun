import { VIEW } from '../config/balance';
import type { LevelConfig } from '../config/levels';
import type { AssetStore } from './assets';
import { makeCanvas } from './sprites';
import { nextRandom } from '../utils/rng';

interface Layer { image: CanvasImageSource; width: number; factor: number }
const THEMES = [
  { sky: ['#6fc3e8', '#ffe0a8'], tint: 'rgba(0,0,0,0)' },
  { sky: ['#7a5aa8', '#ff9e5e'], tint: 'rgba(120,40,60,.16)' },
  { sky: ['#140f30', '#7a2a4e'], tint: 'rgba(20,10,60,.34)' },
] as const;

/** Parallax em camadas; o céu muda de cor conforme a fase avança. PNGs em backgrounds/ substituem. */
export class Background {
  private layers: Layer[];

  constructor(assets: AssetStore) {
    const specs = [
      { file: 'far', factor: 0.15, color: '#5b5f8e', win: '#9aa0c8', min: 50, max: 130, base: 230 },
      { file: 'mid', factor: 0.35, color: '#3d3557', win: '#ffd27a', min: 35, max: 100, base: 232 },
      { file: 'near', factor: 0.6, color: '#241d33', win: '#e8894a', min: 18, max: 55, base: 236 },
    ];
    this.layers = specs.map((s, index) => {
      const custom = assets.image(`assets/backgrounds/${s.file}.png`);
      if (custom) return { image: custom, width: custom.width, factor: s.factor };
      const width = 960;
      const [canvas, g] = makeCanvas(width, VIEW.height);
      const rng = { seed: 77 + index };
      for (let x = 0; x < width; ) {
        const w = Math.min(width - x, 34 + Math.floor(nextRandom(rng) * 50));
        const h = s.min + Math.floor(nextRandom(rng) * (s.max - s.min));
        g.fillStyle = s.color; g.fillRect(x, s.base - h, w - 3, h + 40);
        if (nextRandom(rng) < 0.4) g.fillRect(x + 8, s.base - h - 9, 12, 9);
        g.fillStyle = s.win;
        for (let wy = s.base - h + 6; wy < s.base - 8; wy += 12)
          for (let wx = x + 5; wx < x + w - 9; wx += 10) if (nextRandom(rng) < 0.45) g.fillRect(wx, wy, 4, 5);
        x += w;
      }
      return { image: canvas, width, factor: s.factor };
    });
  }

  draw(g: CanvasRenderingContext2D, cameraX: number, level: LevelConfig): void {
    const progress = Math.min(1, cameraX / (level.arena.left || 1)) * (THEMES.length - 1);
    const i = Math.min(THEMES.length - 2, Math.floor(progress));
    const blend = progress - i;
    for (const [theme, alpha] of [[THEMES[i]!, 1], [THEMES[i + 1]!, blend]] as const) {
      const gradient = g.createLinearGradient(0, 0, 0, VIEW.height);
      gradient.addColorStop(0, theme.sky[0]); gradient.addColorStop(1, theme.sky[1]);
      g.globalAlpha = alpha; g.fillStyle = gradient; g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    g.globalAlpha = 1;
    for (const layer of this.layers) {
      const offset = -((cameraX * layer.factor) % layer.width);
      for (let x = offset; x < VIEW.width; x += layer.width) g.drawImage(layer.image, Math.round(x), 0);
    }
    for (const [theme, alpha] of [[THEMES[i]!, 1 - blend], [THEMES[i + 1]!, blend]] as const) {
      g.globalAlpha = alpha; g.fillStyle = theme.tint; g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    g.globalAlpha = 1;
  }
}
