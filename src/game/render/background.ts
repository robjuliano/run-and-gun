import { VIEW } from '../config/balance';
import type { LevelConfig } from '../config/levels';
import type { AssetStore } from './assets';
import { makeCanvas } from './sprites';
import { nextRandom } from '../utils/rng';
import { drawBrandSign, hasBrandSign } from './branding';

interface Layer { image: CanvasImageSource; width: number; factor: number }
const THEMES = [
  { sky: ['#6fc3e8', '#ffe0a8'], tint: 'rgba(0,0,0,0)' },
  { sky: ['#7a5aa8', '#ff9e5e'], tint: 'rgba(120,40,60,.16)' },
  { sky: ['#140f30', '#7a2a4e'], tint: 'rgba(20,10,60,.34)' },
] as const;

/** Parallax em camadas; o céu muda de cor conforme a fase avança. PNGs em backgrounds/ substituem. */
export class Background {
  private layers: Layer[];
  private logo?: CanvasImageSource;

  constructor(assets: AssetStore) {
    this.logo = assets.image('assets/branding/gluehair.png');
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
      const signLocations: { x: number; y: number }[] = [];
      for (let x = 0; x < width; ) {
        const w = Math.min(width - x, 34 + Math.floor(nextRandom(rng) * 50));
        const h = s.min + Math.floor(nextRandom(rng) * (s.max - s.min));
        g.fillStyle = s.color; g.fillRect(x, s.base - h, w - 3, h + 40);
        if (nextRandom(rng) < 0.4) g.fillRect(x + 8, s.base - h - 9, 12, 9);
        g.fillStyle = s.win;
        for (let wy = s.base - h + 6; wy < s.base - 8; wy += 12)
          for (let wx = x + 5; wx < x + w - 9; wx += 10) if (nextRandom(rng) < 0.45) g.fillRect(wx, wy, 4, 5);
        if (index === 2 && w >= 42 && h >= 40) signLocations.push({ x: x + Math.floor((w - 30) / 2), y: s.base - h + 5 });
        x += w;
      }
      // Apenas uma fachada no painel inteiro: nunca uma placa por prédio.
      if (signLocations.length) {
        const sign = signLocations[Math.floor(nextRandom({ seed: 1701 }) * signLocations.length)]!;
        drawBrandSign(g, this.logo, sign.x, sign.y, 30);
      }
      return { image: canvas, width, factor: s.factor };
    });
  }

  draw(g: CanvasRenderingContext2D, cameraX: number, level: LevelConfig): void {
    if (level.theme && level.theme !== 'city') { this.drawLandscape(g, cameraX, level.theme); return; }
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

  private drawLandscape(g: CanvasRenderingContext2D, cameraX: number, theme: NonNullable<LevelConfig['theme']>): void {
    const palettes = { forest: ['#11382f', '#72a58a', '#163d35', '#285c45'], desert: ['#ba6b43', '#f7da91', '#9b5941', '#cc945e'],
      docks: ['#112d4a', '#7792a1', '#25364b', '#325f78'], volcano: ['#210f28', '#bc4a36', '#3b2232', '#5b2930'], city: ['#140f30', '#7a2a4e', '#241d33', '#3d3557'] };
    const p = palettes[theme];
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height); sky.addColorStop(0, p[0]!); sky.addColorStop(1, p[1]!);
    g.fillStyle = sky; g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.fillStyle = theme === 'desert' ? '#fff2b0' : '#b9c9c2'; g.fillRect(365 - Math.round(cameraX * .02) % 150, 35, 22, 22);
    for (const [layer, factor] of [[0, .18], [1, .5]] as const) {
      const spacing = theme === 'docks' ? 130 : 100;
      const offset = -((cameraX * factor) % spacing);
      for (let x = offset - spacing; x < VIEW.width; x += spacing) {
        const y = 80 + layer * 40;
        g.fillStyle = p[layer + 2]!;
        if (theme === 'forest') {
          g.fillRect(x + 38, y + 15, 14, 190);
          for (let crown = 0; crown < 3; crown++) { g.beginPath(); g.moveTo(x + 45, y - 25 + crown * 25); g.lineTo(x + 5, y + 45 + crown * 25); g.lineTo(x + 85, y + 45 + crown * 25); g.closePath(); g.fill(); }
        } else if (theme === 'desert' || theme === 'volcano') {
          g.beginPath(); g.moveTo(x - 30, 230); g.lineTo(x + 40, y + 10); g.lineTo(x + 145, 230); g.closePath(); g.fill();
          if (theme === 'volcano') { g.fillStyle = '#f07836'; g.fillRect(x + 37, y + 18, 6, 52); g.fillRect(x + 43, y + 60, 8, 65); }
          else if (layer) { g.fillStyle = '#405a38'; g.fillRect(x + 40, 168, 6, 62); g.fillRect(x + 25, 184, 21, 6); g.fillRect(x + 25, 176, 5, 14); }
        } else {
          if (!layer) { g.fillRect(x + 20, 52, 5, 178); g.fillRect(x + 10, 52, 105, 5); g.fillRect(x + 95, 57, 2, 60); }
          g.fillStyle = layer ? '#406779' : '#304959'; g.fillRect(x, 180 + layer * 12, 120, 50);
          g.fillStyle = '#628696'; for (let rib = 8; rib < 115; rib += 12) g.fillRect(x + rib, 184 + layer * 12, 2, 42);
          if (layer && hasBrandSign(Math.round((x + cameraX * factor) / spacing))) drawBrandSign(g, this.logo, Math.round(x + 43), 195, 30);
        }
      }
    }
    if (theme === 'docks') { g.fillStyle = '#244b69'; g.fillRect(0, 224, VIEW.width, 6); }
    if (theme === 'volcano') { g.fillStyle = '#ffac3f'; for (let x = 0; x < VIEW.width; x += 38) g.fillRect(x, 226, 23, 4); }
  }
}
