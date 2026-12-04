# Changelog

## 0.1.0

Initial release.

- Markdown task notes as the single source of truth (local-first, no accounts)
- Task model: owner, due date, evidence links (files/URLs/notes), status, exactly one next action
- Automatic stale detection: overdue, untouched-for-N-days, waiting-on-owner
- CLI: add / list / show / next / done / cancel / reopen / stale / export / import / evidence / owner — every command prints the single next action
- Closure requires evidence or a recorded cancellation/merge decision
- JSON export/import with duplicate-skip and round-trip support
- Local web dashboard (localhost): board, filters by owner/project/stale, one-next-action hero panel, stale badges, due-date sorting
- Obsidian plugin skeleton (manifest.json, main.js, styles.css) wrapping the framework-free core
