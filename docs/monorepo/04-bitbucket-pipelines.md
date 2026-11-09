# 04 — Bitbucket Pipelines (path-filtered, build on CI)

**Prereq:** `03` merged; `docs/monorepo/build-notes.md` exists.

**Goal:** On push to `master`, only the app(s) whose files changed are built
and deployed. Frontends are built in the pipeline (droplet has 1 GB RAM) and
shipped as static files. The API is deployed by rsync + remote artisan; no git
or composer-heavy work on the droplet.

> **Deploy pushes go to production.** Do not enable the `master` pipeline
> against the live droplet until `05` says so. Build it first on a branch with
> the deploy steps gated (see "Safe rollout").

## Corrections to the earlier chat advice
- Path filtering syntax is `condition: changesets: includePaths: [...]`, not a bare list.
- Branch is `master`.
- The default `size: 1x` runner (4 GB) is too small for an Angular production build; use `size: 2x` (8 GB) on the frontend steps and set `NODE_OPTIONS=--max-old-space-size=6144`.
- Old deploys swap a `live/` dir with a `live-bak/`; keep that behaviour (instant rollback) instead of overwriting files in place.
- Docs-only pushes match no `includePaths`, so no deploy step runs — intended. If Bitbucket rejects a pipeline where every step is skipped, add a trivial always-run first step (`echo ok`).

## 1. Repository variables (Repository settings → Pipelines → Repository variables)
All **Secured**:

| Variable | Value |
|---|---|
| `DEPLOY_HOST` | droplet IP or `memberz.org` |
| `DEPLOY_USER` | `runcloud` |
| `ADMIN_WEBAPP_DIR` | `/home/runcloud/webapps/memberz-angular` (confirm via RunCloud, see `05` §1) |
| `IONIC_WEBAPP_DIR` | `/home/runcloud/webapps/memberz-ionic` |
| `API_WEBAPP_DIR` | the API webapp root on the droplet (discover in `05` §1) |

Build-time API URLs live in the committed `environment*.ts` files today
(`environment.api.url`). Leave that as-is; don't move to variables in this task.

## 2. SSH key (Repository settings → Pipelines → SSH keys)
1. **Generate keys** in Bitbucket; copy the public key.
2. RunCloud → Server → SSH Keys → add it for system user `runcloud`.
3. Same Bitbucket page → Known hosts → enter the droplet host → **Fetch**.
4. Test from a throwaway pipeline step: `ssh $DEPLOY_USER@$DEPLOY_HOST 'echo ok'`.

Bitbucket injects the key into steps automatically; no key variable needed.

## 3. `bitbucket-pipelines.yml` (repo root)

Fill the `TODO`s from `build-notes.md`.

