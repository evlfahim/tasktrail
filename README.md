# TaskTrail

**A local-first task trail that links every task to its evidence, owner, due date and stale status — and always ends in exactly one next action.**

![TaskTrail dashboard](docs/screenshots/desktop.png)

A todo list ends in "done". TaskTrail ends in a next action.

## Why TaskTrail?

| Alternative | What it does | What it misses |
|---|---|---|
| Plain todo lists | Track open/done | No evidence, owner, due date or stale status; ends in "done", not a next action |
| Obsidian task plugins | Track status | No evidence links or ownership |
| Transcript/file-scan journal tools | Log work | Don't close tasks |
| Cloud task apps | Sync tasks | Lock your ledger in a service |

TaskTrail is local-first: markdown task notes in your vault are the single source of truth — no accounts, no cloud.

## Features

- Markdown task notes as the single source of truth (local-first, no accounts)
- Each task carries: owner, due date, evidence links (files/URLs/notes), status, and exactly one next action
- Automatic stale detection (overdue, untouched-for-N-days, waiting-on-owner)
- CLI: `add` / `list` / `show` / `next` / `done` / `cancel` / `reopen` / `stale` / `export` / `import` / `evidence` / `owner` — every command prints the single next action
- Local web dashboard (localhost) with board, filters by owner/project/stale, and a one-next-action hero panel
- Closure requires evidence or a recorded cancellation/merge decision
- JSON export/import and Obsidian-compatible task folder layout
- Framework-free core package, ready to wrap as an Obsidian plugin

## Install & run

```bash
npm install
npm test          # run the test suite
npm run build     # compile TypeScript to dist/
npm run cli -- list
```

### CLI

```bash
npm run cli -- add "Review PR #42" --next "Approve or request changes" --owner bob --due 2026-12-10
npm run cli -- list
npm run cli -- next
npm run cli -- stale
npm run cli -- done <id|title> --evidence "file:path"
npm run cli -- export tasks.json
```

Vault defaults to `./tasks` or `$TASKTRAIL_VAULT`. If the given directory contains a `tasks/` subfolder, that subfolder is used as the task folder; otherwise the directory itself is used.

### Web dashboard

```bash
npm run web   # builds core + web, serves on http://127.0.0.1:4173
```

![TaskTrail mobile](docs/screenshots/mobile.png)

Shows a board of tasks (status pills, owner, due date, project, stale badges, evidence), filters by status/owner/project/stale, due-date/stale/title sorting, color-coded stale badges and a one-next-action hero panel. API: `/api/tasks`, `/api/next`, `/api/stale`, `POST /api/tasks/:id/evidence`, `POST /api/tasks/:id/owner`.

## Obsidian plugin

The core is a framework-free package (`core/`) that the Obsidian plugin bundles.

```bash
npm run plugin:build   # bundles plugin/src/main.ts -> plugin/main.js (esbuild, obsidian external)
```

Install: copy `plugin/main.js`, `plugin/manifest.json` and `plugin/styles.css` into your vault's `.obsidian/plugins/tasktrail/` folder, then enable "TaskTrail" in Settings → Community plugins.

- Command palette: **TaskTrail: Next action** (or ribbon icon) — shows the single next action as a notice
- Sidebar view "TaskTrail" — hero panel with the next action plus the open-task list with stale badges
- Tasks are read from the vault's `tasks/` folder (same layout as the CLI/web); no build step required at runtime

## Sample vault

The repo ships a sample vault in `tasks/` with three open tasks (one overdue, one due soon, one without a due date):

```bash
npm run cli -- list
npm run cli -- next
npm run cli -- stale
```

## Layout

- `core/` — framework-free TypeScript domain library (zero runtime deps)
- `cli/` — CLI (node:util/readline)
- `web/` — local web dashboard (Vite/React)
- `plugin/` — Obsidian plugin skeleton
- `tests/` — Vitest suite

## License

MIT
