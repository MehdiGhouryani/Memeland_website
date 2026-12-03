# MEMELAND Website

Standalone, English-first digital-asset research publication.

**Project guide:** [PROJECT.md](./PROJECT.md) — the single source of truth for product scope, architecture, decisions, status, roadmap and AI handoff instructions.

The website is independent from the existing Telegram bot. Read PROJECT.md before making changes.

## Local development

Requirements: Node.js 22.12+ (22.x) and npm.

1. Copy the sample environment file: `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`).
2. Install dependencies and generate Prisma Client: `npm ci && npm run db:generate`.
3. Apply the committed SQLite migration: `npm run db:deploy`.
4. Start Next.js: `npm run dev`.

The database is a local SQLite file at `prisma/memeland.db`. It is intentionally excluded from Git. Keep this exact file path consistent between Prisma CLI and application runtime. Never store production data in the repository or inside an ephemeral deployment filesystem.

Useful commands:
- `npm run db:studio` — inspect local development data.
- `npm run db:migrate` — create a reviewed migration after schema changes.
- `npm run db:deploy` — apply committed migrations.
- `npm run db:check-drift` — check Prisma-visible schema drift.

To reset only the local development database, stop the application and remove `prisma/memeland.db` plus its `-wal` and `-shm` sidecar files, then re-run `npm run db:deploy`. This is destructive; take a backup first when the file contains useful work.

## SQLite MVP deployment constraints

SQLite is appropriate for the first single-instance MVP, not horizontally scaled serverless functions. Deploy the Node.js application as one active instance with the database file on persistent storage mounted outside the release/ephemeral filesystem. Set `DATABASE_URL` to an absolute file URL such as `file:/var/data/memeland.db`. Preserve the file across deploys and restarts.

Use SQLite's online backup API (or a consistent stopped-service copy) for backups; copying only the main file while WAL writes are active is not a safe backup procedure. Keep backups encrypted, off-instance and periodically test restores. Do not mount the same SQLite file into multiple independently running application instances.

If traffic/write concurrency outgrows this single-instance model, move to a managed SQLite-compatible service or PostgreSQL in a separately planned migration; do not add multiple application replicas to the same local file.
