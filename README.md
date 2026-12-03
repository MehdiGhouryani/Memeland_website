# MEMELAND — Official Website

A standalone, English-first editorial and research website for the MEMELAND brand.

## Product principles

- Build trust through research, transparent methodology, and verifiable track records.
- Do not present the public website as a signal-selling landing page.
- Keep the existing Telegram bot operationally independent and unchanged.
- Publish only explicitly approved, public-safe data through a versioned integration API.
- Never expose private Telegram identities, VIP membership data, credentials, or internal moderation data.

## Planned stack

- Next.js App Router, React, TypeScript
- Tailwind CSS
- PostgreSQL (Neon is the initial managed-hosting candidate)
- Prisma ORM and versioned SQL migrations
- Dedicated admin authentication and role-based authorization
- Zod validation, server-only integration credentials

## MVP sections

1. Home — brand positioning, latest research, selected projects, methodology.
2. Research — market analysis, education, project research.
3. Projects — curated project profiles with risks and update history.
4. Track Record — transparent, methodology-backed historical performance.
5. About — team, research standards, disclosures.
6. Admin — private editorial workspace for content, projects, and approved performance records.

## Architecture boundary

The website owns its PostgreSQL database. The current bot remains the system of record for its operational data. Integration is performed through a narrow, authenticated, read-only API contract and an event/outbox adapter where appropriate. The website must not connect directly to the bot's SQLite files or share its database credentials.

## Local development

Requirements: Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

The app will be available at http://localhost:3000.

## Project status

The initial repository foundation and product/architecture contracts are being established. Integration with the live bot, production database credentials, admin account provisioning, and deployment are intentionally not enabled by default.
