export const CORE_VERSION = '0.2.0';

export * from './task.js';
export * from './markdown.js';

export interface TaskTrailCore {
  version: string;
}

export function createCore(): TaskTrailCore {
  return { version: CORE_VERSION };
}
export * from './vault.js';
export * from './lifecycle.js';
export * from './stale.js';
export * from './export.js';
export * from './next.js';
export * from './edit.js';
