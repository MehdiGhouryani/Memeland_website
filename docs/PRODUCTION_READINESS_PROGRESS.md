# Release evidence and defect ledger · 2026-12-15

> **Historical evidence ledger:** entries below record release evidence and defects as of their stated dates (the latest section here is 2026-12-15). Do not use copied commit IDs or CI run IDs as current state. Refresh `main` HEAD and CI; [PROJECT.md](../PROJECT.md) is the current status source.

**Decision: HOLD.** Homepage visual scope is closed on the tested commit `699b8e0`. No live deployment, DNS, production database or email provider change was made. Production sign-off remains blocked by manual accessibility review, independent security review and host/operations evidence.

## Repository housekeeping close-out — 2026-12-15

- Deleted 45 historical/closed branch refs after preflight verified every audited SHA and confirmed zero open PRs. GitHub API verification confirmed that only `main` remained after the cleanup.
- Reviewed and retired `feat/light-theme-rebased`. Its theme toggle, semantic Light palette, public/Admin controls and test coverage are superseded by the current `main` implementation, which uses a server-hydrated theme preference, includes standalone Admin login coverage and has broader theme/contrast regression checks. The older branch also contained a self-referential CSS token that the current tests explicitly reject.
- Current repository state: one branch (`main`), zero open PRs. The temporary deletion workflows were removed after execution. The PowerShell cleanup helper is retained as an audit record only.
- Repository settings are still pending owner action: `main` protection is disabled, automatic head-branch deletion is disabled, and merge commits, rebase and squash remain enabled.
- Latest full successful CI is [run 49611921300](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49611921300) on test commit `39703d0`, verifying security fix `105e5d2`: 55/55 steps, 276/276 tests, zero npm audit vulnerabilities, database validation/deploy/drift and encrypted restore checks, typecheck, lint, production build, authenticated Admin/Auth + Member OTP E2E, forged-origin and same-site cross-origin write rejection, 256 axe samples with zero findings in selected rules, and all six evidence artifacts.

## Homepage visual close-out — 2026-12-15

- Replaced the previous DEX-style frog artwork at `public/brand/memeland-hero-frog.webp` with the owner-approved 896×504 WebP (28,546 bytes): relaxed green mascot, purple hoodie, illustrative meme-coin characters and floating island. It keeps the existing 16:9 image slot; the palette is designed to sit on both light and dark page themes. No wordmark, product copy, market data or CTA is embedded; the real site `BrandMark` remains the primary brand identity.
- [CI run 49392984658](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49392984658) tested `699b8e01b01e964f4a6fd08947bf6ece3b4dce00` and completed successfully: 275/275 tests, zero npm audit vulnerabilities, TypeScript, ESLint, production build, authenticated browser smoke and accessibility checks all passed. Next.js and npm caches were restored successfully.
- The homepage visual archive contains 16 real Chromium screenshots: Persian/English × light/dark × 320, 360, 390 and 1440px. The latest CI archive contains 463 Chromium screenshots compressed from 139.0 MiB to 35.6 MiB (74.4% smaller). The public/member and Admin accessibility archives each contain 128 samples (32 routes × two themes × two widths) with zero findings in the selected axe rules. A visual spot-check of Persian desktop and mobile views found no obvious clipping or overflow. This is automated/spot-check evidence, not a full WCAG certification or manual assistive-technology review.
- The latest browser lab covered 19 routes (12 desktop, 7 mobile); all returned HTTP 200. Desktop LCP median/p75/max: 124/132/152ms; mobile throttled 4G + CPU×4 LCP median/p75/max: 992/1,004/1,304ms. CLS max was 0.007 desktop and 0.045 mobile. The homepage hero transferred 21.8KB desktop and 11.8KB mobile. These are repeatable local CI measurements, not field Core Web Vitals; INP and real-user data are not measured.
- The screenshot environment uses synthetic CI seed content. Text such as “CI Project Workflow Coverage” in the updates section is test data, not evidence that the same content exists in Production.
- Remaining non-blocking dependency warnings: `prebuild-install@7.1.3` is deprecated; `eslint-plugin-import@2.32.0`, `eslint-plugin-jsx-a11y@6.10.2` and `eslint-plugin-react@7.37.5` do not yet declare ESLint 10 in their peer ranges. Lint passes, but the peer compatibility should be resolved with supported plugin releases or a supported ESLint major rather than silencing the warnings.
- No VPS, DNS, HTTPS, production database or email provider changes were made. Homepage visual close-out does not change the overall release HOLD decision.

## Defects

