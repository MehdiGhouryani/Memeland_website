# Security Checklist

## Admin launch
- [ ] Secure session authentication; Argon2id password hashing.
- [ ] OWNER / EDITOR / ANALYST authorization on every server action and route.
- [ ] CSRF protection and login rate limits.
- [ ] Audit logs for login, edits, publication, and approvals.
- [ ] Secure cookie flags, session rotation and revocation.
- [ ] Sanitize rich text and test authorization boundaries.

## Public launch
- [ ] Production secrets and HTTPS.
- [ ] Database backup and restore test.
- [ ] Error monitoring without secret/private-data logging.
- [ ] Reviewed Content Security Policy.
- [ ] Dependency and lockfile review.
- [ ] Verify every public claim and performance record.
- [ ] Privacy notice, terms, risk disclosures, contact details.
- [ ] SEO, sitemap, robots, accessibility.

## Bot integration gate
- [ ] Confirm exact source fields and lifecycle.
- [ ] Dedicated read-only adapter in separate reviewed change.
- [ ] Allowlist public-safe fields only.
- [ ] Test retries, duplicates, ordering, partial failure, revocation, tombstones.
- [ ] Keep disabled until security review and owner approval.