# MEMELAND Website

Standalone, English-first research publication for MEMELAND.

**Project guide:** [PROJECT.md](./PROJECT.md) — the single source of truth for product scope, architecture, decisions, status, roadmap, and AI handoff instructions.

The website is independent from the existing Telegram bot. Read PROJECT.md before making changes.

## Local development

Requirements: Node.js 22.12+ (22.x), npm, and Docker Compose.

1. Copy the sample environment file: `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`).
2. Start the local PostgreSQL 17 service: `docker compose up -d db`.
3. Install dependencies and generate Prisma Client: `npm ci && npm run db:generate`.
4. Apply committed migrations: `npm run db:deploy`.
5. Start Next.js: `npm run dev`.

The database is bound to `127.0.0.1:5432`; its credentials are for local development only. Production must use provider-issued secrets. Use a pooled `DATABASE_URL` for application traffic where supported and a direct `DIRECT_URL` for migrations and backup tools. Do not copy production data into local development.

Stop the service with `docker compose down`. The named volume preserves local data. **Only** `docker compose down -v` removes that volume and deletes the local database.

