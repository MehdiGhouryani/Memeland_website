# MEMELAND Website

DEX opportunity-intelligence and trading-community platform. MEMELAND helps its audience discover early token opportunities, follow time-stamped calls and analysis, understand risk, and examine transparent performance records. Research & Insights supports this core activity.

**Product concepts:** Opportunities are durable profiles for tokens, protocols, products or narratives; Calls/Signals are distinct, time-stamped trading setups linked to an opportunity; Live Updates preserve later commentary and amendments; Performance separates market movement, paper-signal outcomes and actual execution returns. Dedicated Opportunity/token identity and Call/Signal workflows are implemented. Member accounts use separate invitation-only email OTP authentication, and OWNER-managed Alpha Plus entitlements are enforced server-side for private Calls. Public self-registration and payments are not implemented. Live market-data integration and performance calculation/reporting are not implemented. Never publish invented token data, prices, calls, performance figures or Alpha Plus-only content.

**Project guide:** [PROJECT.md](./PROJECT.md) is the single source of truth for ChatGPT/developer instructions, product boundaries, architecture, UX and theme requirements, acceptance criteria, current status, and the implementation sequence. Read it before changing code. Do not create a parallel roadmap or implementation plan.

The website is independent from the existing Telegram bot and its operational database. No Telegram synchronization, wallet connection, order execution, exchange account connection, subscription billing or self-service upgrade should be assumed.

## Member sign-in and Alpha Plus access

- MEMBER_AUTH_SECRET — an independent random secret of at least 32 characters. Do not reuse AUTH_SECRET.
- RESEND_API_KEY — Resend API key for email delivery.
- MEMBER_EMAIL_FROM — a sender identity verified with Resend, for example MemeLand <login@your-verified-domain>.

## Local development

1. Copy the sample environment file: cp .env.example .env (PowerShell: Copy-Item .env.example .env).
2. Install dependencies and generate Prisma Client: npm ci && npm run db:generate.
3. Apply the committed SQLite migration: npm run db:deploy.
4. Start Next.js: npm run dev.

- npm run db:studio — inspect local development data.
- npm run test:db — run only the SQLite database integration tests.
- npm run db:migrate — create a reviewed migration after schema changes.
- npm run db:deploy — apply committed migrations.
- npm run db:check-drift — check Prisma-visible schema drift.

## Restricted admin access

- Public admin registration is disabled.
- Provision the first OWNER using the trusted server-side CLI command documented in the project runbook.
- Admin login is separate from Member email OTP sign-in.
- OWNER, EDITOR and ANALYST permissions are enforced server-side.

## Encrypted SQLite backup and restore

The repository includes an encrypted backup utility using SQLite's Online Backup API and authenticated AES-256-GCM encryption.

- npm run db:backup — create an encrypted backup.
- npm run db:restore — restore a backup to a new database file and verify integrity.

Store the backup encryption key separately from the database and backup artifacts. The local utility does not schedule or upload off-instance backups.

### Recovery procedure

1. Stop the application and preserve the original database and backup artifacts.
2. Restore into a new file using the documented restore procedure.
3. Verify database integrity and the expected migration state.
4. Point the application to the restored persistent file only after verification.
5. Keep the original file until the restored instance has been checked.

## SQLite MVP deployment constraints

The MVP uses one Node.js application instance and one website-owned SQLite file. Production requires persistent storage and an absolute database path. Do not deploy the SQLite file to ephemeral serverless storage or share it across multiple application replicas. A future database/topology change requires measured justification and a reviewed migration.

## MEMELAND product alignment

See [docs/brand-product-strategy.md](./docs/brand-product-strategy.md) for the owner-supplied brand and business intent. The performance policy remains a separate draft requiring approval: [docs/performance-methodology-v0.1.md](./docs/performance-methodology-v0.1.md).
