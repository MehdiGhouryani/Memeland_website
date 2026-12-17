#!/usr/bin/env bash
# Run from the website checkout after git fetch origin main.
set -euo pipefail
[ -z "${TMUX:-}" ] || { echo "Use a separate SSH shell"; exit 1; }
[ "$(git branch --show-current)" = main ] || { echo "Expected main"; exit 1; }
[ -z "$(git status --porcelain)" ] || { git status -sb; echo "Local changes present. Stopped."; exit 1; }
target=$(git rev-parse --verify 'FETCH_HEAD^{commit}')
git merge-base --is-ancestor HEAD "$target" || { echo "Not a fast-forward"; exit 1; }
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
git archive "$target" ops | tar -xf - -C "$tmp"
runner="$tmp/ops/tmux_release.py"
if [ -f "$HOME/.local/share/memeland-tmux/pending" ]; then
  python3 -B "$runner" resume
else
  python3 -B "$runner" check
  python3 -B "$runner" deploy "$target"
fi
./memeland.sh status
