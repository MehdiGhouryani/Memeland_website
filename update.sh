#!/bin/sh
set -eu
cd "$(dirname "$0")"
case "${1:-}" in
  --check) exec python3 -B ops/tmux_release.py check ;;
  --resume) exec python3 -B ops/tmux_release.py resume ;;
  --tmux)
    python3 -B ops/tmux_release.py check
    sh ops/update-main.sh
    exec python3 -B ops/tmux_release.py deploy ;;
  --systemd) ;;
  *) echo "Choose ./update.sh --check, --tmux, --resume or --systemd"; exit 2 ;;
esac
sh ops/update-main.sh
if [ "$(id -u)" -eq 0 ]; then
  exec python3 -B ops/release.py
fi
exec sudo python3 -B ops/release.py