| ID / priority | Scope and reproduction | Cause and correction | Status and verification | Main commit |
| --- | --- | --- | --- | --- |
| DB01 P1 | Run snapshot inspection after removing MemberEntitlement or the immutable observation trigger | Five legacy table names were insufficient. Compare release SQL for tables, indexes and triggers on backup and restore. | VERIFIED · full-chain WAL restore, missing objects, wrong key, tampering and no-overwrite tests | 5354ac0 |
| ENV01 P1 | Set CI origin exception on a public production origin | The switch lacked an environment constraint. Require CI and the reserved test origin together. | VERIFIED · release-env negative and positive fixtures | 1ae03e0 |
| ENV02 P1 | Supply identical member and admin signing values | Independent length checks permitted key reuse. Reject equal values at production startup. | VERIFIED · release-env tests | 1ae03e0 |
| OPS01 P1 | Review deployment with no scheduled snapshot job | No packaged service or schedule. Added systemd templates, mounted storage check, recovery steps and alert criteria. | IMPLEMENTED · unit syntax and local CLI tested. Host activation BLOCKED | 5888c63 |
| UX01 P2 | Delay web fonts at 390px on Opportunity and Call detail | Metadata wrap could add a 29.6px row. Give time its own line below 481px and permit long text wrapping. | VERIFIED · delayed-load metadata stayed 93px on both fixtures | 7523ea5 |
| PERF01 P2 | Cold English routes transferred the entire Inter font | Deliver a variable Latin subset first, with extended script fallback and payload limits. | VERIFIED · nine English routes at 390px and font cmap validation | 7523ea5 |
| QA01 P2 | Check existing smoke targets for narrow screens and draft-only views | Existing screenshot passes could miss narrow overflow or a redirect after publication. Check six widths and verify draft path before transition. | VERIFIED · expanded Playwright smoke with isolated fixtures | b6e3b1a |
| CI01 P2 | Compare workflow checkout with event commit while main advances | Branch reference could drift. Pin checkout to event SHA and pin Playwright. Run restore and drift gate. | VERIFIED · run 49009619385 on b582bdc passed all 47 steps | 19d830f |
| DEV01 P3 | Run production build and lint on the original checkout | JSX setting rewritten by Next, unused role type, intentional standalone error CSS. Align JSX mode, remove type and document the scoped lint exception. | VERIFIED · build and zero-warning ESLint | 1ae03e0 |
| DEV02 P3 | Run browser tests then inspect git status | Local browser artifacts appeared as untracked files. Ignore the generated output directory. | VERIFIED · git status after smoke | 1ae03e0 |
| DB02 P1 | Drop the migration ledger or mark an applied migration unfinished in an isolated copy | SQL objects alone could pass while readiness failed. Check the complete active migration set and checksums before publication. | VERIFIED locally · invalid backups and an encrypted legacy archive rejected. CI now uses the restored file for browser tests. | 0f43d2e, 193f90b |
| CSRF01 P1 | Submit a state-changing Admin API request from an untrusted or same-site sibling origin | Custom Admin APIs enforced sessions and roles but did not consistently validate request origin. Check canonical `APP_URL` Origin and require `Sec-Fetch-Site: same-origin` when present for JSON writes and bodyless workflow actions; keep loopback allowance restricted to isolated CI. | VERIFIED · forged-origin JSON PATCH, bodyless POST and same-site cross-origin POST returned 403 without state changes; static contract covers all 17 bodyless mutation routes; full CI passed | 105e5d2 |
| PERF02 P2 | Replay an empty report, omit mobile or replace a route with a duplicate | Medians alone missed incomplete reports and individual regressions. Require both profiles and each named fixture with per-route limits. | VERIFIED · previous CI JSON passed, negative fixtures rejected | 38cb5b1 |
| A11Y01 P2 | Compare visible menu, count, brand and language text to accessible names | Explicit names omitted displayed content. Derive names from rendered text and retain contextual labels for screen readers. | VERIFIED locally · 128 authenticated workspace scans, both themes, 320 and 1440px | 193f90b |
| UX02 P2 | Edit email while OTP send is delayed, then retry after failure | The displayed address could differ from the request. Freeze pending input, clear outdated feedback, retain code on failed resend and refocus after success. | VERIFIED locally · delayed responses and recovery in both languages and themes | f58388d |
| UX03 P2 | Cancel a role change in Team | An uncontrolled selection could retain the attempted role. Bind it to the persisted value. | Implemented · browser cancellation check | See file history |
| UX04 P2 | Submit a member invitation while editing the directory forms | Shared progress labels and editable in-flight fields could mislead operators or discard edits. Lock submitted fields, identify the active form and clear stale feedback. Protect Team creation fields as well. | Implemented · delayed validation checks on invitation and grant | See file history |
| UX05 P2 | Paste a grouped six-digit code | Native maxlength truncated input before normalization. Apply the length limit after digit conversion and separator removal. | Implemented · mixed digits, leading zero and focus recovery | See file history |
| UX06 P2 | Submit just one Market filter | Empty GET controls invalidated the entire query. Normalize empty selections before validation, retain channel on reset and show applied criteria above results. | Browser regression covers touch, both directions, single risk selection and reset | See file history |
| UX07 P2 | Change language on filtered Market results | The pathname-only fallback lost the query. Supply canonical links for both languages from the validated Market state. | Touch suite checks risk and channel in the alternate link | See file history |
| PERF03 P2 | Inspect mobile navigation and error boundary imports | Both pulled the bilingual page catalog into client code. Render navigation labels on the server and isolate runtime messages. | Server-only import guard and browser lab | See file history |
| PERF04 P2 | Persian Home under throttled mobile font loading | At 932403c the title lost two lines and shifted artwork 85px (CLS 0.089). Bound the title measure and compare fallback with Estedad at four widths. | Browser font regression and lab | See file history |
| UX08 P2 | Filter Opportunities by type alone or symbol alone, then switch language | Empty GET fields rejected the query and locale links dropped the selection. Normalize blanks and build alternate links from validated filters, search and page. | Touch regression for both directions | See file history |
| SEO01 P2 | Compare directory page two metadata with page two results | A one-item metadata lookup used a different offset from the 24-item page. Share pagination inputs across Research, Opportunities and Updates. | Directory contract tests | See file history |
| UX09 P2 | Rename a new draft after editing its URL | Title changes overwrote custom slugs in three editors. Stop suggesting after manual input. | Article, opportunity and call browser checks | See file history |
| UX10 P2 | Save a draft on a slow connection | Changes during submission could lose their unsaved warning. Freeze five editing forms, require a response ID and bring errors into view. | Delayed incomplete response and real field validation in Chromium | See file history |
| UX11 P2 | Switch between public directories and admin publishing | Technical labels obscured articles and projects. Use plain labels across languages and admin forms without changing URLs or stored content. | Mobile tab text, link targets, 320px text spacing and admin navigation checks | See file history |
| UX12 P2 | Read the same signal on Persian Market and project pages | Project cards exposed raw English labels and forced LTR layout. Share translated risk and horizon, isolate prices and localize counts and pagination. | Bilingual browser assertions on cards and article footers | See file history |
| PERF05 P2 | Render lists and hydrate team dates outside UTC | Repeated Intl construction per row and local-time team labels. Reuse UTC presets and label team timestamps. | Locale parity test and Tehran browser check | See file history |
| PERF06 P2 | Open editors or search for references | Four or five unused usage aggregates per batch. Select only ID, title and publisher using the same permission and query rules. | Compare ordered rows and JSON bytes on the same 50 fixtures | See file history |
| UX13 P2 | Change search while loading or search with pinned references | Locked input blocked corrections and pinned sources hid empty results. Cancel obsolete requests, retain selections and show empty feedback. | Mobile delayed search and no-match test | See file history |

