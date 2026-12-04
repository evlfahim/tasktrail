# TaskTrail

Local-first task trail: every task links to evidence, owner, due date and stale status, and always ends in exactly one next action.

## Layout
- `core/` — framework-free TypeScript domain library (zero runtime deps)
- `cli/` — CLI (node:util/readline)
- `web/` — local web dashboard (Vite/React)
- `tests/` — Vitest suite

## Commands
- `npm install`
- `npm test` — run tests
- `npm run build` — compile TypeScript to `dist/`
- `npm run typecheck` — typecheck
- `npm run cli` — run the CLI from source build

## CLI
`tasktrail <add|list|show|next|done|cancel|reopen|stale|export|import>` — every command prints the single next action.
- `tasktrail add "<title>" --next "<action>" [--owner X] [--due YYYY-MM-DD] [--project X] [--waiting-on X] [--vault dir]`
- `tasktrail list [--status open] [--owner X] [--vault dir]`
- `tasktrail show <id|title-query> [--vault dir]`
- `tasktrail next [--vault dir]`
- `tasktrail done <id|title> --evidence "file:path"|"url:..."|"note:..." [--vault dir]` — closure requires evidence
- `tasktrail cancel <id|title> --reason "..." [--vault dir]` — closure requires a recorded decision
- `tasktrail reopen <id|title> [--vault dir]`
- `tasktrail export <file.json> [--vault dir]` — writes a versioned JSON snapshot of the vault
- `tasktrail import <file.json> [--overwrite] [--vault dir]` — imports tasks (skips duplicates/invalid entries unless --overwrite)
- `tasktrail evidence <id|title> "<kind>:<ref>" [--vault dir]` — add evidence (file/url/note)
- `tasktrail owner <id|title> <owner> [--vault dir]` — set owner
- `tasktrail stale [--stale-days N] [--vault dir]` — lists open tasks that are overdue, untouched for N days (default 7), or waiting on an owner

Vault defaults to `./tasks` or `$TASKTRAIL_VAULT`.

## Web dashboard

```bash
npm run web   # builds core + web, serves on http://127.0.0.1:4173
```

Shows a board of tasks (status pills, owner, due date, project, stale badges, evidence), filters by status/owner/project/stale, due-date/stale/title sorting, color-coded stale badges (overdue/untouched/waiting) and a one-next-action hero panel. API: `/api/tasks`, `/api/next`, `/api/stale`, `POST /api/tasks/:id/evidence`, `POST /api/tasks/:id/owner`. `POST /api/tasks/:id/evidence` accepts either `{"kind":"file|url|note","ref":"..."}` or `{"ref":"<kind>:<ref>"}` (e.g. `{"ref":"url:https://..."}`). `POST /api/tasks/:id/owner` accepts `{"owner":"name"}` (non-empty). Cards have inline owner/evidence editors. Vault defaults to `./tasks` (override with `VAULT_DIR`).

## Obsidian plugin

The core is a framework-free package (`core/`) that the Obsidian plugin bundles.

### Build
```bash
npm run plugin:build   # bundles plugin/src/main.ts -> plugin/main.js (esbuild, obsidian external)
```

### Install
Copy `plugin/main.js`, `plugin/manifest.json` and `plugin/styles.css` into your vault's
`.obsidian/plugins/tasktrail/` folder, then enable "TaskTrail" in Settings → Community plugins.

### Usage
- Command palette: **TaskTrail: Next action** (or ribbon icon) — shows the single next action as a notice.
- Sidebar view "TaskTrail" — hero panel with the next action plus the open-task list with stale badges.
- Tasks are read from the vault's `tasks/` folder (same layout as the CLI/web).

## Sample vault

The repo ships a sample vault in `tasks/` with three open tasks (one overdue, one due soon, one without a due date):

```bash
npm run cli -- list
npm run cli -- next
npm run cli -- stale
```

Expected: `next` prints the single next action (e.g. "Approve or request changes" for the overdue PR review), and `stale` flags the overdue task. To try the web UI against the same vault: `npm run web`, then open http://127.0.0.1:4173.

To use your own vault, point the CLI/web/plugin at a vault root or a tasks folder (`--vault <dir>`, `TASKTRAIL_VAULT`, or `VAULT_DIR`). If the given directory contains a `tasks/` subfolder, that subfolder is used as the task folder; otherwise the directory itself is used. Each note is a markdown file with YAML frontmatter:

```markdown
---
id: task-...
title: Review PR #42
status: open
owner: bob
due: 2026-11-01
project: launch
next: Approve or request changes
created: 2026-12-04
updated: 2026-12-04
---
```

Evidence is recorded via `tasktrail done <id> --evidence "file:path"` or `tasktrail evidence <id> "url:..."`; evidence links live in the note body / frontmatter and are shown on the web card.

## Obsidian plugin install (summary)

1. `npm run plugin:build`
2. Copy `plugin/main.js`, `plugin/manifest.json`, `plugin/styles.css` into `<vault>/.obsidian/plugins/tasktrail/`
3. Enable "TaskTrail" in Settings → Community plugins
4. Use the ribbon icon / command palette ("TaskTrail: Next action") or the TaskTrail sidebar view

The vault's `tasks/` folder is the source of truth; no build step is required at runtime.
