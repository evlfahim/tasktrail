# TaskTrail

> TaskTrail is a local-first task trail that links every task to its evidence, owner, due date and stale status, and always ends in exactly one next action — so a todo list becomes a verifiable trail instead of a pile of checkboxes.

Task: TaskTrail: local-first task trail that links task, evidence, owner, due date and stale status; better than todo lists by ending in one next action #productivity #obsidian #web _(idea from Jarvis)_

## Why it is better than what exists
- Plain todo lists that end in 'done' instead of a next action
- Obsidian task plugins that track status but not evidence or ownership
- Transcript/file-scan journal tools that log work but don't close tasks
- Cloud task apps that lock your ledger in a service

## Features
- Markdown task notes as the single source of truth (local-first, no accounts)
- Each task carries: owner, due date, evidence links (files/URLs/notes), status, and exactly one next action
- Automatic stale detection (overdue, untouched-for-N-days, waiting-on-owner)
- CLI: add / list / next / done / stale / show — every command prints the single next action
- Local web dashboard (localhost) with board, filters by owner/project/stale, and a 'one next action' hero panel
- Closure requires evidence or a recorded cancellation/merge decision
- JSON export/import and Obsidian-compatible task folder layout
- Core logic in a framework-free package so it can be wrapped as an Obsidian plugin

## Stack
TypeScript + Node (core library, zero runtime deps) + Vite/React local web UI + Vitest; CLI via node:util/readline, no paid services

## Becoming a plugin
Wrap the core package as an Obsidian plugin: main.js imports the compiled core, registers a 'TaskTrail: Next action' command and a sidebar view rendering the same board; vault task folder stays the source of truth, no build step required at runtime

## Steps
- [x] 1. Init project: npm init, TypeScript, Vitest, folder layout (core/, cli/, web/), npm test green
- [x] 2. Implement core domain model (Task, Evidence, Status) and markdown parser/serializer with tests
- [x] 3. Implement CLI commands add/list/show/next with tests
- [x] 4. Implement done/cancel/reopen with evidence-or-decision requirement and tests
- [x] 5. Implement stale detection (overdue, stale-days, waiting-on-owner) with tests
- [x] 6. Implement JSON export/import and round-trip test
- [x] 7. Build local web dashboard (localhost server + Vite/React) showing board, filters, and one-next-action hero
- [x] 8. Wire web UI to core via a tiny local API; verify list/filter/next in browser
- [x] 9. Add evidence linking (file paths/URLs) and owner assignment to CLI and web
- [x] 10. Add stale badges and due-date sorting to web UI; verify with sample vault
- [x] 11. Package core as a plugin-ready module; add Obsidian plugin skeleton (manifest.json, main.js, styles.css)
- [x] 12. Write README: how to run CLI/web, how to install as Obsidian plugin, sample vault
- [x] 13. Unify evidence POST contract (accept {kind,ref} or document {ref}) and align README/API docs
- [x] 14. Make --vault/VAULT_DIR resolve a vault root by finding the tasks/ subfolder (or document clearly)
- [x] 15. Make show exit non-zero on missing task like other commands
- [x] 16. Validate non-empty owner in web POST /api/tasks/:id/owner
