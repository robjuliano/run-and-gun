import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4' };

export function serve(root, port = 4173, quiet = false) {
  const server = createServer(async (req, res) => {
    let path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0]));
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
