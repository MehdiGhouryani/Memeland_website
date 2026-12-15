# Manual release acceptance

**Status: NOT STARTED — staging and human sign-off required.**  
**Tested application code:** `d61435e`  
**Latest full CI evidence:** [run 49605888568](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49605888568)

This checklist is for a controlled staging environment with synthetic data. It is not permission to deploy, contact real members, or change production services.

## 1. Entry conditions

- [ ] Owner confirms the target staging host, canonical domain, TLS termination and release SHA.
- [ ] Staging uses a fresh isolated database and synthetic accounts/content; no production database copy or real personal data.
- [ ] Node.js 22.12+ on the intended OS/architecture; exactly one application instance.
- [ ] Persistent SQLite volume and a separate off-host backup destination are mounted and writable by the service account.
- [ ] Production-shaped secrets are provisioned outside Git. Admin and Member secrets are distinct; CI placeholder values and loopback-origin exception are absent.
- [ ] A verified email sender/domain is configured for staging, with a controlled test inbox.
- [ ] The exact release has passed CI, migration validation, drift checks, encrypted backup/restore and production build.

**Stop** if any entry condition is missing. Do not use the live domain or real member accounts for rehearsal.

## 2. Visual, responsive and accessibility acceptance

Use actual browser builds, not only CI screenshots. Record browser/OS and test both themes.

- [ ] Public Persian RTL and English LTR: Home, Market, Research, project/article detail, Opportunities, Updates, About and Contact.
- [ ] Member Persian/English: login, OTP error/retry states, account view and private Call access.
- [ ] Admin English: dashboard, Article/Project/Opportunity/Call editors, source picker, revisions, audit, team and member management.
- [ ] Viewports: 320, 360, 390, 768, 1024 and 1440px; test 200% zoom and text enlargement.
- [ ] Keyboard-only: logical tab order, visible focus, skip/navigation behavior, Escape handling, dialogs, form errors, submit/pending/success feedback and focus restoration.
- [ ] Screen reader: labels, headings, landmarks, tables, status announcements, validation errors, language/RTL changes and dynamic content. Use at least one supported Windows screen reader/browser pair and one Apple/mobile pair where available.
- [ ] High-contrast/forced-colors and reduced-motion preferences.
- [ ] No horizontal overflow, clipped controls, hidden validation, unreadable long values, unsafe fixed-bottom navigation overlap or inaccessible hover-only actions.
- [ ] Verify image loading/cropping, empty states, loading states, failure states and footer/legal copy with approved real staging content.

**Acceptance:** no critical/serious accessibility blocker, no keyboard trap, no obscured primary action, and no content or control lost at supported widths. Automated axe results are supporting evidence, not WCAG certification.

## 3. Identity, permissions and content workflows

Use separate synthetic accounts for each role. Never share an Admin session with a Member session.

- [ ] Provision the initial OWNER through the documented CLI; verify duplicate provisioning is rejected safely.
- [ ] Admin sign-in, wrong password, sign-out, expiry, session revocation and re-authentication.
- [ ] Verify role and ownership boundaries for OWNER, reviewer and analyst; attempt direct URL/API access to forbidden actions.
- [ ] Create a draft, attach evidence, submit for review, approve with an independent reviewer, publish and verify public visibility.
- [ ] Verify self-approval is rejected; request changes, edit, resubmit, publish, archive and restore.
- [ ] Verify revision history and audit events are attributable and immutable.
- [ ] Verify each Project Update has its own source evidence and does not silently inherit parent sources.
- [ ] Member invitation and OTP: unknown email remains non-enumerating; invalid, expired and replayed codes fail; resend throttling and recovery work.
- [ ] Confirm OTP delivery to the controlled staging inbox; mocked CI email is not evidence of delivery.
- [ ] Grant Alpha Plus with expiry, verify private Call access, revoke it and confirm access is denied immediately.
- [ ] Verify Member and Admin cookies/sessions are isolated; no private content leaks through public pages, metadata, sitemap, JSON-LD, cache or feeds.

## 4. Security acceptance

- [ ] Independently review the application trust boundaries and all 51 explicit handlers, including origin/CSRF checks, input validation, authorization, ownership, rate limits and safe errors.
- [ ] Confirm a fresh CSP nonce per HTML response; no production `unsafe-inline` script or `unsafe-eval`; no CSP console violations.
- [ ] Verify baseline security headers and HSTS at the HTTPS edge; do not assume the application header config supplies HSTS.
- [ ] Verify Admin, Member, login, preview, draft and personalized API responses are private/no-store and never shared-cacheable.
- [ ] Verify Secure, HttpOnly and appropriate SameSite cookie attributes over HTTPS.
- [ ] Attempt cross-origin writes, IDOR, privilege escalation, self-approval, expired/revoked session reuse and access after entitlement revocation.
- [ ] Confirm logs and alerts contain no passwords, OTPs, cookies, tokens, secrets, private content or unnecessary personal data.
- [ ] Obtain an independent security review; CI tests are not a penetration test or certification.

## 5. Operations and recovery rehearsal

- [ ] Confirm one running Node process and persistent absolute SQLite path; verify database and WAL writes survive restart.
- [ ] Run migrations and drift check on a staging copy; verify readiness reports unhealthy state for missing required tables/migrations.
- [ ] Schedule encrypted backups to off-host storage. Store the encryption key separately from database and backup files.
- [ ] Restore a fresh backup to a new database path using the matching release and key; verify migration ledger, tables, indexes, triggers and representative records.
- [ ] Test wrong key, corrupted archive, existing destination/no-overwrite behavior and a failed restore without damaging the active database.
- [ ] Exercise SIGTERM, traffic drain, restart persistence, readiness/liveness monitoring and alert routing.
- [ ] Rehearse rollback to the previous release. Restore to a new file if schema compatibility is not proven; never overwrite the only known-good database.
- [ ] Verify TLS, canonical HTTPS redirects, trusted forwarding headers, DNS, external health checks, disk alerts and log rotation.
- [ ] Agree RPO/RTO and run a representative load test before production approval.

## 6. Content, legal and release approval

- [ ] Owner approves Persian/English copy, About/Contact identity, privacy/terms and required risk disclosures.
- [ ] Confirm no placeholder or synthetic CI content appears in public staging.
- [ ] Verify canonical URLs, hreflang, robots, sitemap index/partitions, noindex rules and social preview images against the final domain.
- [ ] Do not publish performance, return, regulatory, licensing or compliance claims without approved methodology and evidence.
- [ ] Owner explicitly approves release SHA, deployment window, rollback contact and go/no-go decision.

## 7. Evidence record

For every failed or passed item, record the date, tester, browser/device or environment, release SHA, steps, expected result, actual result and a sanitized screenshot/log reference.

| Gate | Current state | Sign-off |
| --- | --- | --- |
| Entry conditions | BLOCKED — staging host/secrets/inbox not supplied | Pending |
| Visual/accessibility | PARTIAL — automated matrices pass; manual review pending | Pending |
| Identity/workflows | PARTIAL — synthetic CI E2E passes; human staging acceptance pending | Pending |
| Security | PARTIAL — automated checks pass; independent review pending | Pending |
| Operations/recovery | BLOCKED — no staging host or off-host storage verified | Pending |
| Content/legal | BLOCKED — owner approval pending | Pending |
| Release decision | HOLD | Not authorized |

**Go-live rule:** every gate must be accepted by its responsible reviewer. Any unauthorized access, data loss, failed restore, OTP delivery failure, critical accessibility barrier or unexplained 5xx rate is an automatic no-go.
