// TaskTrail local web server: serves the built React app and a tiny JSON API over the vault.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listTasks, staleTasks, staleReasons, pickNextAction, addEvidence, setOwner, findTask, resolveVaultDir } from '../dist/core/src/index.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const root = join(__dirname, '..');
const distDir = join(__dirname, 'dist');
const vaultDir = resolveVaultDir(process.env.VAULT_DIR || join(root, 'tasks'));
const port = Number(process.env.PORT || 4173);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon' };

function send(res, status, body, type = 'application/json') {
  const data = Buffer.isBuffer(body) ? body : (typeof body === 'string' ? body : JSON.stringify(body));
  res.writeHead(status, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e6) reject(new Error('too large')); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { resolve({}); } });
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const path = url.pathname;
    if (path === '/api/tasks') {
      const tasks = listTasks(vaultDir).map(t => ({ ...t, reasons: staleReasons(t) }));
      return send(res, 200, { tasks, vault: vaultDir });
    }
    if (path === '/api/next') {
      const tasks = listTasks(vaultDir);
      return send(res, 200, { next: pickNextAction(tasks) });
    }
    if (path === '/api/stale') {
      const tasks = listTasks(vaultDir);
      const stale = staleTasks(tasks).map(x => ({ id: x.task.id, title: x.task.title, reasons: x.reasons }));
      return send(res, 200, { stale });
    }
    const evMatch = path.match(/^\/api\/tasks\/([^/]+)\/evidence$/);
    if (evMatch && req.method === 'POST') {
      const body = await readBody(req);
      let ref = '';
      if (body.kind && body.ref) ref = `${body.kind}:${body.ref}`;
      else if (body.ref) ref = body.ref;
      if (!ref) return send(res, 400, { error: 'Evidence must be {"kind":"file|url|note","ref":"..."} or {"ref":"<kind>:<ref>"}' });
      const t = addEvidence(vaultDir, decodeURIComponent(evMatch[1]), ref);
      return send(res, 200, { task: t });
    }
    const ownerMatch = path.match(/^\/api\/tasks\/([^/]+)\/owner$/);
    if (ownerMatch && req.method === 'POST') {
      const body = await readBody(req);
      const owner = typeof body.owner === 'string' ? body.owner.trim() : '';
      if (!owner) return send(res, 400, { error: 'Owner must be a non-empty string' });
      const t = setOwner(vaultDir, decodeURIComponent(ownerMatch[1]), owner);
      return send(res, 200, { task: t });
    }
    if (path === '/api/health') return send(res, 200, { ok: true, vault: vaultDir });
    // static
    let file = normalize(join(distDir, path === '/' ? 'index.html' : path));
    if (!file.startsWith(distDir)) return send(res, 403, 'Forbidden', 'text/plain');
    try {
      const data = await readFile(file);
      return send(res, 200, data, MIME[extname(file)] || 'application/octet-stream');
    } catch {
      const data = await readFile(join(distDir, 'index.html'));
      return send(res, 200, data, 'text/html');
    }
  } catch (err) {
    return send(res, 500, { error: String(err && err.message || err) });
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`TaskTrail web on http://127.0.0.1:${port} (vault: ${vaultDir})`);
});
