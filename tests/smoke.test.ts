import { describe, it, expect } from 'vitest';
import { createCore, CORE_VERSION } from '../core/src/index.js';

describe('core', () => {
  it('reports its version', () => {
    expect(createCore().version).toBe(CORE_VERSION);
  });
});
