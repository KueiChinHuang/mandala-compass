// Serves the built page on this computer: npm start, then open http://localhost:8123/
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const SITE = path.join(import.meta.dirname, '../dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
};
http
  .createServer((req, res) => {
    try {
      const file = path.join(SITE, decodeURIComponent(req.url!.split('?')[0]!).replace(/\/$/, '/index.html'));
      if (!file.startsWith(SITE + path.sep)) throw new Error('outside the site');
      const body = fs.readFileSync(file);
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  })
  .listen(8123, '127.0.0.1', () => console.log('Open http://localhost:8123/')); // only this computer can reach it
