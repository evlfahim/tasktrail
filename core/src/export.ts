import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { listTasks, saveTask, ensureVault } from './vault.js';
import { Task, isTaskStatus, isEvidenceKind } from './task.js';

export interface VaultExport {
  version: 1;
  exportedAt: string;
  tasks: Task[];
}

export function exportVault(dir: string): VaultExport {
  return { version: 1, exportedAt: new Date().toISOString(), tasks: listTasks(dir) };
}

export function exportVaultToFile(dir: string, file: string): string {
  const data = exportVault(dir);
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  return file;
}

function isValidTask(t: unknown): t is Task {
  if (!t || typeof t !== 'object') return false;
  const o = t as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.title !== 'string' || typeof o.next !== 'string') return false;
  if (typeof o.status !== 'string' || !isTaskStatus(o.status)) return false;
  if (typeof o.created !== 'string' || typeof o.updated !== 'string') return false;
  if (!Array.isArray(o.evidence)) return false;
  for (const e of o.evidence) {
    if (!e || typeof e !== 'object') return false;
    const ev = e as Record<string, unknown>;
    if (typeof ev.kind !== 'string' || !isEvidenceKind(ev.kind)) return false;
    if (typeof ev.ref !== 'string' || !ev.ref.trim()) return false;
  }
  return true;
}

export function importVault(dir: string, file: string, opts: { overwrite?: boolean } = {}): { imported: number; skipped: number } {
  ensureVault(dir);
  if (!existsSync(file)) throw new Error(`Export file not found: ${file}`);
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const tasks: unknown[] = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.tasks)) ? raw.tasks : [];
  if (!Array.isArray(raw) && !(raw && Array.isArray(raw.tasks))) throw new Error('Export file must be a JSON array of tasks or an object with a "tasks" array');
  const existing = new Set(listTasks(dir).map(t => t.id));
  let imported = 0, skipped = 0;
  for (const item of tasks) {
    if (!isValidTask(item)) { skipped++; continue; }
    if (existing.has(item.id) && !opts.overwrite) { skipped++; continue; }
    saveTask(dir, item);
    imported++;
  }
  return { imported, skipped };
}
