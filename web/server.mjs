// TaskTrail local web server: serves the built React app and a tiny JSON API over the vault.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listTasks, staleTasks, staleReasons } from '../dist/core/src/index.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const root = join(__dirname, '..');
const distDir = join(__dirname, 'dist');
const vaultDir = process.env.VAULT_DIR || join(root, 'tasks');
const port = Number(process.env.PORT || 4173);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon' };

function send(res, status, body, type = 'application/json') {
  const data = Buffer.isBuffer(body) ? body : (typeof body === 'string' ? body : JSON.stringify(body));
  res.writeHead(status, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' });
  res.end(data);
}

function nextAction(tasks) {
  const today = new Date().toISOString().slice(0, 10);
  const open = tasks.filter(t => t.status === 'open');
  if (open.length === 0) return null;
  const scored = open.map(t => {
    const reasons = staleReasons(t, { today });
    const overdueDays = t.due && t.due < today ? Math.round((Date.parse(today) - Date.parse(t.due)) / 86400000) : 0;
    const dueScore = t.due ? (t.due < today ? 1000 + overdueDays : 500 - Math.round((Date.parse(t.due) - Date.parse(today)) / 86400000)) : 0;
    return { t, score: dueScore + reasons.length * 50 };
  });
  scored.sort((a, b) => b.score - a.score || (a.t.due ?? '9999').localeCompare(b.t.due ?? '9999'));
  const top = scored[0].t;
  return { task: top, next: top.next, reasons: staleReasons(top, { today }) };
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const path = url.pathname;
    if (path === '/api/tasks') {
      const tasks = listTasks(vaultDir);
      return send(res, 200, { tasks, vault: vaultDir });
    }
    if (path === '/api/next') {
      const tasks = listTasks(vaultDir);
      return send(res, 200, { next: nextAction(tasks) });
    }
    if (path === '/api/stale') {
      const tasks = listTasks(vaultDir);
      const stale = staleTasks(tasks).map(x => ({ id: x.task.id, title: x.task.title, reasons: x.reasons }));
      return send(res, 200, { stale });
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
