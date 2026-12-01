import { FLIGHT, type FlightSimulation } from '../systems/flight';
import { t } from '../utils/i18n';

/** Sprites desenhados em pixels inteiros, vistos de cima, como os shooters de fliperama. */
export function drawFlight(canvas: HTMLCanvasElement, flight: FlightSimulation, pilot: string): void {
  const g = canvas.getContext('2d')!, s = flight.state;
  g.save(); g.setTransform(canvas.width / FLIGHT.width, 0, 0, canvas.height / FLIGHT.height, 0, 0); g.imageSmoothingEnabled = false;
  const palettes = [['#142c25', '#234a31', '#346441'], ['#0e2c46', '#18445b', '#247189'], ['#3d291e', '#645031', '#82663e'], ['#252136', '#3b3555', '#62546b'], ['#301b29', '#4d2535', '#71343c']];
  const colors = palettes[(flight.route - 1) % palettes.length]!;
  g.fillStyle = colors[0]!; g.fillRect(0, 0, 480, 270);
  const offset = s.time * 42;
  for (let i = 0; i < 38; i++) {
    const x = (i * 137) % 480, y = ((i * 71 + offset) % 330) - 30;
    g.fillStyle = colors[1]!; g.fillRect(x, Math.floor(y), 42, 24); g.fillStyle = colors[2]!; g.fillRect(x + 8, Math.floor(y) - 5, 23, 20);
  }
  // Rio sinuoso ao fundo; os marcadores nas margens reforçam o movimento vertical.
  for (let y = -12; y < 282; y += 6) {
    const x = 232 + Math.sin((y - offset) / 95) * 65;
    g.fillStyle = '#25556c'; g.fillRect(Math.floor(x), y, 64, 6); g.fillStyle = '#368499'; g.fillRect(Math.floor(x + 10), y, 2, 3);
  }
  for (const b of s.bullets) {
    g.fillStyle = b.hostile ? '#ff662b' : '#ff8a24'; g.fillRect(Math.round(b.x) - 3, Math.round(b.y) - 5, 6, b.hostile ? 10 : 16);
    g.fillStyle = '#fff5ad'; g.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 4, 2, b.hostile ? 7 : 12);
  }
  for (const target of s.targets) {
    if (target.kind === 'plane') plane(g, target.x, target.y, false, s.time);
    else {
      g.save(); g.translate(Math.round(target.x), Math.round(target.y));
      g.fillStyle = '#160e26'; g.fillRect(-9, -12, 18, 28); g.fillStyle = '#7435a0'; g.fillRect(-7, -11, 14, 24); g.fillStyle = '#bd7cd2'; g.fillRect(-5, -6, 3, 14);
      g.fillStyle = '#65a94b'; g.fillRect(-9, -14, 18, 5); g.fillRect(-2, -19, 4, 7); g.restore();
    }
  }
  if (s.invulnerable <= 0 || Math.floor(s.time * 12) % 2 === 0) plane(g, s.x, s.y, true, s.time);
  for (const burst of s.bursts) {
    const size = Math.ceil((0.45 - burst.life) * 45) + 5;
    g.fillStyle = '#f34f32'; g.fillRect(Math.round(burst.x) - size, Math.round(burst.y) - 4, size * 2, 8);
    g.fillStyle = '#ffbf42'; g.fillRect(Math.round(burst.x) - 4, Math.round(burst.y) - size, 8, size * 2);
    g.fillStyle = '#fff2bc'; g.fillRect(Math.round(burst.x) - 4, Math.round(burst.y) - 4, 8, 8);
  }
  g.fillStyle = '#100e22'; g.fillRect(0, 0, 480, 35); g.fillRect(0, 258, 480, 12);
  g.textAlign = 'left'; g.textBaseline = 'top'; g.font = 'bold 10px monospace'; g.fillStyle = '#ffb02e'; g.fillText(t('MISSÃO AÉREA'), 9, 5);
  g.fillStyle = '#fff4d6'; g.font = '9px monospace'; g.fillText(pilot, 9, 19);
  g.fillText(`${t('Vida')} ${'♥'.repeat(s.health)}${'·'.repeat(3 - s.health)}`, 145, 6);
  g.fillText(`${t('Pontos')} ${s.score}`, 145, 20); g.fillText(`${Math.ceil(Math.max(0, FLIGHT.duration - s.time))}s`, 440, 6);
  g.fillStyle = '#3b314d'; g.fillRect(330, 22, 140, 4); g.fillStyle = '#ffb02e'; g.fillRect(330, 22, 140 * s.time / FLIGHT.duration, 4);
  g.fillStyle = '#fff4d6'; g.font = '8px monospace'; g.fillText(t('Sobreviva até chegar ao destino'), 9, 260);
  g.restore();
}

function plane(g: CanvasRenderingContext2D, x: number, y: number, player: boolean, time: number): void {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (!player) g.rotate(Math.PI);
  const rect = (color: string, a: number, b: number, w: number, h: number) => { g.fillStyle = color; g.fillRect(a, b, w, h); };
  rect('#090d1c', -5, -22, 10, 45); rect('#090d1c', -26, -3, 52, 17); rect('#090d1c', -19, 16, 38, 7);
  rect(player ? '#296bc4' : '#a2b1aa', -4, -20, 8, 40); rect(player ? '#438bdb' : '#d7ddd0', -24, -1, 48, 12);
  rect('#d5e7e8', -21, 1, 42, 3); rect(player ? '#cf224c' : '#9e303a', -18, 4, 5, 8); rect(player ? '#cf224c' : '#9e303a', 13, 4, 5, 8);
  rect('#93d6e6', -2, -17, 4, 3); rect('#14223d', -3, -11, 6, 12); rect('#5bd5f4', -2, -10, 4, 9);
  rect('#dde1cf', -10, -7, 4, 25); rect('#dde1cf', 6, -7, 4, 25); rect('#38485a', -9, -5, 2, 19); rect('#38485a', 7, -5, 2, 19);
  rect(player ? '#3774c4' : '#b6bdb2', -17, 17, 34, 4); rect('#e3444b', -3, 12, 6, 9);
  rect('#ff6426', -9, 19, 3, 5 + Math.floor(time * 15) % 5); rect('#fff5ad', -8, 19, 1, 4);
  rect('#ff6426', 6, 19, 3, 5 + Math.floor(time * 15) % 5); rect('#fff5ad', 7, 19, 1, 4);
  g.restore();
}
