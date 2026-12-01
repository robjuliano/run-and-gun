import { nextRandom } from '../utils/rng';

/** Uma placa por grupo de sete lotes, com posição sorteada e pelo menos cinco lotes entre placas. */
export function hasBrandSign(lot: number): boolean {
  const group = Math.floor(lot / 7), selected = 2 + Math.floor(nextRandom({ seed: Math.imul(group + 4096, 73) }) * 3);
  return ((lot % 7) + 7) % 7 === selected;
}

/** A arte original fica sobre uma placa escura, sem recorte nem alteração da logo. */
export function drawBrandSign(g: CanvasRenderingContext2D, logo: CanvasImageSource | undefined, x: number, y: number, size: number): void {
  if (!logo) return;
  g.save(); g.fillStyle = '#17141c'; g.fillRect(x - 2, y - 2, size + 4, size + 4);
  g.strokeStyle = '#96845a'; g.lineWidth = 1; g.strokeRect(x - 2.5, y - 2.5, size + 5, size + 5);
  g.drawImage(logo, Math.round(x), Math.round(y), size, size); g.restore();
}
