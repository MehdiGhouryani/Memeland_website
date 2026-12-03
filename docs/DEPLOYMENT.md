# Deployment Guide

## Runtime
Use Node.js 22 LTS (minimum supported by the selected Next.js toolchain is documented by upstream Next.js). Deploy the website independently from the Telegram bot.

## Environment
Copy .env.example to .env.local for local work. Production secrets must be set in the hosting provider's encrypted environment settings. Never commit .env files.

- DATABASE_URL: website PostgreSQL runtime connection.
- DIRECT_URL: direct PostgreSQL connection for migrations.
- AUTH_SECRET: cryptographically random secret, minimum 32 characters.
- BOT_INTEGRATION_ENABLED: keep false until the integration contract is implemented and reviewed.

## Database
Create a dedicated PostgreSQL database for this website. Do not reuse the bot SQLite database or bot credentials. Apply migrations in the release pipeline using npm run db:deploy after migrations have been generated and reviewed.

## Release gate
CI must pass schema generation, typecheck, lint, and production build. Configure domain, HTTPS, backups, restore test, monitoring, and legal pages before public launch. No production deployment is configured by this repository yet.