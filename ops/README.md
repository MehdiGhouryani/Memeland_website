# Single-instance release procedure

These Linux systemd templates are inactive until installed. Use one VM with a persistent local volume, Node 22.12+ within major 22, native build tools for better-sqlite3, an HTTPS reverse proxy and a separate mounted backup destination. A managed container with an exclusive volume is viable only with stop-before-start rollouts, native module support and scheduled jobs. Prefer a single VM for this release. Ephemeral function storage and overlapping replicas cannot satisfy the current SQLite model.

## Update a separate main checkout

From a clean source checkout on main, outside the running release, run `sh ops/update-main.sh`. It accepts the project's standard GitHub HTTPS or SSH origin, fetches main and fast-forwards only. Local changes, untracked files, local-only commits and conflicting ignored files must be reviewed manually. Never reset a live checkout. For the first update when the script is absent, verify origin and branch, check git status, then use `git fetch origin main && git merge-base --is-ancestor HEAD FETCH_HEAD && git merge --ff-only --no-overwrite-ignore FETCH_HEAD`. Record the resulting SHA and check CI for that exact revision. Continue with Prepare and Cutover below. Updating source does not switch the live release.

## Verify the public Telegram connection

Use the bot virtual environment with bot/requirements.txt installed. From the repository root run `python3 bot/tools/check_website.py` with MEMELAND_WEBSITE_ORIGIN set to the canonical HTTPS APP_URL. It reads bot/.env or MEMELAND_ENV_FILE, with process environment taking precedence. It does not start polling, send messages or open local databases. Run against staging first. Exit zero requires the health and readiness endpoints and both languages of both public feeds to respond correctly. Empty lists are valid. A failure on both feeds can indicate an old website build or a mismatched canonical origin. Check reverse proxy routing for /market/feed.json and /research/feed.json.

After release approval configure the same origin in the bot service environment and restart the existing single polling process with its service manager. In an owner private chat use /website_status to repeat the checks. This covers public connectivity only. It does not verify account linking, entitlement or private delivery.

## Prepare

1. Create the memeland service account. Mount persistent storage at /var/lib/memeland. Check ownership, free space, WAL sidecar writes and persistence across a restart. Give the application write access to its Next cache. Keep immutable releases under /srv/memeland/releases and point /srv/memeland/current at the selected build.
2. Keep /etc/memeland/web.env and backup.env outside Git and readable only by the service manager. Set PATH to include the installed Node 22 binary. Both files need DATABASE_URL=file:/var/lib/memeland/site.db. Only backup.env needs MEMELAND_BACKUP_KEY. The web file needs APP_URL as the canonical HTTPS origin, distinct random AUTH_SECRET and MEMBER_AUTH_SECRET, RESEND_API_KEY and a verified MEMBER_EMAIL_FROM. Never copy CI values or enable the CI loopback flag. Supply the same web configuration to the isolated build job, with its own migrated SQLite database. Keep test fixtures off the live volume.
3. From a clean checkout of the intended SHA run npm ci, npm run db:validate, npm run db:generate, npm run typecheck, npm run lint, npm test and npm run build on the target OS and architecture. Run browser QA with synthetic data in isolation. Review the route and payload reports. Confirm content, contact channels and legal approval. Verify both languages, keyboard access, screen reader, zoom, and the final domain in canonical tags, sitemap and image previews.
4. Terminate TLS at the reverse proxy. Bind Next only to loopback. Overwrite forwarding headers with trusted values. Verify HTTPS redirects, HSTS at the edge, no duplicated response policies, and no caching of personalized pages. Install the units under /etc/systemd/system and run systemctl daemon-reload. Verify paths and service permissions before activation.

## Cutover and rollback

- Drain traffic. Take and test a fresh encrypted backup using the **outgoing release** before any schema change. Preserve its release code, migration files and key reference. A first install starts from an empty persistent file.
- Stop memeland.service and confirm the process exits. With the new release and correct database environment run npm run db:deploy and npm run db:check-drift. On failure keep traffic closed and inspect migration state. Switch the release link, start memeland.service and check HTTP 200 and JSON status ok on /api/health and ready on /api/health/ready before admitting traffic. Verify public, member and permitted admin views. Restart once and verify data still exists.
- For rollback drain and stop the service. Reuse the database only after confirming backward compatibility. Otherwise preserve the failed volume and restore to a new file with the matching previous release. Reconcile intervening writes before switching DATABASE_URL in both environment files. Restore the old release link, start one service, repeat readiness and workflow checks and reopen traffic only after acceptance.
- Monitor the two health URLs externally. Alert on two consecutive failures, abnormal 5xx rates, disk exhaustion, restart loops or a failed migration. Inspect journalctl -u memeland.service. Exclude authentication payloads, cookies, email addresses and environment values from logs and alerts.

## Recovery and email drills

- Use a dedicated independent mount at /mnt/memeland-backups supporting hard links, owner-only modes and atomic publication. Confirm the backing storage is off-host. Start memeland-backup.service once, verify the new file from a second host, then enable memeland-backup.timer with systemctl enable --now. Connect failed service events and missing snapshots older than 75 minutes to the on-call alert channel and test by unmounting in staging. Check journalctl -u memeland-backup.service for failures.
- Proposed targets pending owner sign-off are one hour RPO and two hours RTO. Keep hourly copies for 48 hours, daily for 30 days and monthly for 12 months using independent storage lifecycle rules. Retain matching keys separately through expiry. Restore monthly and before migrations into an isolated directory with the release that wrote the backup. Follow the root README and record elapsed restore time, migration status, counts, readiness and read/write verification. Compare with targets. Test replacement keys before retiring previous ones.
- For live delivery verification use an authorized staging recipient and verified sender. Confirm arrival and sender alignment, localized code, successful single sign-in, expiry, retry behavior and a controlled provider failure. Confirm the message and code stay out of logs. Record timing and outcome only. A mocked provider run cannot approve delivery.


## GitHub branch cleanup — completed 2026-12-15

The one-time cleanup removed all 45 SHA-pinned historical/closed refs after verifying each exact head and confirming no open PR. The Light Theme branch was reviewed and retired because its functionality is already present on `main` in a more complete implementation. The current branch inventory contains only `main`, with zero open PRs. The PowerShell helper remains for audit history; do not rerun it.

Repository settings still require owner action in GitHub Settings: enable automatic deletion of merged branches, retain Squash only, and add a `main` ruleset that blocks force-push and branch deletion while preserving authorized direct pushes. These settings are separate from the production deployment gates.
