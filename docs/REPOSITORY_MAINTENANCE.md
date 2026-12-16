# GitHub repository maintenance

**Audit date:** 2026-12-15  
**Repository:** `MehdiGhouryani/Memeland_website`  
**Default branch:** `main`
**Latest live verification:** 2026-12-16; only `main` is listed and no open PRs are known. The branch listing marks `main` as protected. The available integration returned no repository rulesets and denied detailed legacy branch-protection reads, so exact force-push, deletion, PR/review and direct-push rules remain unverified.

This document records repository mechanics and GitHub settings only. Product scope, implementation order and the current project task remain authoritative in [PROJECT.md](../PROJECT.md).

## Verified snapshot

### Original baseline snapshot

The following was read from GitHub before the maintenance batch (historical baseline, not current state):

| Item | Observed state |
|---|---|
| Default branch | `main` |
| Branches | 45 total, including `main` |
| Open pull requests | 0 |
| Open issues | 0 at audit time, before the housekeeping follow-up issue |
| Published GitHub Releases | 0 |
| Git tags | 0 |
| Active workflow files | 1 — `.github/workflows/ci.yml` |
| Branch protection | GitHub branch listing reported `protected: false` for all 45 branches, including `main` |
| Delete head branches after merge | Disabled |
| Merge strategies | Merge commits, rebase and squash all enabled |
| Auto-merge | Disabled |
| Workflow permissions | `contents: read` |
| CI concurrency | Already configured; superseded runs are cancelled |

The most recent successful CI run at audit time was [run 49392984658](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49392984658), testing application commit `699b8e0`. It reported 275/275 passing tests, zero reported npm audit vulnerabilities, successful typecheck/lint/build, authenticated browser smoke and selected-rule accessibility scans. The six evidence artifacts are retained according to the workflow's 7- or 30-day retention policy. These are CI results, not production acceptance.

The connected GitHub integration does not expose direct branch-ref deletion or repository-settings write actions. The 45 stale refs were therefore removed through a temporary, tightly scoped GitHub Actions workflow after exact-SHA and no-open-PR preflight checks. Repository settings remain owner actions and are still pending.

## Latest verified repository state — 2026-12-15

The repository currently has **one branch: `main`**. There are **zero open PRs**. The 45 SHA-pinned historical/closed refs have been deleted. `feat/light-theme-rebased` was reviewed and retired after confirming that its theme controls, semantic tokens and regression coverage are already present on `main` in a more complete implementation. PRs #47, #49 and #51 are merged; #48 and #50 are closed without merging.

| Setting / status | Current verified value |
|---|---|
| Default branch | `main` |
| Branch count | 1 |
| Open PRs | 0 |
| Open housekeeping issue | #46 |
| Main branch protection | Disabled (`protected: false`) |
| Delete head branches after merge | Disabled |
| Merge methods | Squash, merge commit and rebase all enabled |
| Published releases / tags | 0 / 0 |
| Latest successful full CI | Run [49611921300](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49611921300), passed on `39703d0`: 55/55 steps, 276/276 tests, zero npm audit vulnerabilities, DB/restore checks, origin-rejection E2E, 256 axe samples and six evidence artifacts. Product/security fix is `105e5d2` |

**Cleanup completed:** all 45 allowlisted historical/closed refs were deleted after exact-SHA and no-open-PR checks. The final GitHub API listing confirmed that only `main` remained after the Light Theme branch was retired. At review, `feat/light-theme-rebased` had 7 commits ahead and 259 behind across 7 files. Its feature set was superseded by the newer `main` implementation: server-hydrated theme preference, public/Admin/login controls, semantic theme tokens, and broader browser and contract tests. The old CSS also contained a self-referential `--mobile-bottom-background` token; the current implementation has an explicit regression assertion against that defect. The SHA-pinned PowerShell script remains as an audit record; do not rerun it.

The Dependabot configuration added in commit `33fb739` opened four dependency PRs. PRs #47, #49 and #51 are merged; #48 and #50 are closed without merging. All PRs are now closed, and there are no open PRs.

