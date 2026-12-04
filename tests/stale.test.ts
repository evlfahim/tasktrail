import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../cli/src/index.js';
import { staleReasons, staleTasks, createTask } from '../core/src/index.js';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'tasktrail-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

function capture() { const lines: string[] = []; return { lines, out: (s: string) => lines.push(s) }; }

describe('stale detection', () => {
  it('flags overdue tasks', () => {
    const t = createTask({ title: 'X', next: 'do', due: '2020-01-01' });
    t.updated = '2020-01-01';
    const r = staleReasons(t, { today: '2026-01-01' });
    expect(r.some(x => x.startsWith('overdue'))).toBe(true);
  });

  it('flags untouched-for-N-days', () => {
    const t = createTask({ title: 'X', next: 'do' });
    t.updated = '2026-01-01';
    const r = staleReasons(t, { today: '2026-01-20', staleDays: 7 });
    expect(r.some(x => x.includes('untouched'))).toBe(true);
  });

  it('flags waiting-on-owner', () => {
    const t = createTask({ title: 'X', next: 'do', waitingOn: 'alice' });
    t.updated = '2026-01-19';
    const r = staleReasons(t, { today: '2026-01-20' });
    expect(r.some(x => x.includes('waiting on alice'))).toBe(true);
  });

  it('does not flag done tasks', () => {
    const t = createTask({ title: 'X', next: 'do', due: '2020-01-01' });
    t.status = 'done';
    expect(staleReasons(t, { today: '2026-01-01' })).toEqual([]);
  });

  it('staleTasks filters open tasks with reasons', () => {
    const a = createTask({ title: 'A', next: 'x', due: '2020-01-01' });
    const b = createTask({ title: 'B', next: 'x' });
    b.updated = '2026-01-19';
    const r = staleTasks([a, b], { today: '2026-01-20' });
    expect(r).toHaveLength(1);
    expect(r[0].task.title).toBe('A');
  });

  it('CLI stale command lists stale tasks and prints next action', () => {
    run(['add', 'Old task', '--next', 'Do old', '--due', '2020-01-01', '--vault', dir], () => {});
    const { lines, out } = capture();
    const code = run(['stale', '--vault', dir], out);
    expect(code).toBe(0);
    expect(lines.join('\n')).toMatch(/Old task/);
    expect(lines.join('\n')).toMatch(/Next action:/);
  });
});
