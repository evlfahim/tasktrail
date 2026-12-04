import { findTask, saveTask } from './vault.js';
import { parseEvidenceRef } from './lifecycle.js';
import { Task } from './task.js';

export function addEvidence(dir: string, query: string, ref: string): Task {
  const t = findTask(dir, query);
  if (!t) throw new Error(`No task found matching "${query}"`);
  const ev = parseEvidenceRef(ref);
  t.evidence = [...t.evidence, ev];
  t.updated = new Date().toISOString().slice(0, 10);
  saveTask(dir, t);
  return t;
}

export function setOwner(dir: string, query: string, owner: string): Task {
  const t = findTask(dir, query);
  if (!t) throw new Error(`No task found matching "${query}"`);
  const o = owner.trim();
  if (!o) throw new Error('Owner is required');
  t.owner = o;
  t.updated = new Date().toISOString().slice(0, 10);
  saveTask(dir, t);
  return t;
}