| PR | Proposed update | Status at last check |
|---|---|---|
| [#47](https://github.com/MehdiGhouryani/Memeland_website/pull/47) | Next.js 16.5.0 → 16.5.1, Better Auth 1.7.29 → 1.7.30, eslint-config-next 16.5.0 → 16.5.1 | Merged by squash after full CI success; commit `bcc65cd` |
| [#48](https://github.com/MehdiGhouryani/Memeland_website/pull/48) | @types/node 22.20.7 → 26.6.12 (major) | Closed without merge; Node runtime remains 22 |
| [#49](https://github.com/MehdiGhouryani/Memeland_website/pull/49) | dotenv 17.4.2 → 18.0.10 (major) | Merged after usage review and full CI; commit `b605f1a` |
| [#50](https://github.com/MehdiGhouryani/Memeland_website/pull/50) | TypeScript 5.9.3 → 7.0.2 (major) | Closed without merge; ESLint peer range blocks TS 7 |

PR #50 failed at `npm ci`: the current `eslint-config-next@16.5.1` also declares an optional TypeScript peer range `>=4.8.4 <6.1.0`, which conflicts with TypeScript 7.0.2. The failing PR branch was based on 16.5.0, but the updated main version retains the same upper bound. A blocking explanation was added to PR #50. Do not merge it until the ESLint/TypeScript toolchain has compatible peer ranges and the full CI suite passes.

The repository-maintenance and CI configuration commit `33fb739` passed [CI run 49399529142](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49399529142): 55 successful steps, 275/275 tests, zero reported npm audit vulnerabilities, production build, Admin/Auth + Member OTP browser smoke, both accessibility matrices, and all six expected evidence artifacts. Documentation-only commits after `33fb739` are skipped by CI and do not change application code or workflow behavior.

Do not merge any of these PRs solely because Dependabot opened them. Wait for the full CI pipeline, review changelogs and compatibility, and keep major updates separate from patch updates. Only the grouped minor/patch PR #47 was merged after its full CI run passed (55 steps, 275 tests and all browser/accessibility checks). No major dependency update was merged. The PR #47 head branch is no longer present; automatic deletion remains disabled at repository level.

PR #48 was closed without merge because Node 26 typings do not match the repository's Node 22 runtime. PR #49 (dotenv 18) was reviewed against actual usage and merged as `b605f1a`. PR #50 was closed without merge because `eslint-config-next@16.5.1` still declares TypeScript `<6.1.0`; do not bypass peer resolution. PR #51 (`@types/better-sqlite3` 9.6.0) changed only package metadata and the lockfile; all 55 CI steps passed, including typecheck, tests, production build, authenticated browser smoke and accessibility, so it was squash-merged as `d61435e`. The #48 and #49 head refs were subsequently deleted during repository cleanup.

Main workflow [run 49406336684](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49406336684) passed on `b605f1a`. PR #51's [55-step run 49406744304](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49406744304) also passed before merge. The post-merge run [49411205725](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49411205725) was cancelled when the cleanup-helper commit superseded it; this was concurrency cancellation, not a test failure. Main run [49411628435](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49411628435) passed on `dbc4517`. Housekeeping run [49605888568](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49605888568) passed on `770a837`. Latest full run [49611921300](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49611921300) passed all 55 steps on `39703d0`, with 276/276 tests, zero npm audit vulnerabilities, DB/restore checks, authenticated Admin/Auth + Member OTP E2E including origin rejection, both accessibility matrices and six evidence artifacts. It generated 463 compressed screenshots and a 19-route browser performance report. Product/security code commit: `105e5d2`.

## Branch inventory and cleanup decision

At audit time there were 44 non-main branches. They were compared with `main` and cross-checked against their pull requests.

### Deleted historical branches — 43

**1. Branches whose pull requests were merged — 38**

These are historical topic branches; their corresponding PRs are closed and merged:

- `architecture/modular-monolith-security-contract`
- `feat/about-emblem-scene`
- `feat/admin-inbox-aging-activity`
- `feat/admin-list-sorting-facets`
- `feat/admin-operations-inbox`
- `feat/admin-opportunity-preview`
- `feat/admin-team-and-sessions`
- `feat/article-category-localization`
- `feat/light-theme-foundation`
- `feat/locale-translation-workflows`
- `feat/localized-canonical-hreflang`
- `feat/member-directory-management`
- `feat/opportunity-revision-restore`
- `feat/public-listing-canonical-policy`
- `feat/published-content-lastmod-sitemap`
- `feat/source-library-search-usage`
- `feat/source-metadata-audit`
- `feat/source-usage-cursor-pagination`
- `feat/source-usage-pagination`
- `feature/admin-auth-core`
- `feature/admin-rbac-policy`
- `feature/article-cms-ui-public-pages`
- `feature/article-workflow-api`
- `feature/sqlite-backup-restore`
- `feature/versioned-rich-text`
- `fix/market-filter-light-theme`
- `phase1/config-boundary-audit`
- `phase1/domain-model-contract`
- `phase1/local-postgres-runbook`
- `phase1/postgres-domain-foundation`
- `phase1/prisma7-foundation`
- `phase1/public-content-boundary`
- `phase1/sqlite-mvp`
- `phase1/unicode-localized-slugs`
- `qa/light-theme-cross-route`
- `qa/reflow-text-spacing`
- `qa/wcag-audit`
- `seo/geo-aeo-foundation`

The `phase1/sqlite-mvp` head exactly matched the head of merged PR #15; earlier PR attempts #11–#14 were closed unmerged. Its final branch state is represented by the merged PR.

**2. Explicitly superseded, closed PR branches — 2**

- `fix/robots-oai-protected-roots` — PR #30 was closed as superseded; its body states that the protected-root rules are already on `main` through PR #29.
- `ux/homepage-desktop-refresh` — PR #45 was closed as superseded by direct homepage implementation on `main`.

**3. Orphaned branches with no unique commits relative to main — 2**

- `feat/admin-content-sort-controls` — 0 commits ahead, 241 behind.
- `feature/project-editorial-workflow` — 0 commits ahead, 979 behind.

**4. Temporary transfer branch — 1**

- `tmp/hero-asset-transfer` — identical to `main` at the audit snapshot; it was used only to stage the approved homepage image transfer.

**Retired after review:** `feat/light-theme-rebased` was removed after confirming that all seven changed files' functionality is superseded by the current `main` implementation and stronger tests. No unique release-critical behavior was lost.

**Additional deleted refs:**

- `dependabot/npm_and_yarn/dotenv-18.0.10` — PR #49 merged as `b605f1a`; head ref remains.
- `dependabot/npm_and_yarn/types/node-26.6.12` — PR #48 closed without merge; head ref remains.

**Cleanup result:** all 45 allowlisted refs were deleted after the preflight verified every audited SHA and confirmed no open PR. The Light Theme branch was reviewed separately and retired. Only `main` remains; do not rerun the one-time cleanup script.

## Repository settings to apply in GitHub

1. **Automatically delete head branches:** enable it so merged PR branches do not accumulate.
2. **Merge strategy:** keep squash merge enabled; disable merge commits and rebase merge for a compact, consistent history.
3. **Protect `main` without changing the owner's current workflow:** prevent force-push and branch deletion. Preserve the owner's explicitly authorized direct commits to `main`; do not enable a PR-only rule unless the owner changes the policy in `PROJECT.md`.
4. **If the project later moves to PR-only collaboration:** require the `CI / verify` check on PRs targeting `main`, resolve review conversations before merge, and require review appropriate to the number of active maintainers.
5. **Actions security:** keep the workflow's minimal `contents: read` permission and concurrency cancellation. Do not add repository secrets to CI unless a test genuinely requires them; production credentials must never be used in CI.
6. **Releases:** create a version tag and GitHub Release only after the production release gates and owner approval are complete. No published GitHub Release existed at audit time.

## Recurring maintenance

### After every implementation batch

- Check the current `main` SHA and latest CI result before editing.
- Keep commits coherent and use the commit conventions in [CONTRIBUTING.md](../CONTRIBUTING.md).
- Inspect exact-head CI before beginning the next batch.
- Update [PROJECT.md](../PROJECT.md) in place with verified status and one immediate next task.
- Keep local databases, secrets, browser output, screenshots and build artifacts out of commits.

### Weekly

- Review Dependabot npm and GitHub Actions updates.
- Read changelogs and check peer compatibility, lockfile changes, Prisma/SQLite impact and CI before merging.
- Do not auto-merge major dependency changes.

### Monthly

- Review open PRs/issues, failed Actions runs, stale branches, labels and release status.
- Delete merged/superseded branches after verifying the PR state and current head.
- Confirm that the documented branch policy and GitHub settings still match the actual repository.

## Current completion boundary

At the 2026-12-16 live check, GitHub listed only **`main`** and no open PRs. The branch endpoint reported `protected: true`, while the accessible rulesets endpoint returned an empty list and the integration could not read detailed legacy branch-protection settings (403). Therefore this document does **not** certify the exact protections, merge methods, auto-delete setting, force-push/delete restrictions or direct-push allowance. Issue #46 was created from the older 2026-12-15 snapshot and should be reconciled by an owner-side settings check rather than treated as current fact.
