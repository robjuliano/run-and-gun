import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Ranking, rateLimiter, validateEntry } from './ranking.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4' };

const json = (res, status, data) => res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(data));

/** Lê o corpo JSON (até 2 KB). */
function readJson(req) {
  return new Promise((ok, fail) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 2048) { fail(new Error('grande demais')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { fail(e); } });
    req.on('error', fail);
  });
}

/**
 * Serve o jogo e a API do ranking (/api/ranking). O ranking fica em RANKING_FILE ou,
 * por padrão, em ranking.json ao lado da pasta servida (assim sobrevive aos deploys).
 */
export function serve(root, port = 4173, quiet = false) {
  const ranking = new Ranking(process.env.RANKING_FILE ?? resolve(root, '..', 'ranking.json'));
  const allow = rateLimiter(10);
  const server = createServer(async (req, res) => {
    const url = (req.url ?? '/').split('?')[0];
    if (url === '/api/ranking') {
      try {
        if (req.method === 'GET') { json(res, 200, { top: await ranking.top() }); return; }
        if (req.method !== 'POST') { json(res, 405, { error: 'método não permitido' }); return; }
        const ip = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? '');
        if (!allow(ip)) { json(res, 429, { error: 'calma, espere uns segundos' }); return; }
        const entry = validateEntry(await readJson(req));
        if (typeof entry === 'string') { json(res, 400, { error: entry }); return; }
        const position = await ranking.add(entry);
        json(res, 201, { position, top: await ranking.top() });
      } catch { json(res, 400, { error: 'pedido inválido' }); }
      return;
    }
    let path = normalize(decodeURIComponent(url));
    if (path === '/' || path === '\\') path = '/index.html';
    if (path === '/favicon.ico') { res.writeHead(204).end(); return; }
    try {
      const body = await readFile(join(resolve(root), path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
    } catch { res.writeHead(404).end('404'); }
  });
  return new Promise((ok) => server.listen(port, () => {
    if (!quiet) console.log(`Jogo em http://localhost:${server.address().port}`);
    ok(server);
  }));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await serve(process.argv[2] ?? 'dist', Number(process.env.PORT ?? 4173));
