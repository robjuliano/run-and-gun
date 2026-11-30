import type { PlayerCommand } from '../../types';

export type Button = keyof PlayerCommand;
export const KEY_MAP: Record<string, Button> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'jump', ArrowUp: 'jump',
  KeyS: 'crouch', ArrowDown: 'crouch', Space: 'fire', ShiftLeft: 'run', ShiftRight: 'run',
  KeyE: 'interact',
};
const DOUBLE_TAP_MS = 300;

/** Junta teclado e toque em um PlayerCommand. Toques muito curtos não se perdem entre quadros. */
export class InputManager {
  private held = new Map<Button, Set<string>>();
  private tapped = new Set<Button>();
  private lastTap = new Map<Button, number>();
  private dash: Button | null = null;

  press(button: Button, source: string): void {
    let sources = this.held.get(button);
    if (!sources) this.held.set(button, (sources = new Set()));
    sources.add(source);
    this.tapped.add(button);
  }

  release(button: Button, source: string): void {
    this.held.get(button)?.delete(source);
    if (this.dash === button && !this.isHeld(button)) this.dash = null;
  }

  /** Toque duplo no direcional = correr (celular não tem Shift). */
  touchPress(button: Button, source: string, now: number): void {
    if (button === 'left' || button === 'right') {
      if (now - (this.lastTap.get(button) ?? -Infinity) < DOUBLE_TAP_MS) this.dash = button;
      this.lastTap.set(button, now);
    }
    this.press(button, source);
  }

  clear(): void { this.held.clear(); this.tapped.clear(); this.dash = null; }
  private isHeld(button: Button): boolean { return (this.held.get(button)?.size ?? 0) > 0; }

  sample(): PlayerCommand {
    const on = (b: Button) => this.isHeld(b) || this.tapped.has(b);
    const command = { left: on('left'), right: on('right'), jump: on('jump'), crouch: on('crouch'), fire: on('fire'), run: on('run') || this.dash !== null, interact: on('interact') };
    this.tapped.clear();
    return command;
  }
}
