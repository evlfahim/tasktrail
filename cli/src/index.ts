#!/usr/bin/env node
import { addTask, listTasks, findTask, saveTask, doneTask, cancelTask, reopenTask, staleTasks, staleReasons, exportVaultToFile, importVault, addEvidence, setOwner, resolveVaultDir, Task } from '../../core/src/index.js';

function parseArgs(argv: string[]): { cmd: string; args: string[]; flags: Record<string, string> } {
  const args: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { flags[key] = next; i++; }
      else flags[key] = 'true';
    } else args.push(a);
  }
  return { cmd: args.shift() ?? '', args, flags };
}

function vaultDir(flags: Record<string, string>): string {
  return resolveVaultDir(flags.vault ?? process.env.TASKTRAIL_VAULT ?? './tasks');
}

function fmtTask(t: Task): string {
  const bits = [`[${t.status}] ${t.title}`];
  if (t.owner) bits.push(`owner:${t.owner}`);
  if (t.due) bits.push(`due:${t.due}`);
  if (t.project) bits.push(`project:${t.project}`);
  if (t.waitingOn) bits.push(`waiting-on:${t.waitingOn}`);
  return bits.join('  ');
}

function nextActionLine(t: Task | null): string {
  return t ? `Next action: ${t.next}` : 'Next action: (no tasks — add one with: tasktrail add "<title>" --next "<action>")';
}

export function run(argv: string[], out: (s: string) => void = console.log): number {
  const { cmd, args, flags } = parseArgs(argv);
  const dir = vaultDir(flags);
  try {
    switch (cmd) {
      case 'add': {
        const title = args.join(' ').trim();
        if (!title) { out('Usage: tasktrail add "<title>" --next "<action>" [--owner X] [--due YYYY-MM-DD] [--project X] [--waiting-on X]'); return 1; }
        const next = flags.next;
        if (!next) { out('Error: --next "<action>" is required'); return 1; }
        const t = addTask(dir, { title, next, owner: flags.owner, due: flags.due, project: flags.project, waitingOn: flags['waiting-on'] });
        out(`Added: ${fmtTask(t)}`);
        out(nextActionLine(t));
        return 0;
      }
      case 'list': {
        const tasks = listTasks(dir);
        const status = flags.status;
        const owner = flags.owner;
        const filtered = tasks.filter(t => (!status || t.status === status) && (!owner || t.owner === owner));
        if (filtered.length === 0) out('(no tasks)');
        for (const t of filtered) out(fmtTask(t));
        const open = filtered.filter(t => t.status === 'open');
        out(nextActionLine(open[0] ?? null));
        return 0;
      }
      case 'show': {
        const q = args.join(' ').trim();
        if (!q) { out('Usage: tasktrail show <id|title-query>'); return 1; }
        const t = findTask(dir, q);
        if (!t) { out(`No task found matching "${q}"`); return 1; }
        out(fmtTask(t));
        if (t.evidence.length) { out('Evidence:'); for (const e of t.evidence) out(`  - ${e.kind}: ${e.ref}`); }
        if (t.body) out(`\n${t.body}`);
        out(nextActionLine(t));
        return 0;
      }
      case 'done': {
        const q = args.join(' ').trim();
        if (!q) { out('Usage: tasktrail done <id|title> [--evidence "file:path"|"url:..."|"note:..."]'); return 1; }
        try {
          const t = doneTask(dir, q, { evidence: flags.evidence });
          out(`Done: ${fmtTask(t)}`);
          out(nextActionLine(t));
          return 0;
        } catch (e) { out(`Error: ${e instanceof Error ? e.message : String(e)}`); return 1; }
      }
      case 'cancel': {
        const q = args.join(' ').trim();
        if (!q) { out('Usage: tasktrail cancel <id|title> --reason "..."'); return 1; }
        const reason = flags.reason;
        if (!reason) { out('Error: --reason "..." is required'); return 1; }
        try {
          const t = cancelTask(dir, q, reason);
          out(`Cancelled: ${fmtTask(t)} (${t.cancelReason})`);
          out(nextActionLine(t));
          return 0;
        } catch (e) { out(`Error: ${e instanceof Error ? e.message : String(e)}`); return 1; }
      }
      case 'reopen': {
        const q = args.join(' ').trim();
        if (!q) { out('Usage: tasktrail reopen <id|title>'); return 1; }
        try {
          const t = reopenTask(dir, q);
          out(`Reopened: ${fmtTask(t)}`);
          out(nextActionLine(t));
          return 0;
        } catch (e) { out(`Error: ${e instanceof Error ? e.message : String(e)}`); return 1; }
      }
      case 'stale': {
        const tasks = listTasks(dir);
        const stale = staleTasks(tasks, { staleDays: flags['stale-days'] ? Number(flags['stale-days']) : undefined });
        if (stale.length === 0) { out('(no stale tasks)'); out(nextActionLine(null)); return 0; }
        for (const { task, reasons } of stale) out(`${fmtTask(task)}  [${reasons.join('; ')}]`);
        const open = tasks.filter(t => t.status === 'open');
        out(nextActionLine(open[0] ?? null));
        return 0;
      }
      case 'export': {
        const file = args[0] ?? flags.out;
        if (!file) { out('Usage: tasktrail export <file.json>'); return 1; }
        exportVaultToFile(dir, file);
        out(`Exported ${listTasks(dir).length} tasks to ${file}`);
        out(nextActionLine(listTasks(dir).filter(t => t.status === 'open')[0] ?? null));
        return 0;
      }
      case 'import': {
        const file = args[0] ?? flags.in;
        if (!file) { out('Usage: tasktrail import <file.json> [--overwrite]'); return 1; }
        const r = importVault(dir, file, { overwrite: flags.overwrite === 'true' || flags.overwrite === '1' });
        out(`Imported ${r.imported} tasks (${r.skipped} skipped)`);
        out(nextActionLine(listTasks(dir).filter(t => t.status === 'open')[0] ?? null));
        return 0;
      }
      case 'evidence': {
        const q = args[0];
        const ref = args.slice(1).join(' ').trim();
        if (!q || !ref) { out('Usage: tasktrail evidence <id|title> "<kind>:<ref>"'); return 1; }
        try {
          const t = addEvidence(dir, q, ref);
          out(`Evidence added: ${ref}`);
          out(fmtTask(t));
          out(nextActionLine(t));
          return 0;
        } catch (e) { out(`Error: ${e instanceof Error ? e.message : String(e)}`); return 1; }
      }
      case 'owner': {
        const q = args[0];
        const owner = args.slice(1).join(' ').trim();
        if (!q || !owner) { out('Usage: tasktrail owner <id|title> <owner>'); return 1; }
        try {
          const t = setOwner(dir, q, owner);
          out(`Owner set: ${t.owner}`);
          out(fmtTask(t));
          out(nextActionLine(t));
          return 0;
        } catch (e) { out(`Error: ${e instanceof Error ? e.message : String(e)}`); return 1; }
      }
      case 'next': {
        const tasks = listTasks(dir).filter(t => t.status === 'open');
        const t = tasks[0] ?? null;
        if (!t) { out(nextActionLine(null)); return 0; }
        out(fmtTask(t));
        out(nextActionLine(t));
        return 0;
      }
      default:
        out('Usage: tasktrail <add|list|show|next|done|cancel|reopen|stale|export|import|evidence|owner> [args] [--vault dir]');
        return 1;
    }
  } catch (err) {
    out(`Error: ${err instanceof Error ? err.message : String(err)}`);
    return 1;
  }
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) process.exit(run(process.argv.slice(2)));