Thirty-one tracked findings across six P1, twenty-three P2 and two P3 items. Host activation remains blocked. No database schema change or product feature added.

## Follow-up evidence

- [Run 49126132127](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49126132127) tested `460a75a6f242a76d4fa24053f9b339cb040dcb3e` and completed successfully: 51 workflow steps and 267 passing tests. The run published all five expected artifacts. I inspected both accessibility archives: 128 Admin samples over 32 workspace paths, and 128 public/member samples over 32 paths; both reports contain zero findings across their recorded viewport/theme combinations. This is automated selected-rule coverage, not a complete WCAG review.
- The same run's performance report measured 12 desktop and 7 mobile routes. Median encoded static assets were 367,325 bytes desktop and 323,897 bytes mobile; median JavaScript was 151,394 bytes in both profiles. Mobile LCP ranged from 928 to 1,008 ms and CLS from 0 to 0.011 in this lab run. Desktop CLS peaked at 0.048 on Persian Home. These values are a synthetic baseline, not a before/after improvement claim or field performance result. No new functional defect was confirmed in this review, so no code change is recorded from these measurements.

- [Run 49039038156](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49039038156) passed 51 steps and 261 tests at 26d5812. Five archives passed integrity checks. Both 128-scan matrices contained zero reported violations. The other archives held 441 screenshots, 19 route measurements and 42 bundle files. This predates UX03–UX05.

