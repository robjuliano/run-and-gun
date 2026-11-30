import type { CharacterLook } from '../config/characters/types';
import { makeCanvas } from './sprites';

const OUT = '#120c18';

/** Retrato 48x56 (busto de frente) para a tela de seleção, gerado a partir de `look`. */
export function portraitCanvas(look: CharacterLook): HTMLCanvasElement {
  const [canvas, g] = makeCanvas(48, 56);
  const px = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const block = (x: number, y: number, w: number, h: number, c: string) => { px(x - 1, y - 1, w + 2, h + 2, OUT); px(x, y, w, h, c); };
  const wide = look.wide ? 2 : 0;
  // ombros e tronco
  block(8 - wide, 37, 32 + wide * 2, 19, look.shirt);
  block(4 - wide, 40, 5, 16, look.sleeves ?? look.skin); block(39 + wide, 40, 5, 16, look.sleeves ?? look.skin);
  if (look.vest) { px(8 - wide, 37, 10, 19, look.vest); px(30 + wide, 37, 10, 19, look.vest); px(11, 46, 4, 4, look.accent); px(11, 51, 4, 3, look.emblem ?? look.accent); }
  if (look.emblem) px(20, 49, 8, 6, look.emblem);
  // orelhas e rosto
  block(12, 22, 2, 5, look.skin); block(34, 22, 2, 5, look.skin);
  block(14, 12, 20, 24, look.skin);
  if (look.hairStyle === 'bald') px(19, 14, 7, 2, '#f6cdb0');
  else { px(14, 12, 20, 5, look.hair); px(14, 17, 2, 7, look.hair); px(32, 17, 2, 7, look.hair); }
  if (look.hairStyle === 'curly') {
    block(13, 8, 22, 9, look.hair);
    for (const [x, y] of [[14, 5], [19, 4], [25, 5], [31, 7], [11, 11], [34, 12], [12, 17], [33, 18]] as const) block(x, y, 4, 4, look.hair);
  }
  if (look.cap) {
    block(13, 6, 22, 11, look.cap.color);
    if (look.cap.backward) { block(32, 17, 9, 5, look.cap.brim); block(16, 13, 16, 3, look.cap.brim); px(18, 14, 2, 1, look.accent); px(23, 14, 2, 1, look.accent); }
    else block(12, 17, 24, 3, look.cap.brim);
    if (look.cap.patch) block(20, 9, 8, 5, look.cap.patch);
  }
  // sobrancelhas, olhos, nariz
  px(17, 21, 5, 1, look.hair); px(26, 21, 5, 1, look.hair);
  px(18, 24, 3, 2, OUT); px(27, 24, 3, 2, OUT);
  if (look.glasses) {
    const frame = look.glassesFrame ?? (look.glasses === 'dark' ? '#d9c27a' : '#f2f2f2');
    for (const x of [16, 26]) { px(x, 22, 7, 6, frame); px(x + 1, 23, 5, 4, look.glasses === 'dark' ? '#241c30' : '#bfe6f2'); px(x + 1, 23, 2, 1, '#ffffff'); }
    if (look.glasses === 'clear') { px(18, 24, 2, 2, OUT); px(28, 24, 2, 2, OUT); }
    px(23, 23, 3, 1, frame);
  }
  px(23, 26, 3, 4, '#b9755a');
  if (look.headband) block(15, 37, 18, 4, look.headband);
  if (look.beard) {
    const { color, tip, length } = look.beard;
    px(14, 26, 3, 8, color); px(31, 26, 3, 8, color);
    const rows = 7 + length * 2;
    for (let i = 0; i < rows && 30 + i < 55; i++) {
      const inset = Math.max(0, Math.floor((i - rows + 9) * 0.9));
      const x = 14 + inset, w = 20 - inset * 2;
      px(x - 1, 30 + i, w + 2, 1, OUT);
      px(x, 30 + i, w, 1, tip && i > rows * 0.5 ? tip : color);
      if (i > 2 && i % 3 === 0) for (let k = x + 2 + (i % 2) * 2; k < x + w - 1; k += 5) px(k, 30 + i, 1, 2, 'rgba(255,255,255,.14)');
    }
    px(20, 30, 8, 2, color); px(21, 33, 6, 1, '#7a3f36');
  } else px(20, 31, 8, 1, '#8a4a3a');
  return canvas;
}
