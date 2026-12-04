export type TaskStatus = 'open' | 'done' | 'cancelled' | 'merged';
export type EvidenceKind = 'file' | 'url' | 'note';

export interface Evidence {
  kind: EvidenceKind;
  ref: string;
  note?: string;
}

export interface Task {
  id: string;
  title: string;
  owner?: string;
  due?: string; // ISO date YYYY-MM-DD
  status: TaskStatus;
  next: string;
  created: string;
  updated: string;
  evidence: Evidence[];
  project?: string;
  waitingOn?: string;
  mergedInto?: string;
  cancelReason?: string;
  body?: string;
}

export const TASK_STATUSES: TaskStatus[] = ['open', 'done', 'cancelled', 'merged'];

export function isTaskStatus(v: string): v is TaskStatus {
  return (TASK_STATUSES as string[]).includes(v);
}

export function isEvidenceKind(v: string): v is EvidenceKind {
  return v === 'file' || v === 'url' || v === 'note';
}

export function createTask(partial: {
  title: string;
  next: string;
  owner?: string;
  due?: string;
  project?: string;
  waitingOn?: string;
  id?: string;
  created?: string;
}): Task {
  const now = new Date().toISOString().slice(0, 10);
  return {
    id: partial.id ?? `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: partial.title,
    next: partial.next,
    owner: partial.owner,
    due: partial.due,
    project: partial.project,
    waitingOn: partial.waitingOn,
    status: 'open',
    created: partial.created ?? now,
    updated: now,
    evidence: []
  };
}
