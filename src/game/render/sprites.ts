/** Pixel art original gerada por código (provisória). Todos os sprites olham para a direita. */
import type { CharacterConfig } from '../config/characters';
import type { CharacterLook } from '../config/characters/types';

export interface Sheet { image: CanvasImageSource; frameWidth: number; frameHeight: number }
type Px = (x: number, y: number, w: number, h: number, color: string) => void;

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [canvas, g];
}

function strip(frames: number, w: number, h: number, draw: (px: Px, frame: number, g: CanvasRenderingContext2D) => void): Sheet {
  const [canvas, g] = makeCanvas(frames * w, h);
  for (let i = 0; i < frames; i++) {
    g.save(); g.translate(i * w, 0);
    draw((x, y, bw, bh, color) => { g.fillStyle = color; g.fillRect(x, y, bw, bh); }, i, g);
    g.restore();
  }
  return { image: canvas, frameWidth: w, frameHeight: h };
}

const OUT = '#120c18';
type Look = Omit<CharacterLook, 'hairStyle'> & { hairStyle?: CharacterLook['hairStyle'] };
interface Pose { bob?: number; legs?: [number, number]; lift?: [number, number]; crouch?: boolean; recoil?: number; flash?: boolean; weapon?: 'gun' | 'bat' | 'raised' | 'none' }

/** Boneco 32x40 com os pés na base do quadro. */
function humanoid(px: Px, look: Look, pose: Pose): void {
  const block = (x: number, y: number, w: number, h: number, c: string) => { px(x - 1, y - 1, w + 2, h + 2, OUT); px(x, y, w, h, c); };
  const drop = pose.crouch ? 11 : 0;
  const bob = (pose.bob ?? 0) + drop;
  const [a, b] = pose.legs ?? [0, 0];
  const [la, lb] = pose.lift ?? [0, 0];
  const legTop = pose.crouch ? 33 : 29;
  const sleeve = look.sleeves ?? look.skin;
  const leg = (x: number, lift: number) => {
    block(x, legTop + Math.min(bob, 1) * (pose.crouch ? 0 : 1), 4, 38 - legTop - lift - 1, look.pants);
    block(x, 37 - lift, 6, 2, look.shoes);
  };
  leg(11 + b, lb);
  leg(16 + a, la);
  // tronco
  const tx = look.wide ? 9 : 10, tw = look.wide ? 13 : 11, th = pose.crouch ? 5 : 10;
  block(tx, 19 + bob, tw, th, look.shirt);
  if (look.vest) { px(tx, 19 + bob, 4, th, look.vest); px(tx + tw - 3, 19 + bob, 3, th, look.vest); px(tx + 1, 22 + bob, 2, 2, look.accent); }
  else if (!look.emblem) px(tx, 22 + bob, tw, 1, look.accent);
  if (look.emblem) px(tx + 5, 22 + bob, 4, 3, look.emblem);
  // cabeça (olhando para a direita)
  block(11, 9 + bob, 10, 9, look.skin);
  const style = look.hairStyle ?? 'short';
  if (style === 'bald') px(13, 10 + bob, 3, 1, '#f6cdb0');
  else { px(11, 9 + bob, 10, 2, look.hair); px(11, 11 + bob, 2, 4, look.hair); }
  if (style === 'curly') { block(10, 6 + bob, 11, 4, look.hair); for (const [cx, cy] of [[11, 5], [15, 4], [19, 5], [9, 8], [10, 12]] as const) px(cx, cy + bob, 2, 2, look.hair); }
  if (look.cap) {
    block(11, 6 + bob, 10, 5, look.cap.color); px(look.cap.backward ? 6 : 18, 10 + bob, 7, 2, look.cap.brim);
    if (look.cap.backward) px(17, 8 + bob, 4, 1, look.accent);
    if (look.cap.patch) px(17, 7 + bob, 3, 2, look.cap.patch);
  }
  px(14, 13 + bob, 2, 2, '#b9755a');
  if (look.glasses) {
    const lens = look.glasses === 'dark' ? OUT : '#bfe6f2';
    px(14, 12 + bob, 8, 1, look.glassesFrame ?? '#d9c27a'); px(17, 12 + bob, 4, 3, lens); px(18, 12 + bob, 1, 1, '#ffffff');
  } else px(18, 12 + bob, 2, 2, OUT);
  if (look.headband) px(11, 18 + bob, 9, 2, look.headband);
  if (look.beard) {
    const { color, tip, length } = look.beard;
    px(13, 14 + bob, 2, 3, color);
    block(15, 16 + bob, 7, 2, color);
    for (let i = 0; i < length; i++) {
      const inset = Math.max(0, i - length + 4);
      const x = 14 + Math.floor(inset / 2), w = 9 - inset;
      px(x - 1, 18 + bob + i, w + 2, 1, OUT);
      px(x, 18 + bob + i, w, 1, tip && i >= length / 2 ? tip : color);
    }
    px(18, 16 + bob, 4, 1, OUT);
  } else px(17, 16 + bob, 3, 1, '#8a4a3a');
  const r = pose.recoil ?? 0;
  const weapon = pose.weapon ?? 'gun';
  // a arma passa à frente da barba
  const gy = look.beard && look.beard.length > 3 ? 22 : 20;
  if (weapon === 'gun') {
    block(18 - r, gy + bob, 11, 3, '#6d7286'); px(28 - r, gy + bob, 2, 2, '#c9cede'); block(19 - r, gy + 3 + bob, 3, 2, '#4a4d5c');
    block(12 - r, gy + bob, 4, 3, sleeve); block(16 - r, gy + 1 + bob, 4, 3, look.skin);
    if (pose.flash) { px(30, gy - 1 + bob, 2, 5, '#fff3a0'); px(29, gy + 1 + bob, 3, 1, '#ffffff'); }
  } else if (weapon === 'bat') {
    block(18, 18 + bob, 3, 7, look.skin); block(21, 8 + bob, 4, 13, '#b98a52'); px(21, 8 + bob, 4, 3, '#8d6438');
  } else if (weapon === 'raised') {
    block(18, 21 + bob, 5, 3, look.skin); block(22, 21 + bob, 9, 4, '#b98a52');
  } else block(14, 21 + bob, 3, 7, sleeve);
}

