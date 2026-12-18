# MEMELAND Website

**AI entrypoint:** [AGENTS.md](AGENTS.md) — concise instructions for AI coding agents. [AI Context Map](docs/AI_CONTEXT_MAP.md) routes each task to its source files and tests. [برنامه فنی و اقدامات پیش رو](docs/UNIFIED_INTEGRATION_PLAN.md) covers the website, bot, Mini App and VPS.

MemeLand is a brand-first DEX research and opportunity-intelligence website. Its public experience introduces the brand, explains its evidence-led research approach, presents genuine published work, and prioritizes transparent performance reporting when its methodology and evidence are ready. The existing repository also contains deeper Market, Calls, Member and Admin capabilities; these are preserved as domain infrastructure but are not the focus of the brand-site MVP.

**MVP public-site direction:** keep the public experience focused on Home, About, Research and Track Record. Do not add unverified activity counts, token facts, calls, testimonials, performance figures or contact links. Track Record stays noindex and displays no figures until its methodology, evidence and review pipeline are approved.

**Product concepts:** Opportunities are durable profiles for tokens, protocols, products or narratives; Calls/Signals are distinct, time-stamped trading setups linked to an opportunity; Live Updates preserve later commentary and amendments; Performance separates market movement, paper-signal outcomes and actual execution returns. Dedicated Opportunity/token identity and Call/Signal workflows are implemented. Member accounts use separate invitation-only email OTP authentication, and OWNER-managed Alpha Plus entitlements are enforced server-side for private Calls. Public self-registration and payments are not implemented. Market shows indicative USD prices from CoinLore. Performance calculation/reporting remains disabled. Never publish invented token data, prices, calls, performance figures or Alpha Plus-only content.

**Project guide:** [PROJECT.md](./PROJECT.md) is the single source of truth for ChatGPT/developer instructions, product boundaries, architecture, UX and theme requirements, acceptance criteria, current status, and the implementation sequence. Read it before changing code. Do not create a parallel roadmap or implementation plan.

The website and Telegram bot keep separate databases. The [single-host setup](ops/README.md) configures signed identity and synchronization endpoints for Telegram accounts, Alpha Plus and Calls. Wallet connections, trade execution, exchange accounts and billing are outside this integration.

## Repository workflow

## AI-assisted development

Start agents at [AGENTS.md](./AGENTS.md), then use [docs/AI_CONTEXT_MAP.md](./docs/AI_CONTEXT_MAP.md) to load only the relevant source, contracts and tests. Do not treat dated audit/progress reports as current status; [PROJECT.md](./PROJECT.md) is authoritative.

`PROJECT.md` remains the single source of truth for product scope and implementation status. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the owner-authorized main-branch workflow, commit conventions and review checklist; [docs/README.md](./docs/README.md) for the documentation index; [docs/REPOSITORY_MAINTENANCE.md](./docs/REPOSITORY_MAINTENANCE.md) for GitHub housekeeping; and [SECURITY.md](./SECURITY.md) for private vulnerability reporting.


## System design

