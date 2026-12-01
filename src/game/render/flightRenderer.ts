import { AIR_PRODUCTS, AIR_WEAPONS, FLIGHT, type AirPickupKind, type AirBoss, type FlightSimulation } from '../systems/flight';
import { t } from '../utils/i18n';
import { drawBrandSign, hasBrandSign } from './branding';

/** Sprites desenhados em pixels inteiros, vistos de cima, como os shooters de fliperama. */
export function drawFlight(canvas: HTMLCanvasElement, flight: FlightSimulation, pilot: string, logo?: CanvasImageSource): void {
  const g = canvas.getContext('2d')!, s = flight.state;
  g.save(); g.setTransform(canvas.width / FLIGHT.width, 0, 0, canvas.height / FLIGHT.height, 0, 0); g.imageSmoothingEnabled = false;
  const palettes = [['#142c25', '#234a31', '#346441'], ['#0e2c46', '#18445b', '#247189'], ['#3d291e', '#645031', '#82663e'], ['#252136', '#3b3555', '#62546b'], ['#301b29', '#4d2535', '#71343c']];
  const theme = (flight.route - 1) % palettes.length, colors = palettes[theme]!;
  g.fillStyle = colors[0]!; g.fillRect(0, 0, 480, 270);
  const offset = s.time * 42;
  for (let i = 0; i < 38; i++) {
    const x = (i * 137) % 480, y = ((i * 71 + offset) % 330) - 30;
    g.fillStyle = '#0b1d2380'; g.fillRect(x + 6, Math.floor(y) + 9, 42, 22);
    g.fillStyle = colors[1]!; g.fillRect(x + 4, Math.floor(y), 34, 25); g.fillRect(x, Math.floor(y) + 7, 42, 12);
    g.fillStyle = colors[2]!; g.fillRect(x + 8, Math.floor(y) - 3, 23, 20);
    g.fillStyle = '#b5bf7950'; for (let j = 0; j < 4; j++) g.fillRect(x + 8 + j * 7, Math.floor(y) + j % 2 * 5, 3, 2);
  }
  // Rio sinuoso ao fundo; os marcadores nas margens reforçam o movimento vertical.
  for (let y = -12; y < 282; y += 6) {
    const x = 232 + Math.sin((y - offset) / 95) * 65;
    g.fillStyle = '#79784b'; g.fillRect(Math.floor(x) - 5, y, 76, 6);
    g.fillStyle = '#337e8b'; g.fillRect(Math.floor(x), y, 66, 6);
    g.fillStyle = '#24566f'; g.fillRect(Math.floor(x) + 8, y, 49, 6);
    g.fillStyle = '#77c5c0'; if ((Math.floor(y + offset) % 24) < 8) g.fillRect(Math.floor(x + 2), y, 8, 2);
    g.fillStyle = '#5296ad'; g.fillRect(Math.floor(x + 22), y, 12, 1);
  }
  // Instalações industriais vistas de cima, com a mesma marca das fachadas terrestres.
  if (theme === 0 || theme === 3) for (let i = 0; i < 3; i++) {
    const x = i % 2 ? 365 : 30, y = Math.floor(((i * 150 + offset * 0.8) % 440) - 100);
    g.fillStyle = '#0a1426'; g.fillRect(x + 7, y + 9, 70, 66);
    g.fillStyle = '#999080'; g.fillRect(x - 5, y - 5, 80, 76);
    g.fillStyle = '#393b49'; g.fillRect(x, y, 70, 66);
    g.fillStyle = '#7b7780'; for (let rib = 4; rib < 66; rib += 8) g.fillRect(x + rib, y + 3, 2, 60);
    if (hasBrandSign(i + 3 * Math.floor((i * 150 + offset * 0.8) / 440))) {
      g.fillStyle = '#272735'; g.fillRect(x + 9, y + 10, 30, 30); drawBrandSign(g, logo, x + 11, y + 12, 26);
    }
    g.fillStyle = '#bfbcaa'; g.fillRect(x + 51, y + 9, 10, 16); g.fillStyle = '#454758'; g.fillRect(x + 53, y + 11, 6, 12);
  }
  // Nuvens em parallax acima do terreno, deixando o corredor de combate legível.
  g.fillStyle = '#dce6d213';
  for (let i = 0; i < 5; i++) {
    const x = (i * 127) % 480, y = Math.floor(((i * 89 + s.time * 22) % 380) - 60);
    g.fillRect(x, y, 66, 10); g.fillRect(x + 10, y - 6, 40, 23); g.fillRect(x + 24, y - 10, 16, 30);
  }
  for (const b of s.bullets) {
    const color = b.hostile ? '#ff5c57' : ['#ff932e', '#53e5b2', '#68b8ff', '#d580ff'][b.power ?? 0]!;
    g.fillStyle = color + '38'; g.fillRect(Math.round(b.x) - 5, Math.round(b.y) - 6, 10, b.hostile ? 12 : 22);
    g.fillStyle = color; g.fillRect(Math.round(b.x) - 2, Math.round(b.y) - 5, 4, b.hostile ? 9 : 17);
    g.fillStyle = '#fff5ce'; g.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 3, 2, b.hostile ? 5 : 12);
  }
  for (const target of s.targets) {
    if (target.kind === 'plane') plane(g, target.x, target.y, false, s.time);
    else {
      g.save(); g.translate(Math.round(target.x), Math.round(target.y));
      g.fillStyle = '#160e26'; g.fillRect(-9, -12, 18, 28); g.fillStyle = '#7435a0'; g.fillRect(-7, -11, 14, 24); g.fillStyle = '#bd7cd2'; g.fillRect(-5, -6, 3, 14);
      g.fillStyle = '#65a94b'; g.fillRect(-9, -14, 18, 5); g.fillRect(-2, -19, 4, 7); g.restore();
    }
  }
  for (const pickup of s.pickups) product(g, pickup.x, pickup.y + Math.sin(s.time * 4 + pickup.phase) * 2, s.time, pickup.kind ?? 'balm');
  if (s.boss && s.boss.mode !== 'defeated') drawBoss(g, s.boss, s.time);
  if (s.invulnerable <= 0 || Math.floor(s.time * 12) % 2 === 0) plane(g, s.x, s.y, true, s.time, s.weaponLevel);
  if (s.invulnerable > 0) { g.strokeStyle = '#6adcff80'; g.strokeRect(Math.round(s.x) - 29, Math.round(s.y) - 26, 58, 51); }
  if (s.shield > 0) {
    g.strokeStyle = '#bc98f3'; g.lineWidth = 2; g.beginPath();
    g.moveTo(s.x - 21, s.y - 29); g.lineTo(s.x + 21, s.y - 29); g.lineTo(s.x + 32, s.y - 18); g.lineTo(s.x + 32, s.y + 17); g.lineTo(s.x + 21, s.y + 28); g.lineTo(s.x - 21, s.y + 28); g.lineTo(s.x - 32, s.y + 17); g.lineTo(s.x - 32, s.y - 18); g.closePath(); g.stroke(); g.lineWidth = 1;
  }
  if (s.cleanseFlash > 0) { g.strokeStyle = '#d0c080'; g.lineWidth = 3; const size = (0.6 - s.cleanseFlash) * 900; g.strokeRect(s.x - size, s.y - size, size * 2, size * 2); g.lineWidth = 1; }
  for (const burst of s.bursts) {
    const size = Math.max(6, Math.ceil((0.65 - burst.life) * 42)), x = Math.round(burst.x), y = Math.round(burst.y);
    g.fillStyle = '#b82846'; g.fillRect(x - size, y - size / 2, size * 2, size); g.fillRect(x - size / 2, y - size, size, size * 2);
    g.fillStyle = '#ff852e'; g.fillRect(x - size + 3, y - 4, size * 2 - 6, 8); g.fillRect(x - 4, y - size + 3, 8, size * 2 - 6);
    g.fillStyle = '#fff2bc'; g.fillRect(x - 4, y - 4, 8, 8);
    g.fillStyle = '#ffb547'; for (let i = 0; i < 6; i++) g.fillRect(Math.floor(x + Math.sin(i * 2) * size * 1.4), Math.floor(y + Math.cos(i * 2) * size * 1.4), 2, 3);
  }
  g.fillStyle = '#100e22'; g.fillRect(0, 0, 480, 35); g.fillRect(0, 258, 480, 12);
  g.textAlign = 'left'; g.textBaseline = 'top'; g.font = 'bold 10px monospace'; g.fillStyle = '#ffb02e'; g.fillText(t('MISSÃO AÉREA'), 9, 5);
  g.fillStyle = '#fff4d6'; g.font = '9px monospace'; g.fillText(pilot, 9, 19);
  g.fillText(`${t('Vida')} ${'♥'.repeat(s.health)}${'·'.repeat(3 - s.health)}`, 145, 6);
  g.fillText(`${t('Pontos')} ${s.score}`, 145, 20);
  g.fillStyle = '#eeacd4'; g.fillText(`${t('Tiro')} ${s.weaponLevel}/3`, 330, 5);
  g.fillStyle = '#fff4d6'; g.fillText(s.boss ? t('CHEFÃO!') : `${Math.ceil(Math.max(0, FLIGHT.duration - s.time))}s`, s.boss ? 422 : 450, 5);
  for (let i = 0; i < 3; i++) { g.fillStyle = i < s.weaponLevel ? ['#53e5b2', '#68b8ff', '#d580ff'][i]! : '#42334b'; g.fillRect(330 + i * 25, 22, 20, 5); }
  if (s.boss && s.boss.mode !== 'defeated') {
    g.fillStyle = '#160f20e8'; g.fillRect(65, 38, 350, 18); g.fillStyle = '#edbebb'; g.font = '7px monospace'; g.fillText(t('FORTALEZA AÉREA'), 74, 40);
    g.fillStyle = '#4b2939'; g.fillRect(186, 42, 220, 6); g.fillStyle = s.boss.hp <= s.boss.maxHp / 2 ? '#ff5c57' : '#f9a548'; g.fillRect(186, 42, 220 * s.boss.hp / s.boss.maxHp, 6);
  }
  g.fillStyle = '#fff4d6'; g.font = '8px monospace'; g.fillText(t(s.boss ? 'Derrote o chefe para pousar' : 'Colete produtos: tiro, escudo, vida e limpeza'), 9, 260);
  if (s.shield > 0) { g.fillStyle = '#bc98f3'; g.textAlign = 'right'; g.fillText(`${t('Escudo')} ${Math.ceil(s.shieldTimer)}s`, 470, 260); g.textAlign = 'left'; }
  if (s.upgradeFlash > 0) {
    const label = s.pickupNotice === 'TIRO MELHORADO!' ? `${t(s.pickupNotice)} ${s.weaponLevel}/3 · ${t(AIR_WEAPONS[s.weaponLevel]!.name)}` : t(s.pickupNotice);
    g.font = 'bold 9px monospace'; const width = g.measureText(label).width + 20;
    g.fillStyle = '#1c132eee'; g.fillRect(240 - width / 2, 238, width, 17); g.fillStyle = '#eeacd4'; g.textAlign = 'center'; g.fillText(label, 240, 242);
  }
  g.restore();
}

