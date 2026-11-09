# 01 — Preflight

**Goal:** Make the import safe and repeatable. Nothing here changes any
existing repo's history.

## Steps

### 1. Freeze and publish all work
For each of `memberz-angular`, `memberz-api`, `memberz-ionic` (Git Bash):

```bash
git -C /d/<repo> status --short                          # must be empty (ionic has untracked docs/ -> commit it)
git -C /d/<repo> fetch origin
git -C /d/<repo> log origin/master..master --oneline     # must be empty (everything pushed)
git -C /d/<repo> branch -vv                              # any local-only branch worth keeping: push to origin
```

Commit and push this `docs/monorepo/` folder to `memberz-angular` `master`
too — it must be in the repo before import so it travels with it.

The import clones from **Bitbucket**, so anything not on `origin` is lost.
Tell the team to stop pushing to the three repos until `05` completes. If
late commits do land, the import script is re-runnable (it rebuilds from
scratch) — re-run it before cutover.

### 2. Back up
```bash
mkdir -p /d/memberz-backup && cd /d/memberz-backup
for r in memberz-angular memberz-api memberz-ionic; do
  git clone --mirror "https://icewalker2g@bitbucket.org/matrixdesigns/$r.git" "$r.mirror.git"
done
```
Also back up the server's API `.env` and `storage/` (see `05`).

### 3. Secrets scan (history is being copied to a new repo)
```bash
for r in memberz-angular memberz-api memberz-ionic; do
  echo "== $r"
  git -C /d/$r log --all --diff-filter=A --name-only --format= \
    | grep -E '(^|/)\.env$|\.pem$|\.ppk$|id_rsa|keystore|\.jks' | sort -u
done
```
Expected: no output under any heading. If something appears, stop and ask the
owner (the secret should be rotated; do not scrub history without approval).
Accepted by design: `.env.pipelines` (throwaway test `APP_KEY`) and the
sandbox keys in Angular environment files (documented in its `AGENTS.md`).

### 4. Install tools (Git Bash)
```bash
git --version            # >= 2.34
python --version         # 3.9 is present
pip install git-filter-repo
git filter-repo --version
```
If `git filter-repo` isn't found, add the Python `Scripts` dir to PATH.

### 5. Create the empty target repo
Bitbucket workspace `matrixdesigns` → **Create repository**: name `memberz`,
private, **no README, no .gitignore**, main branch `master`. Clone URL:
`https://icewalker2g@bitbucket.org/matrixdesigns/memberz.git`.
Enable **Pipelines** in Repository settings (needed in `04`).

### 6. Record baseline numbers
```bash
for r in memberz-angular memberz-api memberz-ionic; do
  echo "$r commits=$(git -C /d/$r rev-list --count origin/master) tree=$(git -C /d/$r rev-parse 'origin/master^{tree}')"
done | tee /d/memberz-backup/baseline.txt
```

## Acceptance
- [ ] All three repos clean and fully pushed
- [ ] Mirror backups exist in `d:\memberz-backup`
- [ ] Secrets scan empty (or owner signed off)
- [ ] `git filter-repo --version` works
- [ ] Empty `matrixdesigns/memberz` repo exists with Pipelines enabled
- [ ] `baseline.txt` saved