- Local tests passed 261/261 with the public matrix contract. The new CI gate requires 32 public and member scenarios in two themes at 320 and 1440px. The OTP UI checks simulate send and verification responses. The account views use the signed-in test member. Missing or duplicate samples and reported violations fail the gate.
- [Run 49012298029](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49012298029) tested 9de31e9. All 49 steps and 260 tests passed. Its four archives included 441 screenshots, 19 lab samples, client bundles and 128 authenticated Admin scans with no selected-rule violations. This run predates the public scan gate.

- [Run 49009619385](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49009619385) tested b582bdc. The log confirmed 256 passes, no skips, and 47 successful steps. The three downloaded archives contained 441 decodable PNGs, one performance report with 19 samples, and 42 client bundle files. This evidence predates the new gates.
- Local follow-up tests passed 260/260, including migration rollback history, rejection of incomplete snapshots, missing performance fixtures and the accessibility matrix. The production build, TypeScript and zero-warning ESLint passed. The job now tests readiness and content workflows on the restored database.
- The authenticated workspace scan found 220 repeated label mismatch instances in 66 of 128 samples before correction. After correction axe-core 4.14.1 reported zero violations in the selected WCAG A/AA rules across the matrix. An additional 28 local checks covered home, Market and login screens. These checks do not certify WCAG conformance or every role and interaction. The CI report is memeland-admin-accessibility.
- Payload limits per named fixture are 200,000 JS bytes, 25,000 CSS bytes and 165,000 Persian or 255,000 English font bytes. The existing median limits also apply. Changing fixtures requires reviewing these thresholds.
- A local rehearsal ran 96 successful public requests with four concurrent visitors against a restored synthetic database. Median duration was 45ms and p95 was 137ms on loopback. After stopping the candidate, a prior local build passed readiness and served /en on a separate restore. This small read-only workload does not establish production capacity or recovery time.

## Original local verification


