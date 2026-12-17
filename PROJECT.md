# MemeLand — Project Contract

**Last reviewed:** 2026-12-18
**Repository:** https://github.com/MehdiGhouryani/Memeland_website  
**Implementation branch:** `main`

**Single source of truth** for product boundaries, engineering invariants, the current phase and the immediate next task. It is deliberately concise. Start with [AGENTS.md](AGENTS.md), then use [docs/AI_CONTEXT_MAP.md](docs/AI_CONTEXT_MAP.md) to load only the context needed for the task.

## 1. Authority and working protocol

Resolve information in this order:

1. The owner's latest explicit instruction.
2. This file for current product decisions, invariants and task status.
3. The current source code, schema, tests and exact-head CI result.
4. The relevant specialist document linked from the AI context map.
5. Historical audit, handoff or CI records, which are evidence only and never override current code/status.

Before editing, refresh `main` HEAD and its latest CI; inspect the affected route/handler, service, contracts, callers, tests and styles. Do not read every document or test file by default. Make the smallest coherent change, preserve current behavior and URLs, run focused checks, then the required full CI for acceptance. Update this file's status only when the actual current task or verified state changes.

Do not create another roadmap, status diary or competing project-control file. Specialist documents below are parts of this contract and should be loaded only for the matching task.

## 2. Product truth and boundaries

MemeLand is a brand-first DEX research and opportunity-intelligence product. The public site should communicate the research approach, publish genuine evidence-backed work and treat risk transparently. It must not become a feature-heavy trading dashboard.

- **Opportunity:** a durable profile for a token, protocol, product, ecosystem or narrative. The Prisma root remains `Project` for backward compatibility; public/admin language may say Opportunity.
- **Call/Signal:** a separate time-stamped trading setup linked to a verified TOKEN Opportunity. One Opportunity may have multiple numbered setups.
- **Update:** attributed later commentary under an Opportunity; it does not silently rewrite an issued Call.
- **Research Article:** educational or analytical editorial content.
- **Performance:** observed market movement, paper-signal outcome and actual execution return are distinct populations and must never be conflated.

Hard boundaries:
- No wallet custody, exchange connection, order execution or automated trade placement.
- No fabricated token identity, contract, price, source, author, result, performance, testimonial, community or activity count.
- No live market-data claims until provider, licensing, attribution, timestamps, caching and outage behavior are approved.
- No public self-registration, payment, checkout, automatic renewal or self-service upgrade.
- No private Alpha Plus data in public HTML, API responses, metadata, JSON-LD, sitemap, cache or feeds.
- No legacy data import unless the owner explicitly approves it.
- Keep the Telegram bot's runtime, credentials and storage isolated from the website. No direct database sharing.

Brand/business intent is in [docs/brand-product-strategy.md](docs/brand-product-strategy.md); it does not override the implementation invariants here.

## 3. Security, identity and workflow invariants

### Admin
Roles are OWNER, EDITOR and ANALYST. Authorization is deny-by-default and must be enforced in trusted services, route handlers and the DAL; hiding UI controls is never sufficient.

- OWNER manages admin accounts, Members, settings, audit and approval/publication.
- EDITOR and ANALYST are restricted to their permitted author-scoped draft/review work.
- Enforce role, ownership, workflow state, audience visibility, parent publication and independent review together.
- Authors cannot approve their own content or Calls.
- Sensitive actions remain attributable and append-only audit/revision/event history is preserved.

### Member / Alpha Plus
- Member and Admin identities, sessions and cookies are separate.
- Email onboarding is invitation-only OTP. Verified Telegram launches can create a separate standard Member or use an OWNER-prepared numeric ID. No automatic account merging. OTP storage is hashed, short-lived, attempt-limited and rate-limited.
- Alpha Plus is an entitlement, not a staff role. Private reads require a current, unexpired, unrevoked server-side entitlement.
- Unknown/disabled/banned member login responses remain non-enumerating.
- CI's mocked email is not evidence of real provider delivery.

### Content and Calls
- Preserve Article, Opportunity, Update, SourceReference, revision, review and publish/archive workflows.
- Every Opportunity Update requires its own evidence; never silently inherit parent Opportunity sources.
- Issued Call terms are immutable. Amendments/results are append-only events.
- Public reads expose only eligible published content; public Call reads require PUBLISHED + PUBLIC, complete validated context and a published TOKEN parent.

### Performance
The methodology at [docs/performance-methodology-v0.1.md](docs/performance-methodology-v0.1.md) is **DRAFT / not approved**. No public performance figure may be calculated or published under it. Existing evidence inventory screens do not mean the calculation, review/correction workflow or public reporting is complete.

## 4. Architecture and code ownership

