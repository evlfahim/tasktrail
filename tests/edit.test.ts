import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../cli/src/index.js';
import { listTasks } from '../core/src/index.js';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'tasktrail-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

describe('evidence and owner commands', () => {
  it('adds evidence via CLI', () => {
    run(['add', 'Task X', '--next', 'Do X', '--vault', dir], () => {});
    const lines: string[] = [];
    const code = run(['evidence', 'Task X', 'file:notes/x.md', '--vault', dir], s => lines.push(s));
    expect(code).toBe(0);
    const t = listTasks(dir)[0];
    expect(t.evidence).toEqual([{ kind: 'file', ref: 'notes/x.md' }]);
  });

  it('sets owner via CLI', () => {
    run(['add', 'Task X', '--next', 'Do X', '--vault', dir], () => {});
    const code = run(['owner', 'Task X', 'alice', '--vault', dir], () => {});
    expect(code).toBe(0);
    expect(listTasks(dir)[0].owner).toBe('alice');
  });

  it('rejects bad evidence ref', () => {
    run(['add', 'Task X', '--next', 'Do X', '--vault', dir], () => {});
    const lines: string[] = [];
    const code = run(['evidence', 'Task X', 'bogus', '--vault', dir], s => lines.push(s));
    expect(code).toBe(1);
    expect(lines.join('\n')).toMatch(/kind/i);
  });
});
