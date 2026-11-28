#!/usr/bin/env bash
# Build the app and put it on GitHub Pages (the gh-pages branch). Commit and push main separately.
set -euo pipefail
cd "$(dirname "$0")/.."

npm test
npm run build

remote=$(git remote get-url origin)
name=$(git config user.name)
email=$(git config user.email)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cp -r dist/. "$work"
touch "$work/.nojekyll"
git -C "$work" init -q -b gh-pages
git -C "$work" config core.autocrlf false
git -C "$work" add -A
git -C "$work" -c user.name="$name" -c user.email="$email" commit -q -m "Publish app"
git -C "$work" push -q --force "$remote" gh-pages
echo "Published."
