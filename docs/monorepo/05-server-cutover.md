# 05 — Server (RunCloud / DigitalOcean) cutover

**Prereq:** `04` accepted. Needs RunCloud dashboard + SSH access to the droplet
(user `runcloud`). **This task changes production — get explicit owner go-ahead
before §4 and do it at low-traffic time.**

**Goal:** Production frontends and API are deployed from the monorepo pipeline,
with a verified rollback.

## Design
- **Frontends** (`app.memberz.org`, `m.memberz.org`): static files only. The
  server no longer needs a git clone; the pipeline uploads a tarball and swaps
  `live/` ↔ `live-bak/` (same scheme as today's `deploy.ps1`). RunCloud's web
  root for each app is repointed to `<webapp>/live`.
- **API** (`api.memberz.org`): pipeline rsyncs the built app (with `vendor/`)
  into the existing webapp directory, preserving `.env`, `storage/`,
  `bootstrap/cache/`. No git on the server, no composer on the 1 GB droplet.
  This keeps the API's working directory, `.env`, and storage where they are
  today, which avoids the risky "re-clone repo into a new path" migration.

## 1. Discover facts (read-only) — record them in `docs/monorepo/server-notes.md`
```bash
ssh runcloud@<host> 'ls -la ~/webapps; for d in ~/webapps/*; do echo "== $d"; ls -a $d | head -30; done'
ssh runcloud@<host> 'php -v; df -h /; free -m'
```
Record, per webapp: directory name, which RunCloud domain it serves, current
**public/web root** setting (RunCloud → Web Application → Settings), whether it
is a git clone (`.git` present), PHP version for the API, and whether a
`live/` dir exists for the admin app. Fill `ADMIN_WEBAPP_DIR`, `IONIC_WEBAPP_DIR`,
`API_WEBAPP_DIR` in `04` §1 from this. The existing Ionic deploy unzips
straight into the webapp root (no `live/`), so the first switch there changes
the web root — see §3.

## 2. Backup (before anything changes)
```bash
ssh runcloud@<host> 'cd ~/webapps && tar -czf ~/pre-monorepo-$(date +%F).tgz --exclude=node_modules --exclude=vendor memberz-angular memberz-ionic <api-webapp>'
scp runcloud@<host>:~/pre-monorepo-*.tgz /d/memberz-backup/
```
Also dump the DB (RunCloud → Database → backup, or `mysqldump`) — migrations
run on the first API deploy.

## 3. Prepare the server (no downtime yet)
- Admin: confirm `~/webapps/memberz-angular/live` is the current web root. Nothing to change.
- Ionic: `mkdir ~/webapps/memberz-ionic/live && cp -a <current built files> live/` then change the RunCloud web root to `/live`. Verify `https://m.memberz.org` still serves.
- API: ensure the `runcloud` user can write the webapp dir (rsync target) and that `.env` and `storage/` exist there. Remove the now-unused git-pull assumption: leave the `.git` dir alone for now (it is the rollback path).
- Disable RunCloud **Auto-Deploy** / any Git webhook on all three apps so nothing pulls the old repos mid-cutover.

## 4. Cutover
1. Freeze pushes to the three old repos (announce).
2. Re-run the import if anything landed since `02` (see `02` "Re-running"), merge to monorepo `master`.
3. Merge the `04` pipeline PR to `master`. It will detect changes and deploy only affected apps. To force first deploys of all three, push a trivial change in each app (e.g. a comment in `apps/<x>/README` or use "Run pipeline" on `master` with the custom pipeline if you added one) — remember changeset conditions skip untouched apps.
4. Watch each pipeline step; for the API, tail logs: `ssh runcloud@<host> 'tail -f ~/logs/…'` (path per RunCloud) and hit `GET /api/…` health endpoint.
5. Smoke test (owner or QA): login on app + Ionic PWA, load members list, send a test SMS/email only if that is safe in prod, open a printed membership card, run one report; confirm queued jobs process (`php artisan queue:restart` ran).

## 5. Rollback
- **Admin / Ionic:** `ssh runcloud@<host> 'cd <webapp> && rm -rf live.bad && mv live live.bad && mv live-bak live'` — instant.
- **API:** restore from the §2 backup tarball (code only; `.env`/`storage` were never modified), or redeploy the previous good commit by re-running the previous pipeline in Bitbucket. If a migration ran that must be reverted, `php artisan migrate:rollback --step=N` per the diff of `apps/memberz-api/database/migrations` — decide with the owner, DB restore is the fallback.
- Re-enable Auto-Deploy on the old repos' RunCloud apps if full revert is needed (they are untouched).

## 6. Post-cutover
- Leave the old repos read-only (see `06`) for at least 2 weeks.
- Delete `live-bak` only after a full week of stable use.
- Remove the deprecated `.git` clone state in the API webapp after the 2 weeks (optional).

## Acceptance
- [ ] `server-notes.md` committed (no secrets in it)
- [ ] Backups taken and copied off the server
- [ ] A push touching only `apps/memberz-angular/**` deploys only the admin app; likewise ionic and api
- [ ] Production smoke test passed; rollback commands rehearsed on the admin app (swap to `live-bak` and back)
- [ ] Old-repo Auto-Deploy disabled; pipeline is the only deploy path