function plane(g: CanvasRenderingContext2D, x: number, y: number, player: boolean, time: number, power = 0): void {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (!player) g.rotate(Math.PI);
  const rect = (color: string, a: number, b: number, w: number, h: number) => { g.fillStyle = color; g.fillRect(a, b, w, h); };
  rect('#090d1c', -5, -22, 10, 45); rect('#090d1c', -26, -3, 52, 17); rect('#090d1c', -19, 16, 38, 7);
  rect('#09111d55', -22, 12, 55, 7);
  rect('#090d1c', -15, -7, 30, 6); rect('#090d1c', -21, -2, 42, 5);
  rect(player ? '#296bc4' : '#a2b1aa', -4, -20, 8, 40); rect(player ? '#438bdb' : '#d7ddd0', -24, -1, 48, 12);
  rect('#d5e7e8', -21, 1, 42, 3); rect(player ? '#cf224c' : '#9e303a', -18, 4, 5, 8); rect(player ? '#cf224c' : '#9e303a', 13, 4, 5, 8);
  rect('#93d6e6', -2, -17, 4, 3); rect('#14223d', -3, -11, 6, 12); rect('#5bd5f4', -2, -10, 4, 9);
  rect('#dde1cf', -10, -7, 4, 25); rect('#dde1cf', 6, -7, 4, 25); rect('#38485a', -9, -5, 2, 19); rect('#38485a', 7, -5, 2, 19);
  rect(player ? '#3774c4' : '#b6bdb2', -17, 17, 34, 4); rect('#e3444b', -3, 12, 6, 9);
  rect('#111e30', -24, 9, 5, 4); rect('#111e30', 19, 9, 5, 4);
  rect('#a3b6c6', -23, 2, 2, 9); rect('#a3b6c6', 21, 2, 2, 9);
  rect('#f4eacb', -15, 0, 3, 3); rect('#f4eacb', 12, 0, 3, 3);
  rect('#08162c', -2, 1, 4, 11); rect('#73a8dd', -1, 2, 2, 8);
  if (player && power > 0) {
    const color = ['#53e5b2', '#68b8ff', '#d580ff'][power - 1]!;
    rect('#101327', -21, -6, 5, 13); rect('#101327', 16, -6, 5, 13);
    rect(color, -20, -6, 3, 9); rect(color, 17, -6, 3, 9);
    if (power >= 2) { rect(color, -28, 3, 4, 7); rect(color, 24, 3, 4, 7); }
  }
  rect('#ff6426', -9, 19, 3, 5 + Math.floor(time * 15) % 5); rect('#fff5ad', -8, 19, 1, 4);
  rect('#ff6426', 6, 19, 3, 5 + Math.floor(time * 15) % 5); rect('#fff5ad', 7, 19, 1, 4);
  g.restore();
}