```yaml
image: node:22   # TODO: match the node version recorded in build-notes.md

definitions:
  caches:
    npm-admin: apps/memberz-angular/node_modules
    npm-ionic: apps/memberz-ionic/node_modules
  steps:
    - step: &deploy-admin
        name: Admin portal - build and deploy
        size: 2x
        caches: [npm-admin]
        script:
          - cd apps/memberz-angular
          - export NODE_OPTIONS=--max-old-space-size=6144
          - npm ci --legacy-peer-deps                      # TODO per build-notes
          - npm run build-prod
          - cd dist/memberz-org                            # TODO: add /browser if build-notes says so
          - tar -czf /tmp/admin.tgz .
          - scp /tmp/admin.tgz $DEPLOY_USER@$DEPLOY_HOST:/tmp/admin.tgz
          - |
            ssh $DEPLOY_USER@$DEPLOY_HOST "set -e
              cd $ADMIN_WEBAPP_DIR
              rm -rf live.new && mkdir live.new
              tar -xzf /tmp/admin.tgz -C live.new && rm /tmp/admin.tgz
              rm -rf live-bak && { [ -d live ] && mv live live-bak || true; }
              mv live.new live"
    - step: &deploy-ionic
        name: Ionic PWA - build and deploy
        size: 2x
        caches: [npm-ionic]
        script:
          - cd apps/memberz-ionic
          - export NODE_OPTIONS=--max-old-space-size=6144
          - npm ci                                         # TODO: --legacy-peer-deps if build-notes says so
          - npm run build-prod
          - cd www/browser
          - tar -czf /tmp/ionic.tgz .
          - scp /tmp/ionic.tgz $DEPLOY_USER@$DEPLOY_HOST:/tmp/ionic.tgz
          - |
            ssh $DEPLOY_USER@$DEPLOY_HOST "set -e
              cd $IONIC_WEBAPP_DIR
              rm -rf live.new && mkdir live.new
              tar -xzf /tmp/ionic.tgz -C live.new && rm /tmp/ionic.tgz
              rm -rf live-bak && { [ -d live ] && mv live live-bak || true; }
              mv live.new live"
    - step: &deploy-api
        name: API - test, package and deploy
        image: composer:2        # TODO: pick a tag matching the droplet's PHP (composer.json says ^8.0)
        script:
          - cd apps/memberz-api
          - composer install --no-dev --prefer-dist -o --ignore-platform-reqs
          - apk add --no-cache rsync openssh-client
          # never touch server-owned state: .env, storage, bootstrap/cache
          - >
            rsync -rlz --delete
            --exclude='.env' --exclude='storage/' --exclude='bootstrap/cache/' --exclude='.git/'
            ./ $DEPLOY_USER@$DEPLOY_HOST:$API_WEBAPP_DIR/
          - |
            ssh $DEPLOY_USER@$DEPLOY_HOST "set -e
              cd $API_WEBAPP_DIR
              php artisan cache:clear
              php artisan migrate --force
              php artisan config:cache && php artisan route:cache
              php artisan storage:link || true
              php artisan queue:restart"

pipelines:
  branches:
    master:
      - parallel:
          - step:
              <<: *deploy-admin
              condition:
                changesets:
                  includePaths:
                    - "apps/memberz-angular/**"
          - step:
              <<: *deploy-ionic
              condition:
                changesets:
                  includePaths:
                    - "apps/memberz-ionic/**"
          - step:
              <<: *deploy-api
              condition:
                changesets:
                  includePaths:
                    - "apps/memberz-api/**"
  pull-requests:
    '**':
      - parallel:
          - step:
              name: Admin portal - build check
              size: 2x
              caches: [npm-admin]
              script:
                - cd apps/memberz-angular
                - export NODE_OPTIONS=--max-old-space-size=6144
                - npm ci --legacy-peer-deps
                - npm run build
              condition:
                changesets:
                  includePaths: ["apps/memberz-angular/**"]
          - step:
              name: Ionic - build check
              size: 2x
              caches: [npm-ionic]
              script:
                - cd apps/memberz-ionic
                - export NODE_OPTIONS=--max-old-space-size=6144
                - npm ci
                - npm run build
              condition:
                changesets:
                  includePaths: ["apps/memberz-ionic/**"]
          - step:
              name: API - tests
              image: composer:2
              script:
                - cd apps/memberz-api
                - composer install --prefer-dist --ignore-platform-reqs
                - cp .env.pipelines .env && php artisan key:generate --force   # test DB may be needed: see .env.pipelines / phpunit.xml
                - vendor/bin/phpunit
              condition:
                changesets:
                  includePaths: ["apps/memberz-api/**"]
```

Notes for the implementer:
- Bitbucket YAML anchors with `<<:` merge are supported; keep the `condition` on the merged step as shown.
- The `composer:2` image is Alpine (`apk`). If a PHP extension needed by `composer install` is missing, the `--ignore-platform-reqs` flag (same as the current `deploy.sh`) covers it for packaging; tests need real extensions, so for the PR test step prefer an image like `php:8.3-cli` + composer, whichever you can make green. If API tests need MySQL, use `services: [mysql]` with `definitions: services:`; if the suite was never green in CI, make the API test step non-blocking and report it rather than fixing tests here.
- The API deploy relies on the server having a PHP matching the code; it never runs composer on the droplet.
- First API rsync with `--delete`: run once with `--dry-run` (add the flag) and read the list before the real run. Confirm `.env`, `storage/`, `bootstrap/cache/` are not on it.
- Shared-code triggers (`libs/**`) are intentionally absent until libs exist.
- Anything touching only `docs/`, root files or other apps triggers nothing.

## 4. Safe rollout
1. Commit the pipeline on a branch `chore/pipelines`. In the PR, only the
   `pull-requests` section runs — confirm all three check steps are green (or
   record documented, pre-existing API test failures).
2. Temporarily add a `branches: chore/pipelines:` copy of the three deploy steps
   with `DEPLOY_HOST` pointed at a **non-production target** (a scratch RunCloud
   webapp, or `echo` the ssh/scp commands) to exercise the scripts. Remove it
   before merging.
3. Merge to `master` only as part of `05` §4.

## Acceptance
- [ ] PR pipeline runs only the steps matching changed paths (test: PR touching only `docs/` runs nothing; touching one `apps/<x>/` file runs only that app's check)
- [ ] Admin and Ionic builds succeed on the `2x` runner within the step time limit
- [ ] Dry run of the deploy scripts against a scratch target works: `live` swapped, `live-bak` kept, API rsync excludes `.env`/`storage`
- [ ] Repository variables and SSH key configured; `ssh ... echo ok` step passes
- [ ] The `master` deploy pipeline is **not yet** live on production
