# web/

Local web dashboard for TaskTrail.

- `npm run web:build` — build the React app into `web/dist/`
- `npm run web:serve` — serve the app + JSON API on http://127.0.0.1:4173 (vault: `./tasks`, override with `VAULT_DIR`)
- `npm run web` — build core + web, then serve

API: `/api/tasks`, `/api/next`, `/api/stale`, `/api/health`.
