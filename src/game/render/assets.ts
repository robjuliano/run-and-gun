/** Acesso a arquivos personalizados. Só carrega o que o manifesto lista; o resto usa o provisório. */
declare global { interface Window { __INLINE_ASSETS__?: Record<string, string> } }

export class AssetStore {
  private available = new Map<string, string>();
  private images = new Map<string, HTMLImageElement>();

  async init(): Promise<void> {
    const inline = window.__INLINE_ASSETS__;
    if (inline) { for (const [path, url] of Object.entries(inline)) this.available.set(path, url); }
    else {
      try {
        const response = await fetch('assets/manifest.json');
        if (response.ok) for (const path of ((await response.json()) as { files: string[] }).files) this.available.set(path, path);
      } catch { /* sem manifesto: segue com recursos provisórios */ }
    }
    await Promise.all([...this.available.entries()].filter(([path]) => /\.(png|webp|jpe?g)$/i.test(path)).map(([path, url]) => this.loadImage(path, url)));
  }

  url(path: string): string | undefined { return this.available.get(path); }
  image(path: string): HTMLImageElement | undefined { return this.images.get(path); }

  private loadImage(path: string, url: string): Promise<void> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { this.images.set(path, img); resolve(); };
      img.onerror = () => { console.warn(`Imagem inválida, usando provisória: ${path}`); resolve(); };
      img.src = url;
    });
  }
}
