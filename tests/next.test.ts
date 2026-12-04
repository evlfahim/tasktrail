import { describe, it, expect } from 'vitest';
import { pickNextAction } from '../core/src/next.js';
import { createTask } from '../core/src/task.js';

describe('pickNextAction', () => {
  it('returns null when no open tasks', () => {
    const t = createTask({ title: 'x', next: 'y' }); t.status = 'done';
    expect(pickNextAction([t])).toBeNull();
  });
  it('picks overdue task over future task', () => {
    const a = createTask({ title: 'a', next: 'na', due: '2020-01-01' });
    const b = createTask({ title: 'b', next: 'nb', due: '2099-01-01' });
    const r = pickNextAction([a, b], { today: '2026-01-01' });
    expect(r?.task.title).toBe('a');
    expect(r?.next).toBe('na');
  });
  it('includes stale reasons', () => {
    const a = createTask({ title: 'a', next: 'na', due: '2020-01-01' });
    a.updated = '2020-01-01';
    const r = pickNextAction([a], { today: '2026-01-01' });
    expect(r?.reasons.length).toBeGreaterThan(0);
  });
});
