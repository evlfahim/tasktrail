import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addTask, exportVault, exportVaultToFile, importVault, listTasks } from '../core/src/index.js';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'tt-export-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

describe('export/import', () => {
  it('round-trips tasks through JSON', () => {
    addTask(dir, { title: 'Alpha', next: 'do alpha', owner: 'sam', due: '2026-12-10', project: 'p1' });
    addTask(dir, { title: 'Beta', next: 'do beta' });
    const file = join(dir, '..', `export-${Date.now()}.json`);
    exportVaultToFile(dir, file);
    const data = JSON.parse(readFileSync(file, 'utf8'));
    expect(data.version).toBe(1);
    expect(data.tasks).toHaveLength(2);

    const dir2 = mkdtempSync(join(tmpdir(), 'tt-import-'));
    const r = importVault(dir2, file);
    expect(r.imported).toBe(2);
    const tasks = listTasks(dir2);
    expect(tasks.map(t => t.title).sort()).toEqual(['Alpha', 'Beta']);
    expect(tasks.find(t => t.title === 'Alpha')?.owner).toBe('sam');
    rmSync(dir2, { recursive: true, force: true });
    rmSync(file, { force: true });
  });

  it('skips duplicates unless overwrite', () => {
    const t = addTask(dir, { title: 'Dup', next: 'x' });
    const file = join(dir, '..', `dup-${Date.now()}.json`);
    exportVaultToFile(dir, file);
    const r1 = importVault(dir, file);
    expect(r1.imported).toBe(0);
    expect(r1.skipped).toBe(1);
    const r2 = importVault(dir, file, { overwrite: true });
    expect(r2.imported).toBe(1);
    rmSync(file, { force: true });
  });

  it('skips invalid entries and rejects bad files', () => {
    const file = join(dir, '..', `bad-${Date.now()}.json`);
    writeFileSync(file, JSON.stringify({ tasks: [{ id: 'x', title: 'ok', next: 'n', status: 'open', created: '2026-01-01', updated: '2026-01-01', evidence: [] }, { nope: true }] }));
    const r = importVault(dir, file);
    expect(r.imported).toBe(1);
    expect(r.skipped).toBe(1);
    rmSync(file, { force: true });
  });

  it('exportVault returns versioned object', () => {
    addTask(dir, { title: 'X', next: 'y' });
    const data = exportVault(dir);
    expect(data.version).toBe(1);
    expect(data.tasks).toHaveLength(1);
    expect(data.exportedAt).toBeTruthy();
  });
});
