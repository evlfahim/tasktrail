import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../cli/src/index.js';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'tasktrail-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

function capture() {
  const lines: string[] = [];
  return { lines, out: (s: string) => lines.push(s) };
}

describe('CLI', () => {
  it('add creates a task and prints next action', () => {
    const { lines, out } = capture();
    const code = run(['add', 'Write spec', '--next', 'Draft outline', '--vault', dir], out);
    expect(code).toBe(0);
    expect(lines.join('\n')).toMatch(/Added:/);
    expect(lines.join('\n')).toMatch(/Next action: Draft outline/);
  });

  it('add requires --next', () => {
    const { lines, out } = capture();
    const code = run(['add', 'Write spec', '--vault', dir], out);
    expect(code).toBe(1);
    expect(lines.join('\n')).toMatch(/--next/);
  });

  it('list shows added tasks and ends with next action', () => {
    run(['add', 'Task A', '--next', 'Do A', '--vault', dir], () => {});
    run(['add', 'Task B', '--next', 'Do B', '--vault', dir], () => {});
    const { lines, out } = capture();
    const code = run(['list', '--vault', dir], out);
    expect(code).toBe(0);
    const text = lines.join('\n');
    expect(text).toMatch(/Task A/);
    expect(text).toMatch(/Task B/);
    expect(text).toMatch(/Next action:/);
  });

  it('show finds a task by title query', () => {
    run(['add', 'Ship release', '--next', 'Tag v1', '--vault', dir], () => {});
    const { lines, out } = capture();
    const code = run(['show', 'ship', '--vault', dir], out);
    expect(code).toBe(0);
    expect(lines.join('\n')).toMatch(/Ship release/);
    expect(lines.join('\n')).toMatch(/Next action: Tag v1/);
  });

  it('show exits non-zero on missing task', () => {
    const { lines, out } = capture();
    const code = run(['show', 'does-not-exist', '--vault', dir], out);
    expect(code).toBe(1);
    expect(lines.join('\n')).toMatch(/No task found/);
  });

  it('next prints the first open task', () => {
    run(['add', 'Only task', '--next', 'Do it', '--vault', dir], () => {});
    const { lines, out } = capture();
    const code = run(['next', '--vault', dir], out);
    expect(code).toBe(0);
    expect(lines.join('\n')).toMatch(/Only task/);
    expect(lines.join('\n')).toMatch(/Next action: Do it/);
  });

  it('next on empty vault prints fallback', () => {
    const { lines, out } = capture();
    const code = run(['next', '--vault', dir], out);
    expect(code).toBe(0);
    expect(lines.join('\n')).toMatch(/Next action:/);
  });
});

describe('vault root resolution', () => {
  it('resolves a vault root containing tasks/ subfolder', () => {
    const root = mkdtempSync(join(tmpdir(), 'tasktrail-root-'));
    const tasksDir = join(root, 'tasks');
    mkdirSync(tasksDir, { recursive: true });
    run(['add', 'Root task', '--next', 'Do it', '--vault', root], () => {});
    const out: string[] = [];
    run(['list', '--vault', root], s => out.push(s));
    expect(out.join('\n')).toContain('Root task');
  });
});