/** Layout padrão da sprite sheet do jogador: 19 quadros (ver docs/ASSETS.md). */
export function playerSheet(character: CharacterConfig): Sheet {
  const look = character.look;
  const walk: Pose[] = [{ legs: [3, -3] }, { legs: [1, -1], lift: [0, 2], bob: 1 }, { legs: [-3, 3] }, { legs: [-1, 1], lift: [2, 0], bob: 1 }];
  const run: Pose[] = [{ legs: [5, -5], bob: 1 }, { legs: [1, -2], lift: [0, 4] }, { legs: [-5, 5], bob: 1 }, { legs: [-2, 1], lift: [4, 0] }];
  const poses: Pose[] = [{}, { bob: 1 }, ...walk, ...run, { legs: [3, -3], lift: [4, 2] }, { crouch: true, legs: [4, -3] },
    { recoil: 0, flash: true }, { recoil: 2 }, { crouch: true, legs: [4, -3], flash: true, recoil: 1 }, { legs: [-2, 2], recoil: 4, bob: 1 }];
  return rim(strip(19, 32, 40, (px, i, g) => {
    if (i < 16) { humanoid(px, look, poses[i]!); return; }
    // morte: cambaleia, tomba e fica no chão
    const angle = [-0.35, -1.0, -Math.PI / 2][i - 16]!;
    g.translate(16, 39 - (i - 16) * 3); g.rotate(angle); g.translate(-16, -39);
    humanoid(px, look, { weapon: i === 16 ? 'gun' : 'none', legs: [2, -2] });
  }));
}

/** Contorno claro: destaca o jogador (roupas escuras) contra o cenário noturno. */
function rim(sheet: Sheet): Sheet {
  const source = sheet.image as HTMLCanvasElement;
  const [silhouette, s] = makeCanvas(source.width, source.height);
  s.drawImage(source, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#ffe9b0'; s.fillRect(0, 0, source.width, source.height);
  const [canvas, g] = makeCanvas(source.width, source.height);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) g.drawImage(silhouette, dx, dy);
  g.drawImage(source, 0, 0);
  return { ...sheet, image: canvas };
}

/** 0-3 andando, 4 preparando ataque, 5 golpe. */
export function meleeSheet(): Sheet {
  const look: Look = { skin: '#c98d68', hair: '#161018', shirt: '#b4382f', pants: '#4b3a2f', shoes: '#221a14', accent: '#2b2b33', headband: '#2b2b33' };
  const poses: Pose[] = [{ legs: [3, -3] }, { bob: 1 }, { legs: [-3, 3] }, { bob: 1 }, { legs: [-2, 2], bob: 1 }, { legs: [4, -3] }];
  return strip(6, 32, 40, (px, i) => humanoid(px, look, { ...poses[i]!, weapon: i === 5 ? 'raised' : 'bat' }));
}

/** 0 parado, 1 mirando, 2 disparo. */
export function rangedSheet(): Sheet {
  const look: Look = { skin: '#d8a37c', hair: '#6a3d1a', shirt: '#7b4fb5', pants: '#2d3a2f', shoes: '#18141c', accent: '#e8d34a', cap: { color: '#e8d34a', brim: '#8d7a1e' } };
  return strip(3, 32, 40, (px, i) => humanoid(px, look, i === 0 ? { bob: 1 } : { legs: [2, -2], flash: i === 2 }));
}