[![MemeLand system architecture and theme palettes](docs/system-design.svg)](PROJECT.md#system-design-v1)

[Module ownership, data model and editorial flow](PROJECT.md#system-design-v1) · [Automated design checks](tests/system-design.test.mjs)

## Member sign-in and Alpha Plus access

Member identity is separate from the restricted admin identity. The member sign-in page is `/member/login`; a signed-in member can view account status at `/member`. Public self-registration is disabled. A member must first be provisioned by an OWNER from `/admin/members`; the member then receives a six-digit email one-time code to sign in.

Authentication uses a separate Better Auth instance, cookie namespace, session table and verification table. OTPs are stored hashed, expire after five minutes, and have a bounded number of attempts and send requests. Unknown or disabled email addresses do not receive a code. Admin passwords, sessions and roles are not reused for member access.

Set these server-only environment variables:
- `MEMBER_AUTH_SECRET` — an independent random secret of at least 32 characters. Do not reuse `AUTH_SECRET`.
- `RESEND_API_KEY` — Resend API key for email delivery.
- `MEMBER_EMAIL_FROM` — a sender identity verified with Resend, for example `MemeLand <login@your-verified-domain>`.

Telegram sign-in works without email delivery. Production still requires independent admin and member signing secrets. Set both Resend values to enable invited-member email sign-in. Blank credentials disable OTP issuance and verification. Never commit these values or expose them through `NEXT_PUBLIC_*`.

An OWNER can provision an invitation-only member account without VIP, or grant Alpha Plus to an invited account indefinitely or until a selected expiry. The member must use the provisioned email address to request a six-digit OTP; unknown, disabled and banned addresses do not receive a code. The OWNER-only page can grant, expire or revoke VIP access, and all invitation/grant/revoke actions are audited. Alpha Plus records are loaded only through server-side data access functions that require a valid member session and a current entitlement. Public Calls, related-Call queries and sitemap return PUBLIC records only; Alpha Plus content is excluded. No public self-registration, pricing, payment or automatic renewal is implemented.

## Local development

Requirements: Node.js 22.12+ (22.x) and npm.

1. Copy the sample environment file: `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`).
2. Install dependencies and generate Prisma Client: `npm ci && npm run db:generate`.
3. Apply the committed SQLite migration: `npm run db:deploy`.
4. Start Next.js: `npm run dev`.

The database is a local SQLite file at `prisma/memeland.db`. It is intentionally excluded from Git. Keep this exact file path consistent between Prisma CLI and application runtime. Never store production data in the repository or inside an ephemeral deployment filesystem.

Useful commands:
- `npm run db:studio` — inspect local development data.
- `npm run test:db` — run only the SQLite database integration tests.
- `npm run db:migrate` — create a reviewed migration after schema changes.
- `npm run db:deploy` — apply committed migrations.
- `npm run db:check-drift` — check Prisma-visible schema drift.

To reset only the local development database, stop the application and remove `prisma/memeland.db` plus its `-wal` and `-shm` sidecar files, then re-run `npm run db:deploy`. This is destructive; take a backup first when the file contains useful work.

## Browser release checks

CI runs the browser smoke suite against an isolated restored database with test email delivery. With screenshots enabled and AXE_MODULE_PATH set to axe.min.js, the suite records two reports. Run both commands from the repository root after the smoke suite.

```sh
node scripts/check-workspace-accessibility.mjs
node scripts/check-public-accessibility.mjs
```

Review the memeland-admin-accessibility and memeland-public-accessibility archives alongside screenshots, performance samples and bundle diagnostics. See [remaining release checks](docs/MANUAL_RELEASE_ACCEPTANCE.md) for manual coverage.

## Restricted admin access

The administrative sign-in page is `/admin/login`; the protected workspace is `/admin`. Public email/password registration is disabled. Authentication uses Better Auth with the Prisma SQLite adapter, database-backed rate limiting, HttpOnly/SameSite cookies, an eight-hour session lifetime and no rolling session refresh.

Set `AUTH_SECRET` to a private random secret of at least 32 characters. Generate one with:

```sh
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('base64'))"
```

Production startup fails when `AUTH_SECRET` is missing. Store it in the host's secret manager; do not commit it or use a `NEXT_PUBLIC_*` variable.

After applying migrations and confirming the application points to the intended website SQLite file, provision the first OWNER from a trusted terminal:

```sh
npm run auth:cli -- create-admin --email owner@example.com --name "MEMELAND Owner" --role OWNER
```

The CLI prompts for the password; do not put it in shell history or CI logs. Replace the example email with a verified address you control. Run this once for the first owner; do not use `--force` or `--yes` as a routine shortcut. The Better Auth admin plugin is restricted to OWNER accounts and public registration remains disabled.

The admin article workbench is available after sign-in:
- `/admin/articles` — list private drafts, review items, published and archived articles.
- `/admin/articles/new` — create a validated V1 Rich Text draft.
- `/admin/articles/:id` — preview content, inspect revisions and perform permitted workflow actions.
- `/admin/articles/:id/edit` — edit a DRAFT and create a new immutable revision.
- `/admin/articles/categories` — OWNER-only category management, including English category creation and locale-specific display-name/URL-slug translations.
- `/admin/sources` — shared source-reference library for authorized team members.

The CMS supports locale-specific Article and Opportunity translations. Translation drafts begin as copies of source-language content and must be translated and independently reviewed before publication; public pages disclose the actual content language when a requested locale is unavailable. Tags are not implemented; use the existing category system rather than introducing a separate tag model. Performance-record ingestion, calculation, and public reporting are not implemented. The exact-decimal TEXT storage migration is in place, but no performance records should be ingested or published until the methodology proposal in [docs/performance-methodology-v0.1.md](./docs/performance-methodology-v0.1.md) is approved and canonical decimal-string validation plus the evidence-backed workflow are implemented.

Opportunity management (implemented on the legacy Project data model):
- `/admin/projects` — list private opportunity drafts, review items, published and archived profiles (the persistence model is still named Project).
- `/admin/projects/new` — create an English opportunity draft with thesis, risk/catalyst disclosures and source references.
- `/admin/projects/:id` — inspect an opportunity, its revisions and its update history; perform permitted review/publication actions.
- `/admin/projects/:id/edit` — edit a DRAFT opportunity profile and create an immutable revision.
- `/admin/projects/:id/updates/new` — draft an opportunity update under the selected profile.
- `/admin/project-updates/:id` and `/admin/project-updates/:id/edit` — inspect or edit an opportunity-update draft and manage its independent review lifecycle.
- `/projects` and `/projects/:slug` — public Opportunity directory/profile with structured opportunity type and optional token identity. The persistence root remains named `Project` for backward compatibility; existing revisions and source relations are preserved.
- `/market?channel=PUBLIC` and `/market?channel=ALPHA_PLUS` — bilingual Market listing with URL-backed audience selection. The old `/calls` listing redirects here. Only PUBLISHED + PUBLIC setups appear in public reads and sitemap.
- `/calls/:slug` — stable published Call/Setup detail URLs. Public detail reads expose only PUBLISHED + PUBLIC setups; Alpha Plus details require a valid member session and active, unexpired, unrevoked VIP entitlement.
- `/admin/calls` — private Call/Setup workbench with role-checked creation, review, approval, issue, archive and append-only live events.
- `/admin/calls/new` — create a separate setup under a published TOKEN opportunity; multiple setup numbers are supported.
- `/admin/calls/:id` and `/admin/calls/:id/edit` — inspect workflow state, exact price plan, quote asset, explicit invalidation condition, sources, revision history and event ledger; only drafts can be edited.

Opportunity API endpoints remain under `/api/admin/projects` and `/api/admin/project-updates` for backward compatibility. They enforce server-side role, author ownership and workflow checks. Call endpoints are under `/api/admin/calls` and have their own author/reviewer/visibility/lifecycle policy. Public routes and sitemap include only approved/published Opportunities and eligible PUBLISHED + PUBLIC Calls.

Article endpoints (authenticated, server-enforced role and ownership checks):
- `GET /api/admin/articles` — paginated private article summaries. Non-OWNER users see only their own content.
- `POST /api/admin/articles` — create a DRAFT with V1 Rich Text and optional existing source references.
- `GET /api/admin/articles/:translationId` — load one private article, sources and revision metadata.
- `PATCH /api/admin/articles/:translationId` — update only DRAFT fields; the server creates an immutable revision.
- `POST /api/admin/articles/:translationId/submit` — submit a draft for review.
- `POST /api/admin/articles/:translationId/request-changes` — OWNER returns an in-review article to DRAFT with a required reason.
- `POST /api/admin/articles/:translationId/approve` — OWNER approval; authors cannot approve their own articles.
- `POST /api/admin/articles/:translationId/publish` — OWNER publishes only independently reviewed, approved content.
- `POST /api/admin/articles/:translationId/archive` — OWNER archives a published article.

Workflow status, author/reviewer/publisher identity, and revision history are never accepted from client payloads. Source references are stored separately and attached to drafts by ID. Every draft update creates an immutable revision; approval is OWNER-only and authors cannot approve their own work.

Public research routes:
- `GET /research` — paginated published-article list for the requested locale. If a Persian page has no localized entries, the corresponding English source-language entries are shown with an explicit language disclosure; only PUBLISHED records are queried.
- `GET /research/:slug` — published article detail, safe V1 renderer, source list, canonical metadata and Article JSON-LD.
- `/sitemap.xml` — includes only published article and Opportunity URLs plus Calls that are PUBLISHED, PUBLIC, have complete quote/invalidation context, and belong to an English-published TOKEN opportunity. The Calls index remains noindex while no eligible public Calls exist.

Archived, draft, in-review, malformed Rich Text and unknown slugs resolve as not found. The public DAL independently enforces the PUBLISHED state; hiding links in the UI is not a publication boundary.

The sign-in rate limiter uses client IP information. Before production, configure the trusted reverse proxy to overwrite forwarded-IP headers and do not accept client-supplied forwarding headers directly. The deployment must also use HTTPS and a single Node.js instance with persistent SQLite storage.

## Encrypted SQLite backup and restore

The backup command uses SQLite's online backup API to create a consistent snapshot while the application can remain online. It then encrypts the snapshot with AES-256-GCM. The encryption key is independent from the database and is never written into the backup.

Generate a key once and store it in your deployment secret manager or another protected secret store:

```sh
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('base64'))"
```

Set the result as `MEMELAND_BACKUP_KEY` for the backup/restore process. Keep a protected copy separate from the application host. Losing this key makes encrypted backups unrecoverable. Do not commit the key, put it in a `NEXT_PUBLIC_*` variable, or write it beside the backup.

Create a backup to a mounted off-instance destination:

```sh
npm run db:backup -- --output /secure/off-instance/memeland-2026-12-04.memeland.enc
```

The command requires an existing migrated database and a configured `DATABASE_URL`. It refuses to overwrite an existing backup. The resulting file is created with owner-only permissions where supported. Upload or synchronize it to independent encrypted storage; a directory on the same host or disk is not an off-instance backup.

Restore is deliberately non-destructive. It decrypts, authenticates and validates the SQLite integrity, foreign keys and required MEMELAND tables, then writes a **new file**. It never replaces the live database or changes `DATABASE_URL`:

```sh
npm run db:restore -- --input /secure/off-instance/memeland-2026-12-04.memeland.enc --output /var/data/memeland-restored.db
```

### Recovery procedure

1. Put the application into maintenance mode and stop the Node.js process before switching database files.
2. Preserve the existing database and its `-wal`/`-shm` sidecars as a separate incident artifact; do not delete them during recovery triage.
3. Restore the selected backup to a new path using the command above. A wrong key, truncated file, changed ciphertext or invalid SQLite database fails before the new file is published.
4. Point a controlled maintenance environment at the restored file and run `npm run db:deploy` plus the application readiness check. Review the migration output before restarting the public instance.
5. Update the production `DATABASE_URL` to the verified restored file, restart one application instance, and verify public/admin health checks before reopening traffic. Keep the prior database untouched until recovery is accepted.

Backups and restores verify both the SQLite schema and the Prisma migration history against the release. Missing, unfinished, duplicate, unexpected or checksum-mismatched active migrations block publication. Rolled-back attempts are ignored. Preserve the original database and investigate a rejected snapshot before retrying. Keep the matching release to restore an older snapshot before upgrading it. See the [release and recovery procedure](ops/README.md) for systemd templates, off-host mount requirements, alerting, retention and rollback. Production scheduling and restore drills still require host configuration.

## SQLite MVP deployment constraints

SQLite is appropriate for the first single-instance MVP, not horizontally scaled serverless functions. Deploy the Node.js application as one active instance with the database file on persistent storage mounted outside the release/ephemeral filesystem. Set `DATABASE_URL` to an absolute file URL such as `file:/var/data/memeland.db`. Preserve the file across deploys and restarts.

Do not mount the same SQLite file into multiple independently running application instances. If traffic/write concurrency outgrows this single-instance model, move to a managed SQLite-compatible service or PostgreSQL in a separately planned migration; do not add multiple application replicas to the same local file.


## MEMELAND product alignment

MEMELAND is a Market-first DEX opportunity-intelligence and trading-community platform. Market is the primary signal destination; Research & Insights supports discovery and context. Opportunities and Calls/Signals remain separate persisted product records.

- Opportunity identity is implemented on the legacy `Project` database root for backward compatibility. It supports token, protocol, product, narrative or unclassified records; TOKEN entries require ticker, canonical chain ID and contract/mint address. Existing content, revisions, updates and sources are retained.
- Calls/Signals are separate setup records linked to TOKEN opportunities. One opportunity can carry multiple numbered setups. Delivery type, trading horizon and audience visibility are independent dimensions.
- Every Call price is an exact decimal string denominated in an explicit quote asset symbol. Each Call also requires a written invalidation condition; an optional numeric invalidation/stop price does not replace that rule.
- Issued setup terms are immutable. Revisions preserve draft changes and later live-trade commentary, fills, target/stop observations and amendments are append-only events.
- Public Calls are returned only when the Call is PUBLISHED + PUBLIC, its parent TOKEN opportunity has an English published profile, and quote/invalidation context is complete. Alpha Plus records, drafts and legacy placeholder records are excluded from public pages and sitemap.
- OWNER can classify a Call as ALPHA_PLUS. Access requires a separately provisioned Member account plus a current, unexpired and unrevoked ALPHA_PLUS entitlement. Public pages, public DALs, related-content queries and sitemap must never expose Alpha Plus content. Do not treat the visibility label alone as proof of member access.
- Performance figures stay unpublished until the owner approves the methodology in `docs/performance-methodology-v0.1.md` and the evidence-backed calculation/review pipeline is implemented. Maximum price movement, paper-signal outcomes and actual execution returns must remain separate.
- No live DEX price feed or payment processing is connected. Use only verified official brand, social and community URLs; never guess them.

Visual direction remains premium trading intelligence with a restrained mint and deep-teal product UI. The approved geometric M ribbon at `public/brand/memeland-emblem.webp` remains the primary MEMELAND mark. The homepage hero at `public/brand/memeland-hero-frog.webp` now uses the owner-approved 3D meme-culture scene: a relaxed green mascot, purple hoodie, illustrative meme-coin tokens and a floating island, with violet/blue, green and warm-gold tones that remain legible in both site themes. The artwork does not replace the official mark; the shared `BrandMark` component remains the integration point across the public site, admin shell, empty states and favicon. Emoji are never used as logo substitutes.

See the product-aligned plan, constraints and staged roadmap in [PROJECT.md](./PROJECT.md).


### Market quotes

The website shares one public BTC, ETH and SOL snapshot with the Mini App and the local bot. The [CoinLore v2 price API](https://www.coinlore.com/cryptocurrency-data-api) requires no key. Cache refresh is demand-driven at most once per minute per server process, including failed attempts. The displayed UTC timestamp comes from the source. At five minutes the website marks prices delayed and the bot omits them. At thirty minutes the endpoint returns 503 until fresh data arrives. These indicative prices never drive access, alerts, trading results or performance reporting.
