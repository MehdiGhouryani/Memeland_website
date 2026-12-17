#!/bin/sh
set -eu
cd "$(dirname "$0")"
sh ops/update-main.sh
if [ "$(id -u)" -eq 0 ]; then
  exec python3 -B ops/release.py
fi
exec sudo python3 -B ops/release.py