/** Trator blindado (olha para a esquerda). 0 normal, 1 carregando, 2 danificado. */
export function bossSheet(): Sheet {
  return strip(3, 88, 72, (px, i) => {
    const body = i === 2 ? '#a8472c' : '#d99a1e';
    px(8, 46, 76, 26, OUT);
    px(10, 48, 72, 22, '#3a3844');
    for (let x = 14; x < 78; x += 13) { px(x, 55, 9, 9, OUT); px(x + 2, 57, 5, 5, '#77738a'); }
    px(14, 22, 66, 28, OUT); px(16, 24, 62, 24, body);
    for (let x = 20; x < 76; x += 10) px(x, 42, 5, 6, '#2a2430');
    px(40, 2, 34, 24, OUT); px(42, 4, 30, 20, '#7fd0e0'); px(44, 5, 5, 18, '#bdeef5');
    px(52, 9, 12, 15, '#c98d68'); px(52, 7, 12, 4, '#8f8f9a'); px(53, 14, 3, 2, OUT); px(60, 14, 3, 2, OUT); px(53, 19, 10, 2, '#e9e4dc');
    px(0, 28, 20, 14, OUT); px(2, 30, 18, 10, '#6d7286'); px(0, 30, 4, 10, i === 1 ? '#ff4d3d' : '#2a2430');
    px(68, 10, 8, 14, OUT); px(70, 12, 4, 12, '#6d7286');
    px(26, 30, 22, 8, OUT); px(28, 32, 18, 4, i === 1 ? '#fff3a0' : '#e8e0c8');
  });
}

export function crateSheet(): Sheet {
  return strip(1, 22, 22, (px) => {
    px(0, 0, 22, 22, OUT); px(1, 1, 20, 20, '#a56d35'); px(3, 3, 16, 16, '#c98d4a');
    for (let i = 3; i < 19; i++) px(i, i, 2, 2, '#7a4c22');
  });
}

export function medkitSheet(): Sheet {
  return strip(1, 14, 14, (px) => { px(0, 2, 14, 12, OUT); px(1, 3, 12, 10, '#f4efe2'); px(5, 4, 4, 8, '#e0332b'); px(3, 6, 8, 4, '#e0332b'); });
}

/** Barraca azul com teto e varetas amarelas, inspirada na referência enviada. */
export function tentSheet(): Sheet {
  return strip(1, 76, 50, (px, _frame, g) => {
    const panel = (points: [number, number][], fill: string) => {
      g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke();
    };
    panel([[2, 43], [12, 18], [24, 6], [39, 1], [53, 5], [62, 15], [74, 43], [54, 49]], '#284f80');
    panel([[3, 43], [13, 19], [34, 8], [54, 45]], '#316493');
    panel([[34, 8], [53, 6], [62, 16], [73, 43], [54, 46]], '#23476c');
    panel([[13, 18], [24, 6], [39, 1], [53, 5], [59, 12], [34, 8]], '#d4df29');
    panel([[9, 41], [22, 21], [33, 10], [46, 42]], '#a7bec7');
    g.strokeStyle = '#f0f2db'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(33, 11); g.lineTo(29, 41); g.moveTo(9, 41); g.lineTo(47, 43); g.stroke();
    g.strokeStyle = '#e2dc38'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(3, 43); g.lineTo(13, 18); g.lineTo(24, 6);
    g.moveTo(34, 8); g.lineTo(54, 46); g.moveTo(53, 6); g.lineTo(62, 16); g.lineTo(73, 43); g.stroke();
    panel([[2, 42], [54, 46], [74, 42], [74, 46], [54, 49], [2, 46]], '#171c22');
    px(0, 46, 4, 2, '#d7d9c9'); px(53, 48, 4, 2, '#d7d9c9'); px(72, 44, 4, 2, '#d7d9c9');
  });
}

/** Berinjela gigante, pixel art na mesma escala do cenário. */
export function eggplantSheet(): Sheet {
  return strip(1, 42, 68, (px) => {
    for (let y = 13; y < 65; y += 2) {
      const t = (y - 13) / 52, half = Math.round(6 + Math.sin(t * Math.PI) * 12);
      const center = Math.round(19 + t * 3);
      px(center - half - 2, y, half * 2 + 4, 2, OUT);
      px(center - half, y, half * 2, 2, '#652c91');
      px(center - half + 2, y, Math.max(2, half / 2), 2, '#a45cc8');
      px(center + half - 4, y, 4, 2, '#3e1b63');
    }
    px(15, 63, 13, 3, OUT); px(17, 62, 9, 2, '#652c91');
    px(16, 3, 7, 13, OUT); px(18, 4, 4, 10, '#557934');
    px(9, 12, 24, 5, OUT); px(11, 12, 20, 5, '#76a642');
    px(8, 17, 9, 6, '#557934'); px(25, 17, 9, 6, '#557934'); px(18, 16, 7, 9, '#8cb94b');
    px(11, 36, 3, 14, '#ce91e2');
  });
}
