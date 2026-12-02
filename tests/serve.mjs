// Tiny static server for Playwright tests (ES modules don't load from file://).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const TYPES = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain','.json':'application/json'};
export function serve() {
  return new Promise(res => {
    const s = http.createServer((req, out) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { out.writeHead(404); return out.end(); }
      out.writeHead(200, {'content-type': TYPES[path.extname(f)] || 'application/octet-stream'});
      fs.createReadStream(f).pipe(out);
    }).listen(0, '127.0.0.1', () => res({ url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() }));
  });
}
