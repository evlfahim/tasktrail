import { Task } from './task.js';
import { staleReasons } from './stale.js';

export interface NextActionResult {
  task: Task;
  next: string;
  reasons: string[];
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

export function pickNextAction(tasks: Task[], opts: { today?: string; staleDays?: number } = {}): NextActionResult | null {
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const open = tasks.filter(t => t.status === 'open');
  if (open.length === 0) return null;
  const scored = open.map(t => {
    const reasons = staleReasons(t, { today, staleDays: opts.staleDays });
    const overdueDays = t.due && t.due < today ? daysBetween(t.due, today) : 0;
    const dueScore = t.due ? (t.due < today ? 1000 + overdueDays : 500 - daysBetween(today, t.due)) : 0;
    return { t, score: dueScore + reasons.length * 50 };
  });
  scored.sort((a, b) => b.score - a.score || (a.t.due ?? '9999').localeCompare(b.t.due ?? '9999'));
  const top = scored[0].t;
  return { task: top, next: top.next, reasons: staleReasons(top, { today, staleDays: opts.staleDays }) };
}
