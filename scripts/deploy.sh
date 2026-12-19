#!/bin/sh
set -eu
cd "$(git rev-parse --show-toplevel)"
test "$(git branch --show-current)" = main
test -z "$(git status --porcelain)"
git fetch origin main gh-pages
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)"
npm test
# Build the Pages tree in an isolated index, leaving the working tree intact.
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export GIT_INDEX_FILE="$tmp/index"
git read-tree --empty
git add -- .nojekyll sw.js ./*.html */index.html assets data
git add -- firestore.rules
git rm --cached -- data/recipes.json
tree=$(git write-tree)
parent=$(git rev-parse origin/gh-pages)
if [ "$tree" = "$(git rev-parse "$parent^{tree}")" ]; then
  echo "Pages is up to date."
  exit 0
fi
commit=$(git commit-tree "$tree" -p "$parent" -m "Publish $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
