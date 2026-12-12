#!/bin/sh
# Run from the release root with a dedicated backup service account.
set -eu
umask 077
: "${BACKUP_MOUNT:?set BACKUP_MOUNT to a dedicated off-host mount point}"
: "${MEMELAND_BACKUP_KEY:?backup key missing}"
: "${DATABASE_URL:?database URL missing}"
case "$DATABASE_URL" in file:/*) ;; *) echo "Use an absolute SQLite path" >&2; exit 1 ;; esac
if ! mountpoint -q -- "$BACKUP_MOUNT"; then
  echo "Backup destination is not mounted" >&2
  exit 1
fi
# Keep the mount as the working directory throughout publication.
release=$(pwd -P)
cd "$BACKUP_MOUNT"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
exec node "$release/scripts/sqlite-backup.mjs" --output "memeland-$stamp.memeland.enc"
