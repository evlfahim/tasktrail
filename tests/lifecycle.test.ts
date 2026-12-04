import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../cli/src/index.js';
import { listTasks } from '../core/src/index.js';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'tasktrail-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

function capture() { const lines: string[] = []; return { lines, out: (s: string) => lines.push(s) }; }

describe('done/cancel/reopen', () => {
  it('done requires evidence', () => {
    run(['add', 'Task X', '--next', 'Do X', '--vault', dir], () => {});
    const { lines, out } = capture();
    const code = run(['done', 'Task X', '--vault', dir], out);
    expect(code).toBe(1);
    expect(lines.join('\n')).toMatch(/evidence/i);
  });

  it('done with evidence closes task', () => {
    run(['add', 'Task X', '--next', 'Do X', '--vault', dir], () => {});
    const { lines, out } = capture();
    const code = run(['done', 'Task X', '--evidence', 'file:notes/x.md', '--vault', dir], out);
    expect(code).toBe(0);
    expect(lines.join('\n')).toMatch(/Done:/);
    const t = listTasks(dir)[0];
    expect(t.status).toBe('done');
    expect(t.evidence).toHaveLength(1);
    expect(t.evidence[0]).toEqual({ kind: 'file', ref: 'notes/x.md' });
  });

  it('cancel requires reason and records it', () => {
    run(['add', 'Task X', '--next', 'Do X', '--vault', dir], () => {});
    const { lines, out } = capture();
    expect(run(['cancel', 'Task X', '--vault', dir], out)).toBe(1);
    const code = run(['cancel', 'Task X', '--reason', 'no longer needed', '--vault', dir], out);
    expect(code).toBe(0);
    const t = listTasks(dir)[0];
    expect(t.status).toBe('cancelled');
    expect(t.cancelReason).toBe('no longer needed');
  });

  it('reopen restores open status', () => {
    run(['add', 'Task X', '--next', 'Do X', '--vault', dir], () => {});
    run(['cancel', 'Task X', '--reason', 'later', '--vault', dir], () => {});
    const { lines, out } = capture();
    const code = run(['reopen', 'Task X', '--vault', dir], out);
    expect(code).toBe(0);
    expect(lines.join('\n')).toMatch(/Reopened:/);
    const t = listTasks(dir)[0];
    expect(t.status).toBe('open');
    expect(t.cancelReason).toBeUndefined();
  });

  it('done on already-done task errors', () => {
    run(['add', 'Task X', '--next', 'Do X', '--vault', dir], () => {});
    run(['done', 'Task X', '--evidence', 'url:https://example.com', '--vault', dir], () => {});
    const { lines, out } = capture();
    const code = run(['done', 'Task X', '--evidence', 'url:https://example.com', '--vault', dir], out);
    expect(code).toBe(1);
    expect(lines.join('\n')).toMatch(/already done/i);
  });
});
