#!/usr/bin/env bash
# Import memberz-angular / memberz-api / memberz-ionic into one repo,
# preserving history. Run from Git Bash. Re-runnable: rebuilds from scratch.
# Usage: bash import-repos.sh      (builds locally; does NOT push)
set -euo pipefail

WORK=${WORK:-/d/memberz-import}      # scratch: throwaway bare clones
MONO=${MONO:-/d/memberz}             # resulting monorepo working copy
BB=${BB:-https://icewalker2g@bitbucket.org/matrixdesigns}

declare -A DEST=(
  [memberz-angular]=apps/memberz-angular
  [memberz-api]=apps/memberz-api
  [memberz-ionic]=apps/memberz-ionic
)
ORDER=(memberz-api memberz-angular memberz-ionic)

mkdir -p "$WORK"
cd "$WORK"

# 1. Fresh bare clones (every remote branch becomes a local head), rewritten so
#    all paths live under apps/<name>/ and tags are prefixed to avoid clashes.
for repo in "${ORDER[@]}"; do
  rm -rf "$repo.git"
  git clone --bare "$BB/$repo.git" "$repo.git"
  git -C "$repo.git" filter-repo --force \
      --to-subdirectory-filter "${DEST[$repo]}" \
      --tag-rename ":$repo-"
done

# 2. Build the monorepo and merge each rewritten history in.
rm -rf "$MONO"
mkdir -p "$MONO"
cd "$MONO"
git init -b master
git commit --allow-empty -m "Initialise monorepo"

for repo in "${ORDER[@]}"; do
  git fetch "$WORK/$repo.git" \
      "+refs/heads/*:refs/heads/legacy/$repo/*" \
      "+refs/tags/*:refs/tags/*"
  git merge --allow-unrelated-histories --no-ff \
      -m "Import $repo into ${DEST[$repo]} (history preserved)" \
      "legacy/$repo/master"
done

echo
echo "Done. Monorepo at $MONO. Next: bash verify-import.sh, then push (see 02)."
