// Локальный запуск: node server.js, затем http://localhost:8792
const http = require('http'), fs = require('fs'), path = require('path');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
http.createServer((q, r) => {
  const p = path.join(__dirname, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html'));
  if (!p.startsWith(__dirname + path.sep) || !types[path.extname(p)]) { r.writeHead(404); return r.end(); }
  fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': types[path.extname(p)], 'Cache-Control': 'no-store' }); r.end(e ? '' : d); });
}).listen(8792, '127.0.0.1');
