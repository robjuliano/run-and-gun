// Gera vozes genéricas em MP3 para todas as falas, usando o pacote Python "edge-tts" (precisa de internet).
// Os textos são enviados ao serviço de voz da Microsoft. Arquivos já existentes (gravações reais) são mantidos.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CHARACTERS } from '../src/game/config/characters';

const dryRun = process.argv.includes('--listar');
const VOICES: Record<string, string> = { 'pt-BR': 'pt-BR-AntonioNeural', 'es-ES': 'es-ES-AlvaroNeural', 'en-US': 'en-US-GuyNeural' };
const python = process.env.PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3');

if (!dryRun && spawnSync(python, ['-c', 'import edge_tts']).status !== 0) {
  console.error(`Instale o gerador primeiro:  ${python} -m pip install edge-tts`);
  process.exit(1);
}

let created = 0, kept = 0, failed = 0;
for (const character of CHARACTERS) {
  const hz = Math.round((character.voicePitch - 1) * 100);
  for (const line of Object.values(character.audio).flat()) {
    if (!line.file || !line.text) continue;
    const path = join('public', line.file);
    if (existsSync(path)) { kept++; continue; }
    if (dryRun) { console.log(`${path}  "${line.text}"`); created++; continue; }
    mkdirSync(dirname(path), { recursive: true });
    const result = spawnSync(python, ['-m', 'edge_tts', `--voice=${VOICES[line.lang ?? 'pt-BR']}`, `--pitch=${hz >= 0 ? '+' : ''}${hz}Hz`,
      `--text=${line.text}`, `--write-media=${path}`], { stdio: ['ignore', 'ignore', 'inherit'] });
    if (result.status === 0) { created++; console.log(`ok  ${path}`); }
    else { failed++; rmSync(path, { force: true }); }
  }
}
console.log(`${dryRun ? 'A gerar' : 'Gerados'}: ${created} · mantidos: ${kept} · falhas: ${failed}`);
if (failed) process.exit(1);
