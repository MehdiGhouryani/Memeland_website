# Architecture

## Systems of record
- Website PostgreSQL: website admins, editorial content, project profiles, revisions, explicit public-approval state, and website audit events.
- Existing bot SQLite: operational bot data and user/VIP state. It remains untouched by this project.

## Integration boundary
The website must never open the bot SQLite database, mount its volume, or share its credentials. It consumes only a versioned HTTPS API exposed by a bot-side adapter in a later, separately reviewed change. Integration is disabled by default.

When enabled later: use a dedicated machine identity; allowlist read-only endpoints and fields; enforce TLS, timeouts, response limits, schema validation, and rate limits; require stable event IDs and idempotent ingestion; quarantine malformed records; import only explicitly public-approved data; retain provenance; reconcile periodically; provide a kill switch. Bot downtime must not break public pages.

## Performance reporting
Records remain private until reviewed and approved. Store entry/exit, direction, timeframe, fees, outcome, timestamps, and methodology version. Do not silently drop open, cancelled, or losing records. Aggregates disclose inclusion rules, sample size, period, and calculation method.

## Security
Server-side authentication and role checks. Least privilege roles OWNER, EDITOR, ANALYST. Secrets never use NEXT_PUBLIC_. Public queries filter published/approved state at the database boundary. Validate external and admin inputs. Audit admin actions. Add CSRF protection and rate limits before production.

## Deployment
Deploy Next.js and PostgreSQL independently of the bot. Use managed PostgreSQL with TLS and automated backups. Run migrations as a release step, not at application startup.