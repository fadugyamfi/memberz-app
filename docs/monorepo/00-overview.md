# Monorepo Migration (Bitbucket) — Overview

**Goal:** Move `memberz-angular` (admin portal), `memberz-api` (Laravel) and
`memberz-ionic` (Ionic/Capacitor) into one Bitbucket repository, keeping full
git history, with per-app path-filtered Bitbucket Pipelines deploying to the
existing DigitalOcean (1 GB) / RunCloud droplet.

## Decisions (made — don't re-litigate without the owner)

| Topic | Decision | Why |
|---|---|---|
| Monorepo name | New Bitbucket repo `matrixdesigns/memberz` (local `d:\memberz`) | Existing repos stay untouched as a rollback until cutover is verified |
| Layout | `apps/memberz-angular`, `apps/memberz-api`, `apps/memberz-ionic` | Keeps current names so existing docs / AGENTS.md references stay valid |
| History | `git filter-repo --to-subdirectory-filter` on fresh bare clones, then `git merge --allow-unrelated-histories` | Preserves every commit/author/date; the subtree SHA equals the original root tree (provable) |
| Branches/tags | Imported as `legacy/<repo>/*`; tags prefixed `<repo>-` | All three repos have `master`, `dev`, `feature/MEM-*` — prefixes avoid collisions |
| `laravel-api-base` | **Stays a separate repo** | It is a published Composer package (`fadugyamfi/laravel-api-base ^0.9.6`) meant for reuse; vendoring it would break its release flow |
| Tooling | **No root-level Nx/workspace yet.** Each app keeps its own `package.json` / `composer.json` / lockfile. Nx stays inside `apps/memberz-angular` | Admin is Angular 20 (Nx 21.2), Ionic is Angular 21 — a shared `node_modules` isn't possible today |
| Shared `libs/` | Deferred | Needs Angular version alignment first (see `06`) |
| CI build | Frontends are built **in Bitbucket Pipelines**; only static files are shipped | Droplet has 1 GB RAM; it can't run `ng build` |
| Deployed branch | `master` (not `main`) | Existing branch name in all repos |

## Task order

Each file is a self-contained hand-off ending in acceptance checks that must
pass before starting the next.

1. [01-preflight.md](01-preflight.md) — freeze, push everything, backups, secrets scan, install tools, create the empty repo.
2. [02-import-with-history.md](02-import-with-history.md) — run `scripts/import-repos.sh` (history-preserving copy, no hand editing), verify, push.
3. [03-repo-hygiene.md](03-repo-hygiene.md) — root `.gitignore`/`.gitattributes`, fix root-anchored ignore rules broken by the move, root README/AGENTS, confirm each app still builds.
4. [04-bitbucket-pipelines.md](04-bitbucket-pipelines.md) — `bitbucket-pipelines.yml` with changeset conditions, repo variables, SSH keys.
5. [05-server-cutover.md](05-server-cutover.md) — RunCloud/droplet changes and the live cutover with rollback.
6. [06-decommission-and-followups.md](06-decommission-and-followups.md) — archive old repos, update docs/scripts, optional shared libs.

## Rules for agents executing these tasks

- **Never hand-edit files to "move" them.** Moves happen only through
  `git filter-repo` (history import) or `git mv` (any later reshuffle). Don't
  copy content through an editor.
- Never rewrite history of, or force-push to, the existing three repos. All
  rewriting happens on throwaway bare clones in the scratch dir.
- Windows host: run the scripts with **Git Bash** (`bash`), not PowerShell.
  Bash paths are `/d/...`.
- If an acceptance check fails, stop and report instead of improvising.

## Known facts about the current state (verified 2026-11-06)

| Repo | Local path | Bitbucket | Commits | Notes |
|---|---|---|---|---|
| memberz-angular | `d:\memberz-angular` | `matrixdesigns/memberz-angular` | 698 | Nx workspace at repo root; ~1.7k tracked files; Angular 20.3; extra GitHub remote `icewa` |
| memberz-api | `d:\memberz-api` | `matrixdesigns/memberz-api` | 670 | Laravel 11; `.env` **not** tracked (only `.env.example/.pipelines/.testing`); `deploy.sh` runs `git pull` on the server; stale `.cpanel.yml` |
| memberz-ionic | `d:\memberz-ionic` | `matrixdesigns/memberz-ionic` | 48 | Angular 21 + Capacitor 8; `docs/` untracked; deploys by zip + ssh unzip |
| laravel-api-base | `d:\laravel-api-base` | GitHub only | 60 | Out of scope (stays separate) |

Current deploys (replaced in `04`/`05`):
- `memberz-angular/deploy.ps1` — build locally, `pscp` zip, ssh swap `live`/`live-bak` in `~/webapps/memberz-angular`.
- `memberz-ionic/deploy.ps1` — zip `www/browser`, unzip into `~/webapps/memberz-ionic`.
- `memberz-api/deploy.sh` — `git pull`, composer, artisan on the server.
- `memberz-angular/bitbucket-pipelines.yml.bak` — old unused pipeline (node 22, `npm install --legacy-peer-deps`, `npm run build-prod`).
