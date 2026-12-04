export const CORE_VERSION = '0.1.0';

export interface TaskTrailCore {
  version: string;
}

export function createCore(): TaskTrailCore {
  return { version: CORE_VERSION };
}
