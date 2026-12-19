// Local gateway: serves Supabase Auth at /auth/v1 on port 54321, the same paths hosted Supabase uses,
// so the app needs no special code for local testing. Usage: node gateway.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);

const ROUTES = { '/auth/v1': 'http://127.0.0.1:9999' };
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type, x-supabase-api-version',
  'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
};

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  // Email templates for the local Auth server (hosted Supabase: paste templates/code.html in the dashboard).
  if (req.url.startsWith('/templates/')) {
    const f = path.join(HERE, 'templates', path.basename(req.url));
    if (fs.existsSync(f)) { res.writeHead(200, { 'content-type': 'text/html' }); res.end(fs.readFileSync(f)); return; }
  }
  const prefix = Object.keys(ROUTES).find((p) => req.url.startsWith(p + '/') || req.url === p);
  if (!prefix) { res.writeHead(501, { ...cors, 'content-type': 'application/json' }); res.end('{"message":"not available locally"}'); return; }
  const target = new URL(ROUTES[prefix] + req.url.slice(prefix.length));
  const up = http.request(target, { method: req.method, headers: { ...req.headers, host: target.host } }, (r) => {
    const h = { ...r.headers, ...cors };
    res.writeHead(r.statusCode || 502, h); r.pipe(res);
  });
  up.on('error', (e) => { res.writeHead(502, cors); res.end(String(e)); });
  req.pipe(up);
}).listen(54321, '127.0.0.1', () => console.log('gateway on http://127.0.0.1:54321 (auth at /auth/v1)'));
