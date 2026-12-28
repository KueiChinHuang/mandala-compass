// Serves the page on this computer: node tests/serve.js, then open http://localhost:8123/
const http = require('http'), fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '../site');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  try {
    const file = path.join(SITE, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!file.startsWith(SITE + path.sep)) throw new Error('outside the site');
    const body = fs.readFileSync(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
module.exports = server;
if (require.main === module) server.listen(8123, '127.0.0.1', () => console.log('Open http://localhost:8123/'));
