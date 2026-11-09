# 06 — Decommission old repos and follow-ups

**Prereq:** `05` accepted and production stable for ≥ 2 weeks (owner confirms).

## 1. Move in-flight work from old repos
Open branches in the old repos (angular has ~30, api ~17, ionic ~7) were
imported as `legacy/<repo>/<branch>` and are already rooted under `apps/<repo>/`.
To resume one:
```bash
git switch -c feature/MEM-xxx legacy/memberz-api/feature/MEM-xxx
git rebase master        # replays onto the monorepo; the move itself is already in the history
git push -u origin feature/MEM-xxx
```
Branches created or updated in the old repos **after** the import must be
re-imported (`02` "Re-running") or recreated by cherry-picking with
`git format-patch` / `git am --directory=apps/<repo>`.
After the team has promoted what they need, prune the rest:
`git push origin --delete legacy/<repo>/<branch>` (only with owner approval).

## 2. Archive the old repos
- Bitbucket: set each old repo's **Repository settings → Repository details → description** to "Moved to matrixdesigns/memberz" and restrict write access (or enable the archive/“read-only” option if the workspace plan has it). Do not delete for ≥ 6 months.
- Update the GitHub mirrors (`fadugyamfi/memberz-app`, `memberz-api`, `memberz-ionic`) README the same way, or point a mirror at the monorepo if wanted.
- Developers: `git remote set-url origin https://…/memberz.git` is **not** enough — clone the monorepo fresh; old checkouts have unrelated history.

## 3. Delete obsolete deploy tooling (one PR in the monorepo)
```bash
git rm apps/memberz-angular/deploy.ps1 apps/memberz-angular/deploy.sh \
       apps/memberz-ionic/deploy.ps1 apps/memberz-api/deploy.sh apps/memberz-api/.cpanel.yml
git rm -r apps/memberz-angular/.github   # only if the owner confirms it is unused
```
Ensure the README documents "deploy = merge to master". Keep a break-glass
manual deploy note in `docs/monorepo/server-notes.md` (the rsync/ssh commands).

## 4. Update references
- `apps/*/AGENTS.md` / `docs/**`: replace "repo" wording with the monorepo paths; the Angular `AGENTS.md` still says the Angular repo is "a pure frontend… separate Laravel backend" — add "(in `apps/memberz-api` in this monorepo)".
- Any CI/webhooks (Slack alerts, Scribe doc publishing from `deploy.sh`'s `scribe:generate`): re-add `php artisan scribe:generate` to the API deploy step in `04` if it is still wanted.

## 5. Follow-ups (separate efforts — do not start without owner sign-off)
1. **Align Angular versions** (admin 20 vs Ionic 21; both are Angular, so shared models/services are possible once aligned). Upgrade admin to 21 or pin Ionic back — pick one.
2. **Shared library `libs/shared-models`** (API models like `AppModel` subclasses, API resource service base, interfaces) consumed by both frontends via TS path mappings. Only worth it after (1). Pipeline then adds `libs/**` to both frontend `includePaths`.
3. **Root workspace (npm workspaces or Nx at root)** once (1) is done, to share one `node_modules` and enable `nx affected`.
4. **API contract sync**: generate TS interfaces from the Laravel API (Scribe OpenAPI output already exists via `scribe:generate`) so API changes update frontend types in one commit.
5. **`laravel-api-base`**: stays standalone. If it ever needs simultaneous changes with the API, use a Composer `path`/`vcs` repository during development, not a merge into the monorepo.
6. **Capacitor/native releases** (Android folder in Ionic): a *manual* pipeline (`custom:`) for Play Store builds; unrelated to the web deploy.
7. **Secrets hygiene**: committed sandbox keys in Angular `environment*.ts` and the test `APP_KEY` in `.env.pipelines` are acceptable today; move live keys to pipeline variables if any are ever real.

## Acceptance
- [ ] Old repos read-only with a pointer to the monorepo
- [ ] Obsolete deploy scripts removed; README documents the single deploy path
- [ ] No docs reference `d:\memberz-*` or old repo URLs as the source of truth
- [ ] Team has cloned the monorepo and moved their in-flight branches
