import { InputManager, KEY_MAP, type Button } from './inputManager';

/** Registrado uma única vez na inicialização: reiniciar a fase não duplica listeners. */
export function bindInput(input: InputManager, touchRoot: HTMLElement, isPlaying: () => boolean): void {
  window.addEventListener('keydown', (e) => {
    const button = KEY_MAP[e.code];
    if (!button || !isPlaying()) return;
    e.preventDefault();
    if (!e.repeat) input.press(button, e.code);
  });
  window.addEventListener('keyup', (e) => { const button = KEY_MAP[e.code]; if (button) input.release(button, e.code); });
  window.addEventListener('blur', () => input.clear());

  for (const element of touchRoot.querySelectorAll<HTMLElement>('[data-btn]')) {
    const button = element.dataset.btn as Button;
    element.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      // Libera a captura implícita para o dedo poder deslizar entre esquerda e direita.
      if (element.hasPointerCapture(e.pointerId)) element.releasePointerCapture(e.pointerId);
      element.classList.add('down');
      input.touchPress(button, `touch${e.pointerId}`, e.timeStamp);
    });
    element.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' || e.buttons === 0 || (button !== 'left' && button !== 'right')) return;
      element.classList.add('down'); input.press(button, `touch${e.pointerId}`);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
      element.addEventListener(type, (e) => { element.classList.remove('down'); input.release(button, `touch${e.pointerId}`); });
    }
    element.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