- Node 22.24.0, npm ci, npm ls, npm audit (zero reported), Prisma validation, client generation, 12 migrations, no schema drift, TypeScript, ESLint with zero warnings, 256 passing tests without skips, production Next build. npm audit is dependency evidence only.
- Browser runs used Playwright 1.66.0 with a locally supplied Chromium executable because the default browser download was unavailable. CI uses its own Chromium installation. Owner, editor and analyst checks, content workflows, source usage, revisions, member OTP, session changes, sign-out failure recovery and entitlement checks used synthetic data. Resend was mocked.
- Public and login scans at 320px included 58 route/theme/locale cases and at 360px another 42. No violations were returned for the selected axe WCAG A/AA tags. At 320px the first Tab reached a focus-visible link in all 58. All 28 discovered same-origin link destinations returned below 400. The Calls archive redirects. Reload and browser history on a research search restored the correct page and query in both languages after waiting for navigation to settle. Instant history during loading was not conclusively verified.
- Width checks resize to 320, 360, 390, 768, 1024 and 1440px. Admin stays English. Resize checks are automated overflow checks, not a complete manual visual or assistive technology review of each state.
- Contact and Track Record returned noindex, follow. Health, readiness, robots, sitemap, sitemap index and sampled public paths returned 200. The domain used was memeland.test. No production indexing request was made.
- A real encrypted CLI round trip on a fresh Prisma database restored 35 tables including the migration ledger. Files were mode 0600. Drift was empty. In a separate copy, readiness changed from 200 to 503 when MemberEntitlement was unavailable and back to 200 after repair and again after process restart. SIGTERM was exercised without a traffic drain load test.
- See the [inventory](PRODUCTION_READINESS_AUDIT.md) for baseline, [operations guide](../ops/README.md) for rollout and rollback and [main changes](https://github.com/MehdiGhouryani/Memeland_website/compare/c083b607abae17e2c079a719f1223c5778237094...19d830f2d5cf1989d9dad2669d37b6f21a8352c8) for implementation files.

## Date formatting

Local Node 24.24 microbenchmark against ae32301, median of seven alternating runs after warmup, 1,200 hourly ISO timestamps starting at 1750000000000 ms, medium UTC style. Persian went from 196.0 to 2.7 ms and English from 180.2 to 1.7 ms with identical strings. This measures formatting only. Browser load times need separate evidence.

## Performance comparison

Chromium 158.0.8127.0, cold contexts, 1440×900 desktop or 390×844 mobile with simulated 150ms latency, 1.6Mbps down and 4× CPU slowdown. Timing varies with runner load. Median first-view encoded bytes follow.

| Metric | Before | After |
| --- | ---: | ---: |
| Desktop static assets | 447448 | 377686 |
| Desktop fonts | 250812 | 180880 |
| Mobile static assets | 334093 | 334263 |
| Mobile fonts | 138844 | 138844 |
| JS, both | 162985 | 162985 |
| CSS, both | 18346 | 18516 |
| English home fonts | 362780 | 222916 |
| Mobile Opportunity FA CLS | 0.170 | 0.002 |
| Mobile Call EN CLS | 0.140 | 0.000 |

The original Inter file remains available for 1,658 additional code points. Mixed-script text can download both fonts. Persian-only median bytes did not decrease. The lab gate checks profile medians for valid nonzero JS, CSS and font measurements up to 190,000, 23,000 and 220,000 bytes respectively. The final measurements passed the budget function, executed separately against the saved JSON. The browser suite wrote 441 PNG files in the reused output directory. They are local QA artifacts and may contain synthetic records.

| Final profile | Fixture | TTFB ms | LCP ms | CLS | Font bytes |
| --- | --- | ---: | ---: | ---: | ---: |
| desktop-unthrottled | home-fa | 47.9 | 408 | 0.002 | 138844 |
| desktop-unthrottled | home-en | 14.2 | 108 | 0.000 | 222916 |
| desktop-unthrottled | research-fa | 17.4 | 116 | 0.001 | 138844 |
| desktop-unthrottled | research-en | 15.5 | 128 | 0.000 | 222916 |
| desktop-unthrottled | article-detail-en | 17.3 | 88 | 0.000 | 222916 |
| desktop-unthrottled | opportunities-fa | 12 | 116 | 0.001 | 138844 |
| desktop-unthrottled | opportunity-detail-fa | 15.6 | 124 | 0.001 | 138844 |
| desktop-unthrottled | opportunity-detail-en | 19.2 | 140 | 0.000 | 222916 |
| desktop-unthrottled | market-fa | 11.8 | 120 | 0.001 | 138844 |
| desktop-unthrottled | market-en | 22.4 | 152 | 0.000 | 222916 |
| desktop-unthrottled | call-detail-en | 15.6 | 132 | 0.000 | 222916 |
| desktop-unthrottled | updates-fa | 16.7 | 152 | 0.000 | 138844 |
| mobile-4g-cpu4 | home-fa | 150 | 1096 | 0.003 | 138844 |
| mobile-4g-cpu4 | home-en | 150.1 | 960 | 0.000 | 222916 |
| mobile-4g-cpu4 | research-fa | 150.1 | 1140 | 0.042 | 138844 |
| mobile-4g-cpu4 | opportunity-detail-fa | 150 | 980 | 0.002 | 138844 |
| mobile-4g-cpu4 | market-fa | 150 | 1012 | 0.002 | 138844 |
| mobile-4g-cpu4 | call-detail-en | 150.1 | 872 | 0.000 | 222916 |
| mobile-4g-cpu4 | updates-fa | 150 | 1028 | 0.006 | 138844 |

## Release gates and outstanding evidence

| Gate | Status | Required evidence or action |
| --- | --- | --- |
| A · repository | PARTIAL | Route inventory and fixes published; all stale refs removed and only `main` remains. No exhaustive module-by-module or independent security sign-off. |
| B · UI | PARTIAL | Execute [manual release acceptance](MANUAL_RELEASE_ACCEPTANCE.md): screen-reader checks in both languages, keyboard order, 200% zoom, high contrast, reduced motion and supported devices. Automated checks target the OWNER workspace, public pages, login recovery and member accounts. Manual review across roles is pending. |
| C · workflows | TESTED | Local role, entitlement and content smoke passed. Complete human acceptance of workflows on staging including expired OTP, provider errors and unsaved form history transitions. |
| D · engineering | PARTIAL | Full CI [run 49611921300](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49611921300) passed on `39703d0` (security fix `105e5d2`): 55/55 steps, 276/276 tests, zero npm audit vulnerabilities, DB/restore checks, typecheck, lint, build, authenticated E2E with forged-origin rejection, 256 axe samples with zero selected-rule findings and six evidence artifacts. Independent application security review remains required before sign-off. |
| E · operations | BLOCKED | Select a host, provision persistent disk and off-host storage. Exercise timed backup, independent restore, alert routing, rollback and traffic drain on the actual host. Agree recovery objectives and run representative load tests. |
| F · release | BLOCKED | Configure domain, HTTPS and secrets outside Git, verify real email delivery and approve legal, contact and editorial copy. Recheck canonical and sitemap hosts. Do not publish performance claims until the owner approves evidence and methodology. |
| Real-user performance | NOT APPLICABLE locally | Collect field INP and other Web Vitals only after authorized rollout and sufficient traffic. |

No external accounts, production secrets, domain or staging host were supplied. Do not deploy based on this report alone.
