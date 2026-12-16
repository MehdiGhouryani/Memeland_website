#!/bin/sh
# Update a source checkout only. Never run this in the serving release.
set -eu
update_main() {
  root=$(git rev-parse --show-toplevel)
  cd "$root"
  stop() { echo "$1" >&2; exit 1; }
  [ "$(git branch --show-current)" = main ] || stop "Expected a main checkout"
  case "$(git remote get-url origin)" in
    https://github.com/MehdiGhouryani/Memeland_website|https://github.com/MehdiGhouryani/Memeland_website.git|git@github.com:MehdiGhouryani/Memeland_website.git) ;;
    *) stop "Unexpected origin. Check the repository URL." ;;
  esac
  if [ -e /srv/memeland/current ] && [ "$(pwd -P)" = "$(cd /srv/memeland/current && pwd -P)" ]; then
    stop "Use a separate source checkout outside the serving release"
  fi
  changes=$(git status --porcelain --untracked-files=normal)
  [ -z "$changes" ] || stop "Local changes present. Review git status first."
  before=$(git rev-parse HEAD)
  echo "Before: $before"
  git fetch --no-tags origin refs/heads/main
  target=$(git rev-parse --verify 'FETCH_HEAD^{commit}')
  git merge-base --is-ancestor "$before" "$target" || stop "Local commits differ from origin/main"
  git merge --ff-only --no-overwrite-ignore "$target"
  [ "$(git rev-parse HEAD)" = "$target" ] || stop "Unexpected HEAD after update"
  echo "Source ready: $target. No build, migration or restart performed."
}
update_main
