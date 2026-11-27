import { App } from './game/scenes/app';
import { AssetStore } from './game/render/assets';
import { botCommand } from './game/utils/bot';

declare global { interface Window { __game?: App & { bot: typeof botCommand } } }

async function boot(): Promise<void> {
  const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const assets = new AssetStore();
  await assets.init();
  const app = new App(assets, { canvas: byId<HTMLCanvasElement>('game'), ui: byId('ui'), touch: byId('touch'), pause: byId('pause-btn'), rotate: byId('rotate') });
  // Gancho de depuração/testes, só com ?debug na URL.
  if (new URLSearchParams(location.search).has('debug')) window.__game = Object.assign(app, { bot: botCommand });
  document.body.dataset.ready = 'true';
}

void boot();
