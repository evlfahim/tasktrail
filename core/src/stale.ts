import { Task } from './task.js';

export interface StaleOptions {
  today?: string;
  staleDays?: number; // default 7
}

function daysBetween(a: string, b: string): number {
  const ms = Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z');
  return Math.round(ms / 86400000);
}

export function staleReasons(task: Task, opts: StaleOptions = {}): string[] {
  if (task.status !== 'open') return [];
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const staleDays = opts.staleDays ?? 7;
  const reasons: string[] = [];
  if (task.due && task.due < today) reasons.push(`overdue by ${daysBetween(task.due, today)}d`);
  const untouched = daysBetween(task.updated, today);
  if (untouched >= staleDays) reasons.push(`untouched for ${untouched}d`);
  if (task.waitingOn) reasons.push(`waiting on ${task.waitingOn}`);
  return reasons;
}

export function isStale(task: Task, opts: StaleOptions = {}): boolean {
  return staleReasons(task, opts).length > 0;
}

export function staleTasks(tasks: Task[], opts: StaleOptions = {}): { task: Task; reasons: string[] }[] {
  return tasks
    .map(t => ({ task: t, reasons: staleReasons(t, opts) }))
    .filter(x => x.reasons.length > 0);
}
