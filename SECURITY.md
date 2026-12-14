# Security policy

## Supported code

The latest state of the default `main` branch is the maintained development line. No production release or long-term support window is currently declared.

## Reporting a vulnerability

Please do not publish exploitable details, credentials, personal data, database contents or proof-of-concept payloads in a public issue.

If private vulnerability reporting is enabled for this repository, use GitHub's **Security → Report a vulnerability** flow. If that option is unavailable, contact the repository owner privately through GitHub and include only the minimum information needed to reproduce and assess the issue.

A report should include the affected commit or version, impact, prerequisites, a minimal reproduction, and any safe mitigation. Allow time for triage and a coordinated fix before public disclosure.

## Security boundaries

- Never commit secrets, real `.env` files, production databases, backups, session material or OTPs.
- Keep Admin and Member identities, sessions and secrets separate.
- Treat server-side authorization and published-only data access as mandatory boundaries.
- Do not use synthetic CI data or mocked email as evidence of production security or delivery.
