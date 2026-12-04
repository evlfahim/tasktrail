import { Task, Evidence, isEvidenceKind } from './task.js';
import { findTask, saveTask } from './vault.js';

function today(): string { return new Date().toISOString().slice(0, 10); }

export function parseEvidenceRef(s: string): Evidence {
  const m = s.match(/^(file|url|note):(.+)$/);
  if (!m) throw new Error('Evidence must be "<kind>:<ref>" where kind is file|url|note');
  const kind = m[1] as Evidence['kind'];
  if (!isEvidenceKind(kind)) throw new Error('Unknown evidence kind');
  const ref = m[2].trim();
  if (!ref) throw new Error('Evidence ref is required');
  return { kind, ref };
}

export function doneTask(dir: string, query: string, opts: { evidence?: string } = {}): Task {
  const t = findTask(dir, query);
  if (!t) throw new Error(`No task found matching "${query}"`);
  if (t.status === 'done') throw new Error('Task is already done');
  if (t.status === 'cancelled') throw new Error('Task is cancelled; reopen it first');
  if (opts.evidence) t.evidence = [...t.evidence, parseEvidenceRef(opts.evidence)];
  if (t.evidence.length === 0) throw new Error('Closure requires evidence: pass --evidence "file:path" / "url:https://..." / "note:..."');
  t.status = 'done';
  t.updated = today();
  saveTask(dir, t);
  return t;
}

export function cancelTask(dir: string, query: string, reason: string): Task {
  const t = findTask(dir, query);
  if (!t) throw new Error(`No task found matching "${query}"`);
  if (!reason.trim()) throw new Error('Cancellation requires a reason: --reason "..."');
  if (t.status === 'cancelled') throw new Error('Task is already cancelled');
  t.status = 'cancelled';
  t.cancelReason = reason.trim();
  t.updated = today();
  saveTask(dir, t);
  return t;
}

export function reopenTask(dir: string, query: string): Task {
  const t = findTask(dir, query);
  if (!t) throw new Error(`No task found matching "${query}"`);
  if (t.status === 'open') throw new Error('Task is already open');
  t.status = 'open';
  t.cancelReason = undefined;
  t.updated = today();
  saveTask(dir, t);
  return t;
}
