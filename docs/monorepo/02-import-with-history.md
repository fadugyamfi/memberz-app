# 02 — Import the three repos with history preserved

**Prereq:** `01-preflight.md` accepted. The `docs/monorepo/` folder itself must
be committed and pushed to `memberz-angular` `origin/master` **before** running
this (it travels with the import and is relocated in `03`).

**Goal:** Produce `d:\memberz` containing all three apps under `apps/`, with
every original commit intact, and push it to `matrixdesigns/memberz`.

## How history is preserved (so you can trust it)

Files are **not** copied through an editor. For each source repo the script:

1. `git clone --bare` from Bitbucket into a scratch dir (`d:\memberz-import`) — the source repos are never modified.
2. `git filter-repo --to-subdirectory-filter apps/<name> --tag-rename :<name>-` — rewrites every commit on every branch so all paths sit under `apps/<name>/`. Authors, dates, messages and file contents are unchanged, so `git log` / `git blame` / `git log --follow` keep working.
3. In the new repo, `git fetch` those rewritten refs as `legacy/<name>/*` and `git merge --allow-unrelated-histories --no-ff legacy/<name>/master` — one merge commit per app; no conflicts are possible because the directories are disjoint.

Proof: `git rev-parse HEAD:apps/<name>` equals the original repo's root tree
SHA, i.e. the content is bit-identical.

Commit SHAs of the imported commits **do change** (paths are part of the
hash). Anyone with open PRs/branches in the old repos must rebase onto the
monorepo — see `05`/`06`.

## Steps

1. Run the import (≈ 2–5 min):
   ```bash
   cd /d/memberz-angular/docs/monorepo/scripts
   bash import-repos.sh
   ```
   Override locations with env vars if needed: `WORK=… MONO=… bash import-repos.sh`.

2. Verify:
   ```bash
   bash verify-import.sh        # must print ALL CHECKS PASSED
   ```
   Also spot-check by hand:
   ```bash
   cd /d/memberz
   git log --oneline --follow -- apps/memberz-angular/src/app/app.component.ts | tail -3   # earliest commit should be the original first commit of that file
   git blame apps/memberz-api/routes/api.php | head -5                                      # original authors, not the import merge
   ls apps                                                                                   # memberz-angular memberz-api memberz-ionic
   git branch --list 'legacy/*' | wc -l                                                      # matches the number of remote branches in the old repos (angular 30ish, api 17ish, ionic 7ish)
   ```

3. Push to Bitbucket (this is the first publication, so confirm with the owner):
   ```bash
   cd /d/memberz
   git remote add origin https://icewalker2g@bitbucket.org/matrixdesigns/memberz.git
   git push origin master
   git push origin 'refs/heads/legacy/*:refs/heads/legacy/*'
   git push origin --tags
   ```
   Bitbucket may reject a single push with very many refs; if so push branches in
   batches per app (`'refs/heads/legacy/memberz-api/*'`, …).

4. Optionally mirror to GitHub like the old repos had (`icewa` remote) — only if
   the owner confirms the GitHub target repo exists.

## Re-running
If new commits land in the old repos before cutover, delete nothing in
`d:\memberz` by hand — just rerun `bash import-repos.sh`, verify, and
`git push --force-with-lease origin master` **only while the monorepo has had
no commits from other people** (i.e. before `03` is pushed). After `03`, import
late commits instead with:
```bash
git fetch /d/memberz-import/<repo>.git "+refs/heads/master:refs/heads/legacy/<repo>/master"   # after re-running only the clone+filter-repo part
git merge legacy/<repo>/master
```

## Acceptance
- [ ] `verify-import.sh` prints ALL CHECKS PASSED
- [ ] `git log --follow` / `git blame` spot checks show original authors and dates
- [ ] `matrixdesigns/memberz` shows `master` + `legacy/*` branches and prefixed tags
- [ ] Old repos untouched (their `origin/master` SHAs equal `baseline.txt`)
