// Build estático com esbuild. Flags: --serve (modo dev) e --single (um único HTML).
import * as esbuild from 'esbuild';
import { cp, mkdir, rm, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, extname, sep } from 'node:path';
import { serve } from './serve.mjs';

const args = process.argv.slice(2);
const dev = args.includes('--serve');
const single = args.includes('--single');
const out = single ? 'dist-single' : 'dist';
const MIME = { '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4' };

async function listAssets(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) { if (!entry.name.startsWith('_')) found.push(...(await listAssets(path))); }
    else if (MIME[extname(entry.name).toLowerCase()]) found.push(path);
  }
  return found;
}

// O manifesto lista só o que existe: o jogo nunca pede um arquivo ausente (sem 404 no console).
async function writeManifest() {
  const files = (await listAssets('public/assets')).map((f) => relative('public', f).split(sep).join('/')).sort();
  await writeFile(join(out, 'assets', 'manifest.json'), JSON.stringify({ files }, null, 2));
  return files;
}

async function copyStatic() {
  await mkdir(join(out, 'assets'), { recursive: true });
  await cp('public', out, { recursive: true });
  await cp('index.html', join(out, 'index.html'));
  await cp('src/game/ui/styles.css', join(out, 'styles.css'));
  const catalog = await esbuild.build({ stdin: { contents: "import { createRankingCatalog } from './src/game/config/rankingCatalog'; export default createRankingCatalog();", resolveDir: '.', loader: 'ts' }, bundle: true, format: 'esm', write: false });
  const { default: rules } = await import(`data:text/javascript;base64,${Buffer.from(catalog.outputFiles[0].text).toString('base64')}`);
  await writeFile(join(out, 'assets', 'ranking-catalog.json'), JSON.stringify(rules));
  return writeManifest();
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const options = { entryPoints: ['src/main.ts'], bundle: true, format: 'iife', target: 'es2022', minify: !dev, sourcemap: dev, logLevel: 'info' };

if (single) {
  const result = await esbuild.build({ ...options, write: false });
  const inline = {};
  for (const file of await listAssets('public/assets')) {
    inline[relative('public', file).split(sep).join('/')] = `data:${MIME[extname(file).toLowerCase()]};base64,${(await readFile(file)).toString('base64')}`;
  }
  const css = await readFile('src/game/ui/styles.css', 'utf8');
  const js = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
  let html = await readFile('index.html', 'utf8');
  html = html.replace('<link rel="stylesheet" href="styles.css">', () => `<style>${css}</style>`);
  html = html.replace('<script src="game.js" defer></script>', '');
  html = html.replace('</body>', () => `<script>window.__INLINE_ASSETS__=${JSON.stringify(inline)};</script>\n<script>${js}</script>\n</body>`);
  await writeFile(join(out, 'index.html'), html);
} else if (dev) {
  await copyStatic();
  const ctx = await esbuild.context({ ...options, outfile: join(out, 'game.js') });
  await ctx.watch();
  await serve(out, Number(process.env.PORT ?? 5173));
  console.log('Obs.: mudanças em index.html, styles.css ou public/ exigem reiniciar o dev server.');
} else {
  await esbuild.build({ ...options, outfile: join(out, 'game.js') });
  const files = await copyStatic();
  console.log(`Build em ${out}/ (${files.length} assets personalizados)`);
}