function product(g: CanvasRenderingContext2D, x: number, y: number, time: number, kind: AirPickupKind): void {
  g.save(); g.translate(Math.round(x), Math.round(y));
  const color = AIR_PRODUCTS[kind].color;
  g.fillStyle = color + '21'; g.fillRect(-17, -23, 34, 45); g.strokeStyle = color; g.setLineDash([3, 3]); g.strokeRect(-16, -22, 32, 43); g.setLineDash([]);
  if (kind !== 'balm') {
    g.fillStyle = '#382a26'; g.fillRect(-8, -7, 16, 26); g.fillStyle = kind === 'oil' ? '#8f78a1' : '#6a4939'; g.fillRect(-7, -6, 14, 24);
    g.fillStyle = '#171724'; g.fillRect(-7, -18, 14, 11); g.fillStyle = '#6b6b7b'; g.fillRect(-6, -17, 2, 8);
    if (kind === 'aftershave') { g.fillStyle = '#171724'; g.fillRect(-2, -24, 4, 7); g.fillRect(-4, -25, 17, 3); }
    g.fillStyle = kind === 'oil' ? '#6a3c83' : kind === 'aftershave' ? '#20618c' : '#262a29'; g.fillRect(-7, 0, 14, 15);
    if (kind === 'oil') { g.fillStyle = '#a73c65'; g.fillRect(-7, 6, 14, 6); }
    g.fillStyle = color; g.fillRect(-7, 0, 14, 1); g.fillRect(-7, 14, 14, 1);
    g.fillStyle = '#faf0d7'; g.textAlign = 'center'; g.textBaseline = 'top'; g.font = 'bold 5px monospace';
    g.fillText(kind === 'oil' ? 'OIL' : kind === 'aftershave' ? '+1' : 'WASH', 0, 5);
    g.font = 'bold 5px monospace'; g.fillStyle = color; g.fillText(kind === 'oil' ? t('ESCUDO') : kind === 'aftershave' ? t('VIDA') : t('LIMPEZA'), 0, 23);
    g.restore(); return;
  }
  g.fillStyle = '#432820'; g.fillRect(-9, -9, 18, 28); g.fillStyle = '#754729'; g.fillRect(-7, -10, 14, 30);
  g.fillStyle = '#19181c'; g.fillRect(-8, -5, 16, 22); g.fillStyle = '#e66ba8'; g.fillRect(-8, -6, 16, 3); g.fillRect(-8, 15, 16, 2);
  g.fillStyle = '#14141b'; g.fillRect(-5, -17, 10, 8); g.fillRect(-2, -22, 4, 7); g.fillRect(-4, -23, 17, 3);
  g.fillStyle = '#9a9ba2'; g.fillRect(-4, -16, 2, 6); g.fillRect(-3, -23, 8, 1);
  g.fillStyle = '#f7efd8'; g.textAlign = 'center'; g.font = 'bold 5px monospace'; g.textBaseline = 'top'; g.fillText('BALM', 0, 4); g.font = '3px monospace'; g.fillText('LEAVE-IN', 0, 10);
  g.fillStyle = '#f597c3'; g.fillRect(-2, -31 + Math.floor(Math.sin(time * 5) * 2), 4, 3); g.fillRect(-1, -28 + Math.floor(Math.sin(time * 5) * 2), 2, 2);
  g.restore();
}