Stack: Next.js App Router, React, TypeScript, Tailwind CSS, Prisma 7, better-sqlite3/SQLite, Better Auth, Zod; Python 3.12 Telegram bot. Website runtime requires Node 22.12+ (Node 22 only).

| Area | Owns | Boundary |
|---|---|---|
| `src/app` | Next pages, route handlers and HTTP composition | Keep routes thin; delegate business rules. |
| `src/modules/content` | Article, Opportunity, Update, Call, Source and Performance services/contracts/DAL | Server-only data access; explicit DTOs. |
| `src/modules/identity` | Permissions, Admin/Member management and audit | Identity-specific rules stay here. |
| `src/modules/calls` | Call directory presentation | No separate persistence authority. |
| `src/components` | Shared public/admin UI and navigation | Reusable views receive data via props. |
| `src/lib` | Sessions, validated environment, locale, theme, persistence and shared infrastructure | Keep server-only secrets and persistence off client code. |
| `prisma` | Canonical website schema and committed migrations | Prisma migrations only; never production schema-push. |
| `bot` | Telegram handlers, services, jobs and bot-owned delivery state | No direct access to website SQLite or credentials. |
| `tests`, `bot/tests` | Web and bot regression suites | Keep negative security and behavior tests. |
| `ops` | Single-instance deployment, backup, restore and rollback guidance | No production claim until host rehearsal. |

Detailed module ownership is in [docs/system-design.svg](docs/system-design.svg). For task-specific files and test pairs, use [docs/AI_CONTEXT_MAP.md](docs/AI_CONTEXT_MAP.md).

### Architecture pattern and security acceptance

Use a **feature-first modular monolith**. Keep Next.js routes thin; delegate behavior to capability services and server-only Data Access Layer (DAL) modules. Domain rules must not depend on Next.js, Prisma, HTTP, UI, environment variables or vendor SDKs. React Server Components are the default; client components require a concrete interaction need.

The security target is **OWASP ASVS 5.0 Level 2**; this is a target, not a certification or compliance claim. Enforce authorization in trusted services and DAL queries. Add negative security tests for unauthorized roles, wrong ownership, self-approval, revoked/expired sessions, missing entitlement, malformed input and private/public leakage as applicable.

### Safe change strategy

Trace imports, callers, route registration, jobs, styles, tests, migrations and runtime usage before moving or deleting files. Do not split files solely by line count. Preserve transaction boundaries, audit/revision behavior, public URLs, cache and authorization semantics. Prefer small, reversible changes; update architecture tests when ownership boundaries change.

### Data and implementation rules

- Website is the canonical owner of Members, roles, Alpha Plus entitlement, editorial content, Opportunities, Calls and results.
- Bot owns Telegram delivery and notification preferences; integrations use versioned authenticated APIs/events, idempotency and retry/outbox patterns.
- Production SQLite requires one application instance, absolute persistent storage, WAL/readiness checks and tested encrypted off-host backups.
- Financial values remain exact decimal strings/TEXT; never use JavaScript floating-point arithmetic for financial calculations.
- DAL modules are server-only; public/member DTOs are minimal and filtered before leaving the trusted server.
- Rich text uses the existing validated versioned JSON document model. Do not add raw HTML or `dangerouslySetInnerHTML`.
- Keep environment reads behind `src/lib/env.ts`; never expose secrets through `NEXT_PUBLIC_*`.
- Do not add dependencies, schema models, environment variables, migrations or services without a concrete approved requirement.
- Trace callers, imports, styles, tests and runtime references before moving or deleting anything. Avoid large speculative refactors.

## 5. Localization, UX and discoverability

- Public Persian is the default unprefixed route and RTL; English uses `/en` and LTR. Legacy `/fa/*` aliases redirect to canonical Persian paths.
- Locale must be derived from the canonical path and trusted proxy headers, never from arbitrary client-supplied headers.
- Admin language preference is separate from public content locale.
- Keep user-facing text in the existing typed message dictionaries; avoid scattered hard-coded Persian/English strings.
- Preserve both Light and Dark themes and the current approved brand assets.

Load [docs/UX_CONTRACT.md](docs/UX_CONTRACT.md) only for design, page, interaction, responsive, accessibility or localization UX work. Load the [SEO, GEO and AEO contract](docs/SEO_CONTRACT.md) only for metadata, canonical, robots, sitemap or discoverability work.

## 6. MVP delivery roadmap and Telegram integration program

The current phased integration plan is [docs/UNIFIED_INTEGRATION_PLAN.md](docs/UNIFIED_INTEGRATION_PLAN.md); it is a planning reference, not an instruction to bypass the active bot phase.


