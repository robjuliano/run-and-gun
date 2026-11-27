// Exporta as sprite sheets provisórias como PNG (modelos para desenhar as definitivas).
import * as esbuild from 'esbuild';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const entry = `
import { CHARACTERS } from './src/game/config/characters';
import { playerSheet, meleeSheet, rangedSheet, bossSheet } from './src/game/render/sprites';
import { portraitCanvas } from './src/game/render/portrait';
window.exportAll = () => {
  const out = {};
  for (const c of CHARACTERS) { out[c.id] = playerSheet(c).image.toDataURL(); out[c.id + '-avatar'] = portraitCanvas(c.look).toDataURL(); }
  out.melee = meleeSheet().image.toDataURL(); out.ranged = rangedSheet().image.toDataURL(); out.boss = bossSheet().image.toDataURL();
  return out;
};`;
const bundle = await esbuild.build({ stdin: { contents: entry, resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'iife' });
const system = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
const browser = await chromium.launch(existsSync(system) ? { executablePath: system } : {});
const page = await browser.newPage();
await page.addScriptTag({ content: bundle.outputFiles[0].text });
const images = await page.evaluate(() => window.exportAll());
await mkdir('docs/sprite-templates', { recursive: true });
for (const [name, url] of Object.entries(images)) await writeFile(`docs/sprite-templates/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
console.log(`${Object.keys(images).length} modelos em docs/sprite-templates/`);
