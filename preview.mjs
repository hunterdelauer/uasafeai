// Local preview: serves everything in dist/. `node preview.mjs [port]` (default 4173).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize } from 'node:path';
const port = Number(process.argv[2] || process.env.PORT || 4173);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (path === '/_vercel/insights/script.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); res.end(''); return; }
  if (path.endsWith('/')) path += 'index.html';
  path = normalize(path).replace(/\\/g, '/');
  if (path.includes('..') || !types[extname(path)]) { res.writeHead(404); res.end('Not found'); return; }
  try {
    const content = await readFile(new URL('./dist' + path, import.meta.url));
    res.setHeader('Content-Type', types[extname(path)]);
    res.setHeader('Cache-Control', 'no-store');
    res.end(content);
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`Local: http://127.0.0.1:${port}`));
