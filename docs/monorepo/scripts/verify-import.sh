#!/usr/bin/env bash
# Proves history was preserved. Run after import-repos.sh.
# For each app: the subtree SHA at apps/<name> must equal the original repo's
# root tree SHA, and the commit counts must match.
set -euo pipefail

MONO=${MONO:-/d/memberz}
declare -A SRC=(
  [memberz-angular]=/d/memberz-angular
  [memberz-api]=/d/memberz-api
  [memberz-ionic]=/d/memberz-ionic
)

fail=0
cd "$MONO"
for repo in memberz-angular memberz-api memberz-ionic; do
  old_tree=$(git -C "${SRC[$repo]}" rev-parse "origin/master^{tree}")
  new_tree=$(git rev-parse "HEAD:apps/$repo")
  old_n=$(git -C "${SRC[$repo]}" rev-list --count origin/master)
  new_n=$(git rev-list --count "legacy/$repo/master")
  echo "$repo: commits old=$old_n new=$new_n | tree old=${old_tree:0:10} new=${new_tree:0:10}"
  [ "$old_tree" = "$new_tree" ] || { echo "  FAIL: tree differs (is origin/master fetched and unchanged since import?)"; fail=1; }
  [ "$old_n" = "$new_n" ]       || { echo "  FAIL: commit count differs"; fail=1; }
done

# History must be followable through the move
echo "composer.json history entries: $(git log --follow --oneline -- apps/memberz-api/composer.json | wc -l)"
git log --oneline -4

if [ "$fail" = 0 ]; then echo "ALL CHECKS PASSED"; else echo "CHECKS FAILED"; exit 1; fi