function drawBoss(g: CanvasRenderingContext2D, boss: AirBoss, time: number): void {
  g.save(); g.translate(Math.round(boss.x), Math.round(boss.y));
  const r = (color: string, x: number, y: number, w: number, h: number) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const metal = boss.hitFlash > 0 ? '#a3b7cb' : '#718098';
  r('#03091870', -51, -16, 113, 53); r('#080f21', -54, -17, 108, 38); r('#080f21', -18, -33, 36, 67);
  r(metal, -50, -14, 100, 31); r('#bac6cd', -48, -13, 96, 4);
  r('#3a455e', -38, -20, 76, 25); r(metal, -14, -29, 28, 58); r('#abb7c5', -10, -27, 5, 49);
  r('#252c42', -6, -10, 14, 31); r('#dc3d63', -3, -7, 8, 25); r('#f28397', -2, -7, 2, 20);
  r('#121a2c', -8, 18, 16, 11); r('#5ed2ef', -5, 20, 10, 6); r('#d8eff3', -4, 20, 3, 4);
  for (const side of [-1, 1]) {
    r('#12192a', side * 28 - 6, -30, 12, 48); r('#a3b1b7', side * 28 - 4, -27, 8, 41);
    r('#304158', side * 28 - 2, -24, 4, 32); r('#e46037', side * 28 - 4, -34 - Math.floor(time * 13) % 6, 8, 8); r('#ffdd86', side * 28 - 2, -33, 4, 5);
    r('#151b2b', side * 44 - 5, 8, 10, 17); r('#a1acbe', side * 44 - 3, 9, 6, 12);
    r(boss.mode === 'fighting' && boss.timer < 0.65 ? '#ff755c' : '#eb3d60', side * 44 - 2, 15, 4, 8);
  }
  if (boss.mode === 'fighting' && boss.timer < 0.65) {
    g.strokeStyle = '#ff796a75'; g.lineWidth = 1; g.setLineDash([3, 5]); g.beginPath(); g.moveTo(0, 25);
    if (boss.attack % 2 === 0) g.lineTo(boss.aimX - boss.x, boss.aimY - boss.y); else g.lineTo(0, 175);
    g.stroke();
  }
  g.restore();
}