Bot integration stays disabled until a separately reviewed adapter and contract exist. The optional [Mini App account adapter](ops/README.md#telegram-mini-app-account) registers verified Telegram identities, reads website Alpha Plus grants in both clients and allows explicitly mapped bot administrators to enter their existing website panel. It requires explicit server configuration and is off by default. The long-term unified website/Telegram program is documented in [docs/UNIFIED_INTEGRATION_PLAN.md](docs/UNIFIED_INTEGRATION_PLAN.md). It is a specialized planning/architecture reference, not permission to skip phases or activate production integration. The immediate bot task is recorded in [HANDOFF.md](HANDOFF.md); do not infer the current phase from old commit text in other files.

Key target: website owns canonical identity, roles, entitlements and product records; bot owns Telegram delivery/preferences and calls authenticated website interfaces. Never trust `initDataUnsafe`, raw Telegram IDs or chat membership as proof of identity/entitlement. Never share the website database or bot token.

## 7. Verification and change discipline

Use existing scripts only:

```sh
npm ci
npm run db:validate
npm run db:generate
npm run db:deploy       # isolated/local test database only
npm run db:check-drift
npm run typecheck
npm run lint
npm test
npm run build
npm run test:admin-auth # when Admin/Member/auth/browser-smoke paths are affected
```

Bot checks (from `bot/`): install `requirements.txt`, run `python -m compileall -q main.py signal_bot tests tools`, then every `tests/test_*.py`. CI runs website and Bot Regression separately.

For trust-boundary changes, test denied roles, wrong ownership, self-approval, expired/revoked sessions, missing entitlement, private/public leakage, malformed input and provider/database failures as applicable. For UI changes, inspect real browser screenshots at affected locales, themes and widths; build success alone is not visual acceptance.

Work directly on `main` as owner-authorized. Use a fresh expected-head lease, small coherent commits and no force-push. Never claim a deployment, live email delivery, WCAG certification or independent security review from CI.

## 8. Current verified state and immediate next task

**Integration status:** See [the implementation review](docs/UNIFIED_INTEGRATION_PLAN.md#implementation-review) for P0–P12 coverage and remaining synchronization work. The website owns Alpha Plus. Use the [tmux updater](ops/README.md#telegram-and-website-in-tmux) to migrate bot and meme into a single memeland session with independent supervisors and a health monitor. The [single-host updater](ops/README.md#automatic-telegram-setup-and-updates) derives internal credentials and provisions distinct Telegram owners from ADMIN_IDS. With TELEGRAM_SYNC_KEY configured, bot VIP operations and Call intake use the website. The bot consumes durable website changes. See the [activation and recovery procedure](ops/README.md#vip-and-call-synchronization). Live Telegram acceptance remains open.

**Historical baseline:** `3c76c92d7e6efdda7b12516cfca03bffd7544f2a` — [commit](https://github.com/MehdiGhouryani/Memeland_website/commit/3c76c92d7e6efdda7b12516cfca03bffd7544f2a). Exact-head CI [run 49855935429](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49855935429) completed successfully: website verification and Bot Regression both passed, including database/migration/drift and encrypted restore checks, typecheck, lint, tests, production build, browser smoke and accessibility scans. The current bot-hardening change requires its own exact-head CI before acceptance.

**Bot phase:** P2.3 access foundation is in place; P2.4 handler/menu decomposition is still open. The latest verified baseline before the current bot-hardening change is [`3c76c92`](https://github.com/MehdiGhouryani/Memeland_website/commit/3c76c92d7e6efdda7b12516cfca03bffd7544f2a), with [exact-head CI run 49855935429](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49855935429) passing website and bot jobs. Runtime handler registration is `bot/signal_bot/handlers/registration.py` (not the empty `handlers/__init__.py`). The active focus is one permission policy for membership-admin access, safe VIP callback/state lifecycle, and the remaining registered handler graph. Transitional `site.auth`, `site.vip` and `site.feature_controls` adapters must remain until callers are migrated through reviewed website API ports. [Current bot handoff](HANDOFF.md).

**Website/product baseline:** the public site, CMS, Member/Alpha Plus and Call workflows have substantial implemented foundations. Performance calculation/public reporting and live market data are not implemented. Do not confuse an evidence inventory with a completed performance product.

**Release status: HOLD.** No verified production host, canonical HTTPS origin, persistent production database, off-host restore rehearsal, production secrets or real OTP delivery is recorded. Human accessibility/workflow acceptance and independent security review remain release gates. Use [docs/MANUAL_RELEASE_ACCEPTANCE.md](docs/MANUAL_RELEASE_ACCEPTANCE.md), [docs/PRODUCTION_READINESS_PROGRESS.md](docs/PRODUCTION_READINESS_PROGRESS.md) and [ops/README.md](ops/README.md) when doing release work. These dated evidence documents are not live status sources.

**GitHub state:** the latest branch listing showed only `main` and marked it protected; the available integration could not expose the detailed branch-protection rules. Do not infer force-push, deletion, PR or review settings without a fresh owner-side check.
