# 03 — Repo hygiene after the import

**Prereq:** `02` accepted. Work in `d:\memberz` on a branch
`chore/monorepo-setup`, merge via PR to `master`.

**Goal:** Root-level files exist, docs live at the root, and each app still
builds from its new folder.

Use **`git mv`** for every relocation below (keeps rename history). Do not
copy-paste file contents.

## 1. Relocate docs to the root
`docs/tasks/*` plans span api + angular, and `docs/monorepo` is repo-wide, so
they belong at the root, not inside one app.

```bash
cd /d/memberz
git mv apps/memberz-angular/docs docs
mkdir -p docs/ionic
git mv apps/memberz-ionic/docs/ionic-9-migration-plan.md docs/ionic/
```
Then fix links: in `docs/tasks/**` the text refers to `memberz-api/AGENTS.md` and
`memberz-angular/AGENTS.md`; update those to `apps/memberz-api/AGENTS.md` etc.
(small `sed -i` over `docs/` is fine — that's editing text references, not
moving files). Update the `docs/monorepo` scripts' default paths if needed.

## 2. Root files
Create at the repo root (new files — write them, nothing to move):

- **`.gitattributes`**
  ```
  * text=auto
  *.sh  text eol=lf
  *.ps1 text eol=crlf
  ```
  Do **not** run `git add --renormalize` — it would rewrite thousands of lines
  and wreck blame.
- **`.gitignore`** — minimal: `.idea/`, `.DS_Store`, `Thumbs.db`, `*.log`. Each app keeps its own `.gitignore`;
  patterns starting with `/` in those files anchor to *that app folder*, so
  they still work (`/dist`, `/node_modules`, `/vendor` etc.). Verify, don't
  assume:
  ```bash
  git check-ignore -v apps/memberz-angular/dist apps/memberz-angular/node_modules apps/memberz-ionic/www apps/memberz-ionic/node_modules apps/memberz-api/vendor apps/memberz-api/.env
  ```
  Every path must report a matching rule.
- **`README.md`** — one screen: what each app is, folder map, how to run each
  (`cd apps/<app>` + its start command), link to `docs/monorepo/00-overview.md`
  and to the pipeline/deploy doc.
- **`AGENTS.md`** + **`CLAUDE.md`** at root — short: "monorepo; each app has its
  own AGENTS.md — read the one for the app you're touching; cross-app tasks live
  in `docs/tasks/`". `CLAUDE.md` should contain just `@AGENTS.md`, matching the
  pattern in `apps/memberz-angular/CLAUDE.md`. Add a line to each app's AGENTS.md
  stating its path (`apps/<name>`) and that all commands run from that folder.
  Do not duplicate the app-level content.

## 3. Per-app tooling that assumed "repo root"
Things that moved from repo root to `apps/<name>/` and are now **inert** or
**wrong** at the new location. Handle each:

| Item | Action |
|---|---|
| `apps/memberz-angular/.vscode`, `apps/memberz-api/.vscode`, `apps/memberz-ionic/.vscode` | Keep; open the app folder as a VS Code workspace, or add a root `memberz.code-workspace` listing the three folders |
| `apps/memberz-angular/.github/appmod/**` | GitHub-only artefact, inert on Bitbucket — leave, note in cleanup (`06`) |
| `apps/memberz-angular/bitbucket-pipelines.yml.bak` | `git mv` to `docs/monorepo/legacy/` for reference; real pipeline is created in `04` |
| `apps/*/deploy.ps1`, `apps/*/deploy.sh`, `apps/memberz-api/.cpanel.yml` | **Leave in place until `05` is verified**, then delete in `06` |
| `apps/memberz-angular/build-output.txt` | Tracked build log; `git rm` it |
| `apps/memberz-angular/package.json` script `build-slydepay`, `projects/slydepay-angular` | Unchanged; dormant |

## 4. Confirm every app builds from its new folder
Run each and record the **exact** install/build commands and flags that worked
— `04` depends on them. Ignore the pre-existing Sass `@import` warnings.

```bash
# Admin portal (Angular 20 + Nx). Old pipeline used node 22 + --legacy-peer-deps
cd /d/memberz/apps/memberz-angular
npm ci --legacy-peer-deps            # fall back to `npm install --legacy-peer-deps` only if ci fails
npx nx build --skip-nx-cache         # or: npm run build-prod
ls dist/memberz-org                  # note whether output is dist/memberz-org or dist/memberz-org/browser

# Ionic (Angular 21 + Capacitor)
cd /d/memberz/apps/memberz-ionic
npm ci                               # add --legacy-peer-deps if needed
npm run build-prod
ls www/browser                       # existing deploy.ps1 zips www/browser/*

# API (Laravel 11)
cd /d/memberz/apps/memberz-api
composer install --prefer-dist --ignore-platform-reqs
php artisan test                     # or vendor/bin/phpunit; note pre-existing failures, don't fix
```
Write the results to `docs/monorepo/build-notes.md` (3 short sections: node
version, install cmd, build cmd, output dir). Do **not** commit `node_modules`,
`dist`, `www`, or `vendor`.

Note: the Angular admin uses `NODE_OPTIONS` default heap; if the build is
OOM-killed locally, record `NODE_OPTIONS=--max-old-space-size=6144`, which `04`
will need on the CI runner.

## 5. Merge
Open a PR `chore/monorepo-setup` → `master` in `matrixdesigns/memberz`, merge,
tag the previous head `monorepo-imported` first so there is a clean pre-hygiene
point to roll back to:
```bash
git tag monorepo-imported master && git push origin monorepo-imported
```

## Acceptance
- [ ] `docs/` is at the repo root; no `apps/*/docs`
- [ ] `git check-ignore -v …` (above) reports a rule for every path
- [ ] Root `README.md`, `AGENTS.md`, `CLAUDE.md`, `.gitattributes`, `.gitignore` exist
- [ ] All three apps install and build from `apps/<name>`; `docs/monorepo/build-notes.md` records the exact commands and output dirs
- [ ] No `node_modules`/`dist`/`www`/`vendor` tracked (`git ls-files | grep -E 'node_modules|/dist/|/vendor/'` is empty)
- [ ] `git log --follow` on a moved doc (`docs/tasks/tag-management/00-overview.md`) still shows its history
