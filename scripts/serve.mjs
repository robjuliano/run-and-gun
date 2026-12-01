import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Ranking, rateLimiter, validateEntry } from './ranking.mjs';
import { randomUUID } from 'node:crypto';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4' };

const json = (res, status, data) => res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(data));

/** Lê o corpo JSON (até 2 KB). */
function readJson(req) {
  return new Promise((ok, fail) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 2048) { fail(new Error('grande demais')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { fail(Object.assign(e, { status: 400 })); } });
    req.on('error', fail);
  });
}

/**
 * Serve o jogo e a API do ranking (/api/ranking). O ranking fica em RANKING_FILE ou,
 * por padrão, em ranking.json ao lado da pasta servida (assim sobrevive aos deploys).
 */
export async function serve(root, port = 4173, quiet = false) {
  let catalog;
  try { catalog = JSON.parse(await readFile(join(root, 'assets', 'ranking-catalog.json'), 'utf8')); } catch { /* teste legado ou HTML estático */ }
  const ranking = new Ranking(process.env.RANKING_FILE ?? resolve(root, '..', 'ranking.json'), catalog);
  const allow = rateLimiter(10);
  const server = createServer(async (req, res) => {
    const requestUrl = new URL(req.url ?? '/', 'http://localhost'), url = requestUrl.pathname;
    if (url === '/api/ranking') {
      try {
        let token = String(req.headers.cookie ?? '').split(';').map((part) => part.trim()).find((part) => part.startsWith('fire_beard_player='))?.slice('fire_beard_player='.length);
        if (!token || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(token)) {
          token = randomUUID(); const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
          res.setHeader('Set-Cookie', `fire_beard_player=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${secure ? '; Secure' : ''}`);
        }
        if (req.method === 'GET') {
          const modern = requestUrl.searchParams.has('view');
          json(res, 200, modern ? await ranking.snapshot({ view: requestUrl.searchParams.get('view'), levelId: requestUrl.searchParams.get('levelId') ?? catalog?.levels[0]?.id, difficulty: requestUrl.searchParams.get('difficulty') ?? 'normal' }, token) : { top: await ranking.top() }); return;
        }
        if (req.method !== 'POST') { json(res, 405, { error: 'método não permitido' }); return; }
        const ip = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? '');
        const entry = validateEntry(await readJson(req), catalog);
        if (typeof entry === 'string') { json(res, 400, { error: entry }); return; }
        const duplicate = entry.schema === 2 && await ranking.isDuplicate(token, entry);
        if (!duplicate && !allow(ip)) { json(res, 429, { error: 'calma, espere uns segundos' }); return; }
        if (entry.schema === 2) { json(res, duplicate ? 200 : 201, await ranking.submit(entry, token)); return; }
        const position = await ranking.add(entry);
        json(res, 201, { position, top: await ranking.top() });
      } catch (error) { json(res, error.status ?? 500, { error: error.status === 409 ? 'id de partida já usado' : 'não foi possível processar o ranking' }); }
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
