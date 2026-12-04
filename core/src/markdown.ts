import { Task, Evidence, isTaskStatus, isEvidenceKind, createTask } from './task.js';

function parseEvidenceLine(line: string): Evidence | null {
  const m = line.match(/^\s*-\s*(file|url|note):\s*(.*)$/);
  if (!m) return null;
  const kind = m[1] as Evidence['kind'];
  const ref = m[2].trim();
  if (!ref) return null;
  return { kind, ref };
}

export function parseTaskMarkdown(md: string): Task {
  const text = md.replace(/\r\n/g, '\n');
  const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!fmMatch) throw new Error('Task markdown must start with a --- frontmatter block');
  const fm = fmMatch[1];
  const body = fmMatch[2].trim();

  const task: Partial<Task> = { evidence: [] };
  let inEvidence = false;
  for (const rawLine of fm.split('\n')) {
    const line = rawLine;
    if (/^\s*-\s*(file|url|note):/.test(line)) {
      const ev = parseEvidenceLine(line);
      if (ev) task.evidence!.push(ev);
      inEvidence = true;
      continue;
    }
    inEvidence = false;
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    const val = kv[2].trim();
    switch (key) {
      case 'id': task.id = val; break;
      case 'title': task.title = val; break;
      case 'status': if (isTaskStatus(val)) task.status = val; break;
      case 'owner': task.owner = val || undefined; break;
      case 'due': task.due = val || undefined; break;
      case 'project': task.project = val || undefined; break;
      case 'next': task.next = val; break;
      case 'waitingOn': task.waitingOn = val || undefined; break;
      case 'mergedInto': task.mergedInto = val || undefined; break;
      case 'cancelReason': task.cancelReason = val || undefined; break;
      case 'created': task.created = val || undefined; break;
      case 'updated': task.updated = val || undefined; break;
      case 'evidence': inEvidence = true; break;
      default: break;
    }
  }
  if (!task.title) throw new Error('Task markdown missing required field: title');
  if (!task.next) throw new Error('Task markdown missing required field: next');
  const base = createTask({ title: task.title, next: task.next, id: task.id, created: task.created, owner: task.owner, due: task.due, project: task.project, waitingOn: task.waitingOn });
  const merged: Task = {
    ...base,
    ...task,
    status: task.status ?? 'open',
    evidence: task.evidence ?? [],
    updated: task.updated ?? base.updated,
    body: body || undefined
  };
  return merged;
}

export function serializeTask(task: Task): string {
  const lines: string[] = ['---'];
  lines.push(`id: ${task.id}`);
  lines.push(`title: ${task.title}`);
  lines.push(`status: ${task.status}`);
  if (task.owner) lines.push(`owner: ${task.owner}`);
  if (task.due) lines.push(`due: ${task.due}`);
  if (task.project) lines.push(`project: ${task.project}`);
  lines.push(`next: ${task.next}`);
  if (task.waitingOn) lines.push(`waitingOn: ${task.waitingOn}`);
  if (task.mergedInto) lines.push(`mergedInto: ${task.mergedInto}`);
  if (task.cancelReason) lines.push(`cancelReason: ${task.cancelReason}`);
  lines.push(`created: ${task.created}`);
  lines.push(`updated: ${task.updated}`);
  if (task.evidence.length > 0) {
    lines.push('evidence:');
    for (const ev of task.evidence) lines.push(`  - ${ev.kind}: ${ev.ref}`);
  }
  lines.push('---');
  const body = task.body;
  if (body) lines.push('', body);
  return lines.join('\n') + '\n';
}

export function taskFileName(task: Task): string {
  const slug = task.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'task';
  return `${task.created}-${slug}.md`;
}
