import { describe, it, expect } from 'vitest';
import { createTask, serializeTask, parseTaskMarkdown, taskFileName } from '../core/src/index.js';

describe('task model', () => {
  it('creates an open task with defaults', () => {
    const t = createTask({ title: 'Write spec', next: 'Draft outline', owner: 'alice', due: '2026-12-10' });
    expect(t.status).toBe('open');
    expect(t.evidence).toEqual([]);
    expect(t.owner).toBe('alice');
    expect(t.id).toBeTruthy();
  });
});

describe('markdown round-trip', () => {
  it('serializes and parses back identically', () => {
    const t = createTask({ title: 'Ship release', next: 'Tag v1', owner: 'bob', due: '2026-12-20', project: 'web' });
    t.evidence.push({ kind: 'file', ref: 'docs/spec.md' }, { kind: 'url', ref: 'https://example.com' });
    t.body = 'Some notes';
    const md = serializeTask(t);
    const parsed = parseTaskMarkdown(md);
    expect(parsed.id).toBe(t.id);
    expect(parsed.title).toBe(t.title);
    expect(parsed.next).toBe(t.next);
    expect(parsed.owner).toBe('bob');
    expect(parsed.due).toBe('2026-12-20');
    expect(parsed.project).toBe('web');
    expect(parsed.evidence).toEqual(t.evidence);
    expect(parsed.body).toBe('Some notes');
    expect(parsed.status).toBe('open');
  });

  it('parses a full task with status and waitingOn', () => {
    const md = `---
id: task-1
title: Review PR
status: open
owner: carol
due: 2026-12-15
next: Get approval
waitingOn: dave
created: 2026-12-01
updated: 2026-12-02
evidence:
  - url: https://github.com/x/pull/1
---
Body text here`;
    const t = parseTaskMarkdown(md);
    expect(t.id).toBe('task-1');
    expect(t.waitingOn).toBe('dave');
    expect(t.evidence).toEqual([{ kind: 'url', ref: 'https://github.com/x/pull/1' }]);
    expect(t.body).toBe('Body text here');
  });

  it('throws on missing frontmatter', () => {
    expect(() => parseTaskMarkdown('no frontmatter')).toThrow();
  });

  it('throws on missing title', () => {
    expect(() => parseTaskMarkdown('---\nnext: x\n---\n')).toThrow(/title/);
  });

  it('throws on missing next', () => {
    expect(() => parseTaskMarkdown('---\ntitle: x\n---\n')).toThrow(/next/);
  });
});

describe('taskFileName', () => {
  it('slugifies title with date prefix', () => {
    const t = createTask({ title: 'Ship the Release!', next: 'x' });
    t.created = '2026-12-04';
    expect(taskFileName(t)).toBe('2026-12-04-ship-the-release.md');
  });
});
