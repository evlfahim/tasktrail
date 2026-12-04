import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Task, createTask } from './task.js';
import { parseTaskMarkdown, serializeTask, taskFileName } from './markdown.js';

export function ensureVault(dir: string): void {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

export function listTasks(dir: string): Task[] {
  ensureVault(dir);
  const files = readdirSync(dir).filter(f => f.endsWith('.md'));
  const tasks: Task[] = [];
  for (const f of files) {
    try {
      tasks.push(parseTaskMarkdown(readFileSync(join(dir, f), 'utf8')));
    } catch {
      // skip unreadable/invalid files
    }
  }
  return tasks.sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || a.created.localeCompare(b.created));
}

export function saveTask(dir: string, task: Task): string {
  ensureVault(dir);
  const file = join(dir, taskFileName(task));
  writeFileSync(file, serializeTask(task));
  return file;
}

export function findTask(dir: string, query: string): Task | null {
  const tasks = listTasks(dir);
  return tasks.find(t => t.id === query) ?? tasks.find(t => taskFileName(t) === query) ?? tasks.find(t => t.title.toLowerCase().includes(query.toLowerCase())) ?? null;
}

export function addTask(dir: string, partial: { title: string; next: string; owner?: string; due?: string; project?: string; waitingOn?: string }): Task {
  const task = createTask(partial);
  saveTask(dir, task);
  return task;
}

export function resolveVaultDir(dir: string): string {
  const tasks = join(dir, 'tasks');
  if (existsSync(tasks)) return tasks;
  return dir;
}
