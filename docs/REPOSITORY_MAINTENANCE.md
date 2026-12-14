# GitHub repository maintenance

**Audit date:** 2026-12-15  
**Repository:** `MehdiGhouryani/Memeland_website`  
**Default branch:** `main`
**Latest live verification:** 2026-12-15; `main` = `08a34aa` (documentation-only follow-up; application/dependency code tested at `b605f1a`).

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

The connected GitHub integration can inspect repository metadata and branch refs, but it does not expose branch deletion or repository-settings write actions in this session. A branch-protection detail read also returned an access-denied response. The settings and branch deletions below therefore remain explicit owner actions; they have not been silently represented as completed.

## Latest verified repository state — 2026-12-15

The repository currently has **49 branches**: `main`, 43 historical cleanup candidates, the preserved `feat/light-theme-rebased` branch, and four Dependabot branch refs. PR #47 and PR #49 are merged; PR #47's head branch disappeared, but PR #49's branch remains because automatic head-branch deletion is disabled. PRs #48, #50 and #51 remain open. Thus there are **three active Dependabot branches** and **one merged Dependabot branch awaiting deletion**.

| Setting / status | Current verified value |
|---|---|
| Default branch | `main` (`b605f1a`) |
| Branch count | 49 |
| Open PRs | #48, #50, #51 |
| Open housekeeping issue | #46 |
| Main branch protection | Disabled (`protected: false`) |
| Delete head branches after merge | Disabled |
| Merge methods | Squash, merge commit and rebase all enabled |
| Published releases / tags | 0 / 0 |
| Latest main CI | Run [49406336684](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49406336684), testing `b605f1a`; `main` has since received a documentation-only `[skip ci]` commit `08a34aa` |

The repository has 43 historical branches that are safe cleanup candidates, plus the merged Dependabot branch `dependabot/npm_and_yarn/dotenv-18.0.10`. Preserve `feat/light-theme-rebased`: a fresh comparison against current `main` shows **7 commits ahead, 251 behind, and changes in 7 files**. The earlier conclusion that it was a duplicate was not safe; do not delete it before its theme and Admin/Auth changes are reviewed and either merged or explicitly rejected.

The Dependabot configuration added in commit `33fb739` opened four dependency PRs. PR #47 and PR #49 have since been merged. PRs #48, #50 and #51 remain active and are excluded from cleanup.

| PR | Proposed update | Status at last check |
|---|---|---|
| [#47](https://github.com/MehdiGhouryani/Memeland_website/pull/47) | Next.js 16.5.0 → 16.5.1, Better Auth 1.7.29 → 1.7.30, eslint-config-next 16.5.0 → 16.5.1 | Merged by squash after full CI success; commit `bcc65cd` |
| [#48](https://github.com/MehdiGhouryani/Memeland_website/pull/48) | @types/node 22.20.7 → 26.6.12 (major) | CI green; held because project runtime remains Node 22 |
| [#49](https://github.com/MehdiGhouryani/Memeland_website/pull/49) | dotenv 17.4.2 → 18.0.10 (major) | Merged after usage review and full CI; commit `b605f1a` |
| [#50](https://github.com/MehdiGhouryani/Memeland_website/pull/50) | TypeScript 5.9.3 → 7.0.2 (major) | CI failed at `npm ci` due to ESLint peer range |

PR #50 failed at `npm ci`: the current `eslint-config-next@16.5.1` also declares an optional TypeScript peer range `>=4.8.4 <6.1.0`, which conflicts with TypeScript 7.0.2. The failing PR branch was based on 16.5.0, but the updated main version retains the same upper bound. A blocking explanation was added to PR #50. Do not merge it until the ESLint/TypeScript toolchain has compatible peer ranges and the full CI suite passes.

The repository-maintenance and CI configuration commit `33fb739` passed [CI run 49399529142](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49399529142): 55 successful steps, 275/275 tests, zero reported npm audit vulnerabilities, production build, Admin/Auth + Member OTP browser smoke, both accessibility matrices, and all six expected evidence artifacts. Documentation-only commits after `33fb739` are skipped by CI and do not change application code or workflow behavior.

Do not merge any of these PRs solely because Dependabot opened them. Wait for the full CI pipeline, review changelogs and compatibility, and keep major updates separate from patch updates. Only the grouped minor/patch PR #47 was merged after its full CI run passed (55 steps, 275 tests and all browser/accessibility checks). No major dependency update was merged. The PR #47 head branch is no longer present; automatic deletion remains disabled at repository level.

PR #48 completed all 55 CI steps successfully (275 tests, production build, browser and accessibility coverage), but remains open because the project runtime and CI are pinned to Node 22 while the proposed typings target Node 26. PR #49 was reviewed against actual repository usage and merged by squash as `b605f1a`; its `dotenv/config` usage is limited to standard environment loading, and no vault-specific configuration was found. PR #50 fails `npm ci` because `eslint-config-next`'s current 16.5.1 peer range still requires TypeScript `<6.1.0`; do not bypass this with `--force` or `--legacy-peer-deps`. PR #51 (`@types/better-sqlite3` 9.6.0) has green CI but is a major type-definition update; review its API surface before merging. The PR #49 branch remains in GitHub because auto-delete is off.

The post-merge main workflow [run 49406336684](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49406336684) validates commit `b605f1a`. The current `main` head `08a34aa` adds only documentation corrections and is marked `[skip ci]`; no application or dependency code changed after the tested commit. At the last check, run 49406336684 had passed database validation, migration deployment, drift checks and encrypted backup/restore, and was still running the Admin/Auth browser smoke. Do not call this run green until it completes.

## Branch inventory and cleanup decision

At audit time there were 44 non-main branches. They were compared with `main` and cross-checked against their pull requests.

### Safe cleanup candidates — 43 historical branches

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

**Preserve — do not delete:** `feat/light-theme-rebased`. A fresh compare against current `main` shows 7 commits ahead, 251 behind and changes in `scripts/smoke-admin-auth.mjs`, `src/app/globals.css`, `src/app/layout.tsx`, `src/components/admin-header.tsx`, `src/components/site-header.tsx`, `src/components/theme-toggle.tsx`, and `tests/theme-contracts.test.mjs`. This branch contains unique, unreviewed work; assess its commits and reconcile them with current main before deciding whether to merge or discard it.

**Additional cleanup candidate:** `dependabot/npm_and_yarn/dotenv-18.0.10` — PR #49 is merged as `b605f1a`, but the branch still exists because automatic deletion is disabled.

**Cleanup rule:** delete only the 43 historical candidates listed above plus the merged PR #49 Dependabot branch, after rechecking their current heads and confirming no new PR or unique work exists. Preserve `main`, `feat/light-theme-rebased`, and active Dependabot branches for PRs #48, #50 and #51.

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

The repository-side maintenance files and templates are committed on `main`. The 43 historical cleanup candidates and merged Dependabot branch #49 are identified; `feat/light-theme-rebased` is explicitly preserved pending review. [Issue #46](https://github.com/MehdiGhouryani/Memeland_website/issues/46) tracks the remaining owner actions. Automatic branch deletion, merge-strategy settings, main ruleset/protection and branch deletion require owner action in GitHub Settings/Branches because the connected integration does not expose those write operations.
