# MemeLand — Client-led UX and Information Architecture Plan

**Status:** Active execution plan — superseded information architecture updated for the Market-first brief  
**Branch:** `main` only  
**Last product brief:** 2026-12-05  
**Primary reference:** KarbinFX public Market screenshots previously supplied; behavior and simplicity only  
**Authority:** This plan + `PROJECT.md` + verified domain/data/security contracts

## 1. Confirmed client brief

The client wants a site that feels simple, calm and professional rather than a crowded dashboard or a directory of equally important sections.

**Market is the primary product destination.** Visitors enter the Public channel by default and can switch to Alpha Plus through a shareable URL-backed selector. Research remains the editorial library; Articles, Opportunities and Updates are grouped beneath it.

The homepage should explain MemeLand quickly, make Market the dominant action, preview real recent Updates and provide a secondary Research entry. Keep the primary navigation focused on Market; keep secondary editorial and utility destinations discoverable without competing.

## 2. Product decisions for this UX iteration

1. **Market is the primary product destination.** The stable route is `/market`; public and Alpha Plus channels are selected through the `channel` query parameter. Research remains the editorial library with Articles, Opportunities and Updates under `/research`, `/projects` and `/updates`.
2. **Updates is a Research sub-section, not a second primary destination.** `/updates` is a chronological index of existing, owner-approved, published Project Updates. Each update remains attached to its published Opportunity and links back to that context.
3. **No new content system in this batch.** The current `ProjectUpdateTranslation` workflow already supports draft → independent review → publish/archive. Reuse it. Do not import Telegram messages, invent source posts, or create a generic channel-post model without an explicit product decision.
4. **Calls remain the underlying signal domain.** Preserve `/calls/:slug` detail URLs and all data contracts. The old `/calls` listing redirects to `/market`; listing links use `/market?channel=PUBLIC` or `/market?channel=ALPHA_PLUS`.
5. **Performance is not a primary destination yet.** The methodology and reporting pipeline are not approved/complete. Remove Performance from the homepage and primary/footer navigation for now. Keep `/track-record` stable and non-indexable until real methodology-backed reporting exists.
6. **About and Contact are utility pages.** Keep them in the footer, not as equal primary navigation destinations.
7. **Membership is not a homepage section.** Do not show pricing, checkout, member account controls or unsupported Alpha Plus claims until member identity, entitlement, benefit and payment decisions are approved.
8. **Preserve MemeLand.** Keep the dark surfaces, mint accent, restrained semantic colors, approved geometric M ribbon emblem and DEX discovery artwork, trading/radar character and editorial voice. KarbinFX contributes only principles such as compact hierarchy, progressive disclosure, readable cards and uncluttered navigation.

## 3. Target information architecture

| Priority | Destination | Role | Existing/new |
|---|---|---|---|
| Landing | `/` | Brand promise + two clear paths + a small preview of latest updates | Rebuild existing |
| Primary | `/market` | Public and VIP signal market with URL-backed audience channels | New primary entry, existing Call data |
| Research sub-section | `/projects` | Public Opportunity profiles and research coverage | Keep route, add shared sub-nav |
| Research sub-section | `/updates` | Chronological feed of published Project Updates | New route, existing CMS data |
| Detail | `/calls/:slug` | Published Call/Signal details | Preserve existing stable detail URLs |
| Utility | `/about`, `/contact` | Verified brand/contact information | Footer only |
| Deferred | `/track-record` | Performance methodology and reporting | Keep route, no primary links/noindex |
| Deferred | Membership/account | Subscription and member-only access | Blocked on owner decisions |

### Navigation contract

- Desktop primary navigation: **Market**. The brand mark links Home; Research remains discoverable from Home and the footer.
- Mobile bottom navigation: **Home**, **Market**.
- Market channel selector: **Public**, **Alpha Plus**; selection is URL-backed and shareable.
- Research sub-navigation: **Articles**, **Opportunities**, **Updates**.
- About, Contact and legal/risk links remain in the footer.
- Every visible destination must resolve to a working route. Do not show disabled or placeholder navigation items.

## 4. Updates feed data boundary

The first Updates feed uses only existing published project updates:

- `ProjectUpdateTranslation.status = PUBLISHED`
- `publishedAt IS NOT NULL`
- parent Opportunity is not archived and has a published translation in the selected locale
- rich-text body must pass the existing V1 schema
- display the update title, date, author and parent Opportunity identity from persisted data
- link each item to its exact anchor on the Opportunity profile
- newest first; UTC date formatting for grouping/display consistency
- no token price, percentage move, outcome or live status unless it exists in a verified, approved source and content contract

This is not yet a general Telegram/channel-message archive. If the client later wants updates unrelated to a specific Opportunity, define a dedicated content type and editorial workflow separately.

## 5. Design principles

- One clear page purpose and a restrained number of choices.
- Landing page: strong brand statement, two destinations, latest update preview, then a small Research entry section.
- Research cards: article/project name, type/category, date, short summary and one clear action.
- Updates cards: chronological and compact; title, related Opportunity, date, short body preview, one action.
- Collapsed filters only where persisted data makes them useful. Avoid decorative filters.
- Do not use dense grids, repeated feature panels, fake market widgets, fake counts or unsupported performance highlights.
- Responsive layout, keyboard focus, contrast and reduced motion are release requirements.

## 6. Phased execution plan

### Phase 0 — Baseline and guardrails
**Status: COMPLETE**

- [x] Review current main, public routes, CMS workflows, DALs and security boundaries.
- [x] Capture the previously supplied KarbinFX behavioral reference.
- [x] Preserve MemeLand's own brand and content.
- [x] Record implementation plan in the repository.

### Phase 1 — Simplify navigation and content hierarchy
**Status: IMPLEMENTED — Market is the primary destination with URL-backed Public / Alpha Plus channels; Research retains nested editorial navigation; Market viewport QA pending**

- [x] Set desktop primary navigation to Market.
- [x] Set mobile navigation to Home and Market.
- [x] Add a shared Articles / Opportunities / Updates sub-navigation to the three Research routes.
- [x] Move About and Contact to footer-only navigation.
- [x] Move the Calls listing to `/market` while preserving `/calls/:slug` detail routes; keep Performance deferred and non-indexable.
- [x] Remove unsupported membership promotion from the homepage.

### Phase 2 — Strong, uncluttered landing page
**Status: IMPLEMENTED — Market is the primary Home action; manual browser/viewport QA remains**

- [x] Rebuild the homepage around one concise MemeLand value proposition.
- [x] Make Market the primary CTA and Updates / Research secondary discovery paths.
- [x] Show up to three real, recently published project updates; show a useful empty state when none exist.
- [x] Add a small Research entry area that links to Articles and Opportunities.
- [x] Remove the four-card equal-weight directory, the performance card and the generic membership panel.
- [x] Preserve the current M mark, dark/mint palette and MemeLand editorial voice.

### Phase 3 — Central Updates feed
**Status: IMPLEMENTED — source references, author/reviewer workflow, public citations, source-required gate and collapsed project/token search; full CI #405 passed; manual editorial QA remains**

- [x] Add a public, published-only `getPublishedProjectUpdateSummaries` DAL query using the existing ProjectUpdate workflow.
- [x] Validate pagination/locale using the existing public content query contract.
- [x] Attach source-library references to individual Project Updates, preserve their IDs in immutable revisions and expose citations in the public feed and Opportunity history. Require at least one source before a new Update can enter review, approval or publication.
- [x] Fail closed on unpublished/archived parent Opportunities or invalid Rich Text documents.
- [x] Add `/updates` with newest-first cards, dates, author, parent Opportunity and short preview.
- [x] Add exact update anchors to Opportunity detail history so feed cards open the relevant context.
- [x] Add query-preserving pagination and honest empty states.
- [x] Add one collapsed server-side search by project name or token symbol; preserve the query through pagination and keep search results out of indexing.
- [x] Add the Updates index to sitemap only when published updates exist.
- [x] Add regression tests for publication gating, parent gating, body validation, navigation and update anchors.

### Phase 4 — Research library clarity
**Status: IMPLEMENTED — shared Articles / Opportunities / Updates navigation, compact article cards and focused article reading layout; manual content QA remains**

- [x] Improve Opportunity card scanning and pagination.
- [x] Add real server-side filters for Opportunity type and token symbol.
- [x] Add shared Articles / Opportunities / Updates sub-navigation.
- [x] Refine Research article cards to a compact hierarchy using existing category/date/featured/source fields.
- [x] Improve article detail reading width, metadata and source hierarchy without changing editorial workflow.
- [x] Keep all stable URLs and canonical metadata.

### Phase 5 — Deferred product decisions
**Status: PARTIALLY BLOCKED — invitation-only member identity and OWNER-managed VIP entitlement are implemented; channel-post scope, official community destination, VIP benefits and payment policy still require owner decisions**

- [ ] Decide whether Updates should remain Opportunity-linked or later accept general channel posts.
- [ ] Confirm the official public channel/community destinations before linking externally.
- [x] Fix the initial member identity authority as invitation-only Member accounts, with OWNER-managed VIP entitlements separate from login.
- [ ] Approve the exact Alpha Plus benefits and public description before promoting them.
- [ ] Approve the payment provider, checkout, refunds, expiry, cancellation and reconciliation rules before implementing subscription payment.
- [ ] Approve performance methodology before making any performance claims or reactivating Performance navigation.

### Phase 6 — QA and release readiness
**Status: IN PROGRESS — CSS foundation restored; CI #412 passed with real Chromium screenshots; deeper manual keyboard/editorial QA and release checks remain**

- [x] Capture actual Chromium screenshots from the running Next.js app at desktop (1440px) and narrow-phone (390px) viewports; upload the PNG set as a CI artifact.
- [x] Extend the real-browser fixture to publish a test-only TOKEN Call through independent OWNER review, append an activity event and check Persian/English public Call detail pages at desktop, tablet and phone widths; capture separate scrolled phone screenshots for price plan, timeline and evidence. Also inspect the authenticated admin Call list, new-draft form and published workbench at desktop, tablet and phone widths.
- [x] Correct Call revision singular/plural labels, disclose UTC consistently in event and lifecycle timestamps, and prevent long decimal strings or editorial text from overflowing the admin detail grid.
- [x] Visually inspect representative Home, Opportunities, Updates, Opportunity detail and Admin screenshots; confirm restored dark/mint design tokens, typography, card hierarchy and fixed mobile navigation.
- [ ] Verify tablet widths and perform a deeper manual pass over all routes.
- [ ] Verify keyboard navigation, focus, reduced motion and semantic landmarks.
- [ ] Verify public/editor/reviewer/owner publication paths.
- [ ] Run typecheck, lint, full tests, build, Prisma drift and admin-auth smoke tests.
- [ ] Check that no private Calls or unpublished updates leak through the Updates feed, metadata or sitemap.
- [ ] Verify persistent storage, backup scheduling, restore and deployment/rollback before release.

### Phase 7 — MemeLand geometric M ribbon identity
**Status: IMPLEMENTED on main — full page-by-page visual review remains part of release QA**

- [x] Replace the previous abstract coin/signal mark with an approved geometric M ribbon emblem in optimized WebP while preserving the shared asset path and BrandMark component contract.
- [x] Add a coordinated standalone geometric M emblem for product states and supporting brand moments.
- [x] Apply the new emblem through the existing shared integration points: desktop/mobile brand lockup, Home Hero, Footer, Market locked state, admin sign-in and browser favicon.
- [x] Use the mascot in the Home Updates empty state; retain the existing truthful empty-state copy and never introduce placeholder market or editorial data.
- [x] Update the brand rules, project control file, README and emblem regression assertions.
- [ ] Review the new emblem at 16px favicon, 36px header, Hero, dark surfaces and narrow mobile widths; complete human visual and assistive-technology review.

### Phase 8 — Shared public empty states and readable mobile metadata
**Status: IMPLEMENTED on main — full browser review of no-content variants remains part of release QA**

- [x] Add one reusable server-rendered BrandEmptyState component with the coordinated M emblem, semantic heading and optional action.
- [x] Apply it to Home Updates, Market, Research Articles, Opportunities and Updates without introducing fake content or new translation strings.
- [x] Normalize empty-state spacing, illustration sizing, action placement and responsive behavior in the shared design system.
- [x] Increase key mobile navigation labels and Home Updates metadata from 9px to 11px; retain the smaller decorative captions as non-essential details.
- [x] Add regression coverage for all shared empty-state integrations and the minimum readable metadata sizes.
- [ ] Capture and manually inspect each empty state with no published content and with active filters on desktop/mobile.

### Phase 9 — Route loading and recoverable error states
**Status: IMPLEMENTED on main — CI #47670337138 passed (104 tests, production build, Chromium Admin/Auth + Member OTP smoke); forced-error visual review remains release QA**

- [x] Add accessible localized skeletons to public Market and Updates listing routes. Deliberately omit a root/admin loading boundary so authorization redirects and detail-route not-found statuses are not converted into streamed HTTP 200 responses.
- [x] Add localized Persian/English route error recovery with a safe generic message, retry action and Home navigation.
- [x] Add a global error fallback for root-layout failures; never render raw exception messages or stack traces to visitors.
- [x] Keep the loading and error copy in the shared locale catalog and protect the boundary behavior with regression tests.
- [ ] Exercise forced server/component failures and inspect recovery screens at desktop/mobile sizes.

### Phase 10 — Typography legibility and mobile Hero fit
**Status: IMPLEMENTED on main — CI #47670924417 passed (105 tests, production build and Chromium screenshots); deeper cross-viewport and assistive-technology QA remain**

- [x] Raise functional Call, Opportunity, Research, Update, source and filter metadata from 9–10px to 10–11px; retain 11px minimum for key card metadata and mobile navigation labels.
- [x] Keep Estedad for Persian, Inter for Latin/market data and tabular numerals for financial values; no font replacement or licensing change.
- [x] Reduce the mobile Home orbit to 184px maximum and its core to 64px so the primary emblem is less likely to sit under the fixed bottom navigation; increase its decorative caption to 8px.
- [x] Add regression coverage for compact text roles and mobile Hero sizing.
- [ ] Visually inspect dense Call/Opportunity/Update cards at 360px, 390px and tablet widths, including RTL/English script mixing.

## 11. Implementation rules

- Work on `main` only; use expected-head checks and never force-push.
- Inspect and preserve current content, stable routes, workflow records, revisions, source links and audit history.
- Keep this plan and `PROJECT.md` aligned after each coherent batch.
- Prefer existing CMS data/workflows and server-side DALs over new models or duplicate publishing systems.
- Do not treat successful CI as manual browser QA or production deployment.
- Report exact Commit SHAs, CI runs and remaining unverified behavior.

## 12. Progress log

| Date | Phase | Change | Evidence |
|---|---|---|---|
| 2026-12-05 | 0–4 | Existing Research/Opportunity/Calls architecture, CMS workflows, filters and public-only DAL boundaries reviewed | Main inspected at `184a38b8d88c260c8ad8a03a7dda631e1eae0e79` |
| 2026-12-05 | Client brief | Research confirmed as the editorial library with Articles, Opportunities and Updates | Employer feedback supplied in conversation |
| 2026-12-06 | Product direction | Market promoted to the primary destination; Public / Alpha Plus channel selection moved to shareable `/market?channel=...` URLs; legacy Call detail routes preserved | GitHub main implementation and CI browser smoke pending |
| 2026-12-05 | Phase 4 | Narrowed article reading measure; clarified publication/author/source metadata; structured source references and integrated Research sub-navigation into article detail | Commit `710ec5f1780865e5c14ec7a1ac5bb360a9beff2e`; CI pending |
| 2026-12-05 | Client evidence requirement | Added an Update-specific relation to the shared SourceReference library; source IDs are stored in immutable revisions, visible to reviewers and public readers, and required for new Update review/approval/publication. Existing Updates are not automatically assigned project-level sources | Migration `20261205160000_project_update_sources`; Commits `c5cc6c3`, `298a6c8`, `6940f9d`, `cf2f422`, `9fdb75a`; CI pending |
| 2026-12-05 | Phases 1–3 | Reduced desktop/mobile navigation to Research (mobile also Home), nested Articles / Opportunities / Updates under Research, rebuilt Home around Research + latest updates, and added a published-only central Updates feed from existing CMS records | Commits `eb4c492`, `3d73a19`, `ed315e5`, `5f74ad3`, `d7c0efd`, `ad69cde`, `b48879f`, `2add134`, `3478d66` |


| 2026-12-05 | Updates discovery QA | CI #405 passed for validated project/token search, query-preserving pagination, noindex behavior, published-only server filtering and the live SQLite smoke-test result/empty state | Commit `c2657e3e993f0b233f22bc93106869ac7e02f2c5`; GitHub Actions run `47551327550` |
| 2026-12-05 | Visual QA / CSS recovery | Restored the missing Tailwind import and original MemeLand global design tokens/base styles, then captured 13 real Playwright PNG screenshots (desktop and 390px mobile) from the running app with test-only content. Verified representative screenshots; added regression checks for CSS foundation and screenshot pipeline | Commits `077f97e`, `5004db7`, `cead959`; CI #412 run `47552943307` passed; artifact `15946247296` |
| 2026-12-06 | Phase 7 — Brand identity | Replaced the cartoon coin/frog symbol with the approved geometric M ribbon WebP, integrated DEX discovery artwork into the Home Hero and shared empty states, and updated favicon, smoke tests and brand documentation | Commit `42cadda`; follow-up test/docs fixes `a3c92c0`, `d0cbeee`; CI #47668246421 passed |
| 2026-12-06 | Phase 8 — Public empty states | Standardized Home, Market, Research, Opportunities and Updates empty states around a shared server-rendered mascot component; improved mobile navigation and Home update metadata legibility | Commit `9a2644c`; CI #47669127830 passed |
| 2026-12-06 | Phase 9 — Runtime recovery | Added localized safe route/global error recovery and reduced-motion-aware skeletons; after Chromium exposed streamed 200 responses for protected admin redirects, scoped loading to Market and Updates only and guarded the expected 307 behavior in CI | Commits `11bd8ad`, `065698f`, `c0a4aec`; CI #47670337138 passed (104 tests, production build and Chromium smoke) |
| 2026-12-06 | Phase 10 — Typography | Increased functional metadata and filter label sizes across Calls, Opportunities, Research and Updates; tightened the mobile Home Hero brand orbit to avoid fixed-navigation overlap; added typography regression tests | Commit `a3cf221`; CI #47670924417 passed (105 tests, production build and Chromium screenshot/Auth smoke) |



### Phase 11 — Shared sizing, typography and responsive rhythm
**Status: IMPLEMENTED ON MAIN — automated design-contract regression added; real browser screenshot review and cross-route QA pending**

- [x] Define shared layout, spacing, radius, typography and reading-width tokens in the global design system.
- [x] Normalize public content width to a 1200px maximum with fluid page gutters.
- [x] Set a consistent 72px desktop / 68px compact-screen header rhythm.
- [x] Narrow long-form article reading to a 740px maximum measure.
- [x] Normalize Home Hero, update list, Research entry cards, Research section navigation and page-intro spacing.
- [x] Improve key interactive target heights and functional text sizing without enlarging decorative labels indiscriminately.
- [x] Add dedicated tablet/mobile layout rules and explicit Persian heading line-height behavior.
- [x] Add automated regression assertions for core tokens and responsive rules.
- [ ] Inspect real Chromium screenshots at 360px, 390px, 768px, 1024px and 1440px in both Persian and English.
- [ ] Review all public routes for clipping, overflow, awkward wrapping, inconsistent content width and sticky/fixed navigation collisions.
- [ ] Complete keyboard, screen-reader, contrast and reduced-motion review.



### Phase 12 — Approved MemeLand identity and Opportunity workspace usability
**Status: IMPLEMENTED ON MAIN — CI and real-browser visual review pending**

- [x] Replace the previous mascot/coin symbol with the owner-approved geometric M ribbon emblem, optimized as a transparent WebP asset.
- [x] Remove the former mascot asset from active runtime paths and use the shared emblem in all empty states.
- [x] Add the approved, cropped DEX discovery artwork as the Home Hero visual without baking text or CTAs into the page; keep English/Persian copy selectable and localized.
- [x] Update the site favicon to the new WebP emblem and protect both generated WebP assets with file-signature/size tests.
- [x] Add functional server-backed pagination to the admin Opportunity directory (20 records/page) with safe page parsing and next/previous navigation.
- [ ] Inspect desktop, tablet and mobile Home Hero screenshots in Persian and English, including image load and cropping.
- [ ] Inspect admin Opportunity pagination with more than 20 fixture records and keyboard navigation.



### Phase 13 — Complementary visual identity family
**Status: IMPLEMENTED AND VERIFIED ON MAIN — CI run 47939696040 passed; bilingual Chromium screenshot QA completed**

- [x] Preserve the geometric M ribbon as the only primary site-wide brand mark.
- [x] Preserve the existing DEX discovery artwork as the Home Hero visual.
- [x] Add an original, transparent 288×288 frog coin for the existing About page's meme-culture editorial section only.
- [x] Add a transparent 128×128 radar mark as a compact decorative accent in the Market filter control only.
- [x] Keep text, labels and descriptions in the bilingual HTML/message catalog; no image-baked copy.
- [x] Add regression coverage for transparent WebP format, dimensions, size budgets and approved code locations.
- [x] Extend Chromium route/screenshot checks for About and Market in Persian and English at 360px, 390px, 768px, 1024px and 1440px.
- [x] Review the CI screenshot artifact for composition, cropping, legibility, RTL/LTR balance and mobile spacing at 360px, 390px, 768px, 1024px and 1440px.
- [x] Complete the visual identity gate and begin the repository-wide audit; owner continuation received.


### Phase 13 — Browser verification follow-up
- [x] Inspected the latest real Chromium screenshots for About / English and About / Persian at desktop width; section hierarchy, localization, RTL ordering and separation from the M ribbon read correctly.
- [x] Fixed a timing-sensitive Market radar assertion by waiting for the optimized image to decode and setting eager loading for the 22px above-the-fold filter motif.
- [x] Complete the new run's 360/390/768/1024/1440 screenshots and visually inspect Market in Persian and English; CI run 47939696040 passed.


### Phase 13 — Market radar static delivery
- [x] Use original static WebP without Next.js resizing for the 22px decorative icon to avoid an optimizer-only failure mode.
- [x] Add useful browser timeout diagnostics instead of an opaque image-load timeout.
- [x] Confirm the image decodes in Chromium and inspect the resulting Market screenshots; the corrected original WebP passes run 47939696040.


### Phase 13 — Final acceptance evidence
- Successful CI: [run 47939696040](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/47939696040), commit `3020ad2dbf12c0fdda487d34ff70ed8139849af6`.
- Chromium screenshot artifact: `memeland-main-ui-screenshots`, 131 PNGs, all five configured viewport sizes.
- Reviewed About / Market in Persian and English; no horizontal overflow was reported by the smoke checks. The fixed mobile bottom navigation retains body safe-area padding so the remaining page content can scroll clear of it.
- Next phase: evidence-based reference/import/route/asset/dependency audit. Preserve all files until their use and runtime reachability are proven.


### Phase 14 — Opportunity authoring and evidence UX
**Status: COMPLETE AND VERIFIED ON MAIN — CI run 48040879450 passed; expanded Chromium QA and 145 screenshots reviewed**

- [x] Render API validation issues inline for core Opportunity fields and token identity fields.
- [x] Render update title/body/source errors inline and retain form-level errors for unmapped issues.
- [x] Add incremental loading for evidence references beyond the first 50.
- [x] Preserve already-selected references outside the first page when editing Opportunities and Updates.
- [x] Add server-rendered Source Library pagination.
- [x] Inspect create Opportunity, Update evidence and Source Library routes in Chromium at 1440/820/390; existing public Persian/English routes remain covered at 360/390/768/1024/1440.
- [x] Validate field error and recovery with aria-invalid/aria-describedby, source loading and page navigation, empty page 2 and preserved author/reviewer workflow. Existing keyboard navigation smoke and independent OWNER review/publish smoke remain green.


### Phase 14 — Expanded authenticated browser evidence
- [x] Add Opportunity list/create and Source Library pagination routes to responsive Chromium smoke.
- [x] Submit a credential-bearing URL through the real Opportunity form to test Zod field feedback and recovery.
- [x] Inspect desktop/mobile validation screenshots and verify field error semantics and responsive layout; the corrected URL clears both the inline error and aria-invalid.
- [x] Close Phase 14 after expanded CI run 48040879450 passed.

- [x] Normalize validation-message IDs to kebab-case so camelCase API field paths map to stable, predictable ARIA targets.


### Phase 14 — Evidence pagination end-to-end
- [x] Add a temporary 51-source fixture to the disposable CI database.
- [x] Exercise the real “Load More Sources” button and assert page-two checkboxes are appended.
- [x] Assert Source Library next/previous navigation is rendered for available pages.
- [x] Confirmed expanded Chromium run 48040879450 and 145-PNG artifact 16159310704 are green.


### Phase 14 — Final acceptance evidence (2026-12-08)
- Commit: `adf18fed31a504fbab42756ffefeff86ffa7ff47`.
- CI: [run 48040879450](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48040879450) — success.
- Screenshot artifact: `memeland-main-ui-screenshots` (`16159310704`), 145 PNGs.
- End-to-end source picker: 50 options on the initial page; Load More calls the authenticated page-2 API and appends the remaining options. The CI fixtures exist only in the temporary SQLite DB.
- End-to-end validation: invalid credential-bearing website URL produces the field-level Zod message and ARIA invalid state; correcting it clears both without saving a draft.
- Reviewed desktop/mobile Opportunity and Sources screenshots. No horizontal overflow observed.
- No changes to permissions, workflow transitions, source requirements, schema, revision snapshots or publish rules.
- Follow-up work: finish the repository-wide reference/dependency audit, then review author/reviewer UX in depth. Screen-reader/reduced-motion QA remains separate.


### Phase 15 — Review feedback and author recovery
**Status: COMPLETE AND VERIFIED ON MAIN — CI run 48046527208 passed; reviewer/author browser workflow and 148 screenshots reviewed**

- [x] Reuse immutable audit events as the source for latest reviewer feedback; do not introduce a second mutable comment store.
- [x] Show feedback, reviewer display name and explicit UTC request time on Opportunity and Update detail pages while Draft/In Review.
- [x] Extend the authenticated browser workflow to return an Update to the author, verify the author can read the exact reason, edit/resave and resubmit, then receive independent OWNER approval.
- [x] Inspect reviewer/author feedback screenshots at desktop/mobile; the reason wraps clearly at 390px and the reviewer/time metadata remains readable.
- [x] Confirm full CI and browser smoke passed in run 48046527208; the browser verified the request → author feedback → edit/resubmit → independent approval → publish sequence and hid the feedback panel after publication.


### Phase 15 — visual review and final lifecycle guard
- [x] Inspected the reviewer In Review and author Draft feedback screenshots on desktop.
- [x] Inspected the mobile author feedback card; long reason wraps without clipping or horizontal overflow.
- [x] Full return-to-author → feedback → edit/resave → resubmit → independent approval/publish flow passed in run 48045622668.
- [x] Added a final smoke assertion to ensure the feedback panel disappears after publication.
- [ ] Confirm final CI for commit with this lifecycle assertion before closing Phase 15.


### Phase 15 — Final acceptance evidence (2026-12-08)
- Commit: `09da8185f47c7ce8c15fa9b25d32fad4e68da857`.
- CI: [run 48046527208](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48046527208) — success.
- Screenshot artifact: `memeland-main-ui-screenshots` (`16162105261`), 148 PNGs.
- Reviewer and author feedback screens inspected in desktop and mobile.
- Feedback is sourced from immutable audit metadata; the author can edit/resubmit without losing the previous review reason. The reason panel disappears after publication.
- Existing independent OWNER review/publish authorization remains unchanged; no schema migration or new permission was introduced.
- Phase 15 is complete. Next: finish Priority 2 repository-wide references/dependencies audit; screen-reader/reduced-motion and production deployment checks remain separate.


### Phase 16 — Market card density and single-result layout
**Status: COMPLETE AND VERIFIED ON MAIN — CI run 48127222824 (#635) passed; 151 browser screenshots reviewed**

- [x] Give a day group with exactly one Call a centered, bounded card on desktop instead of leaving it in one side of the two-column grid.
- [x] Keep the two-column layout for multi-Call groups and the existing one-column tablet/mobile behavior.
- [x] Increase functional Call metadata to 12px and entry labels to 11px minimums while keeping the existing Persian/English font families and exact financial strings.
- [x] Add unit-level CSS/markup contracts and Playwright checks for centered geometry, maximum card width and functional text sizes.
- [x] CI run 48127222824 passed on commit `000d00bf6643951fb8221bbd65fd0c3f182b5a86`; 145 tests passed with zero failures, production build succeeded and Chromium Admin/Auth + Member OTP smoke passed.
- [x] Review desktop/mobile Market screenshots in Persian and English from artifact `16198292622`; no horizontal overflow was observed in the tested viewport matrix.
- [x] Preserve existing URL-backed filters, pagination, channel selection, VIP access checks, published-only DAL and Call routes.
- Next: continue route-by-route public UI review with the Opportunity directory/profile, then Updates and Research detail. Manual screen-reader review and production deployment remain separate gates.


### Phase 17 — Opportunity directory visual balance
**Status: COMPLETE AND VERIFIED ON MAIN — CI #637 passed; desktop/mobile Persian and desktop English screenshots reviewed**

- [x] Use the compact editorial header on the Opportunity directory.
- [x] Center a lone published card on desktop at a bounded 560px width; preserve multi-card and mobile layouts.
- [x] Increase date/type/token/source/action metadata sizing.
- [x] Add source contract and Chromium checks for layout and typography across Persian/English directory routes.
- [x] CI run 48128433378 passed on commit `4f83175dfeb29158d3554d061a7964dbce9d04ec`: 147 tests passed, zero failed; Prisma, TypeScript, Lint, Build and Chromium Admin/Auth + Member OTP E2E passed.
- [x] Screenshot artifact `16199157040` reviewed, including 360px, 390px and desktop viewports.
- [x] Existing filters, published-only listing, profile route and editorial authorization remain unchanged.


### Phase 18 — Updates archive hierarchy and readability
**Status: COMPLETE AND VERIFIED ON MAIN — CI #638 passed; desktop/mobile/narrow Persian and English screenshots reviewed**

- [x] Use the compact editorial header for the Updates archive.
- [x] Raise author/date metadata to 12px; opportunity type and project identity to 11px; preview body to 13px; project-context action to 12px.
- [x] Add unit contracts and Chromium assertions for the compact header and actual rendered typography.
- [x] Preserve published-only content, search, UTC grouping, source references, project links and pagination.
- [x] CI run 48130895674 passed on commit `8148bab0cc1361353d9dd913041a6407129eacb5`: 149 tests passed, zero failed; Prisma, TypeScript, Lint, Build and Chromium Admin/Auth + Member OTP E2E passed.
- [x] Reviewed screenshot artifact `16198159209`, including narrow mobile Persian (360px), mobile Persian/English and desktop.
- [x] No publication lifecycle, source or author data rules changed.


### Phase 19 — Research article directory hierarchy
**Status: COMPLETE AND VERIFIED ON MAIN — CI #639 passed; desktop/mobile Persian/English and narrow mobile screenshots reviewed**

- [x] Use the compact editorial header on the Research directory to prevent the oversized display heading from dominating the listing.
- [x] Center a single published article card at a 620px maximum desktop width.
- [x] Improve article metadata, featured marker, excerpt and source/action footer sizes.
- [x] Add unit contracts and Chromium checks for compact header, single-article geometry, metadata and empty-state rendering.
- [x] Preserve published-only article DAL, locale-aware links, pagination and canonical/indexability behavior.
- [x] CI run 48132698014 passed on commit `ea6976a9354e1a11f33d74aca332319946b5d813`: 151 tests passed, zero failed; Prisma, TypeScript, Lint, Build and Chromium Admin/Auth + Member OTP E2E passed.
- [x] Screenshot artifact `16200069587` reviewed, including narrow/mobile Persian and desktop Persian/English.
- [x] No article details, editorial lifecycle or SEO rules changed.
- Next: audit detail pages (Opportunity profile, Article detail, Call detail) for content hierarchy, source readability and responsive tables; keep the schemas and publication boundaries unchanged.


### Phase 20 — Opportunity profile responsive header
**Status: COMPLETE AND VERIFIED ON MAIN — CI #643 passed; Opportunity detail desktop/mobile screenshots reviewed**

- [x] Apply the compact responsive PageFrame heading to the published Opportunity profile.
- [x] Make the publication metadata a named semantic class and keep its text at 12px; raise the optional type label to 11px.
- [x] Add unit contracts and Chromium assertions for responsive title sizing and publication metadata in Persian/English.
- [x] Preserve token identity, thesis, source provenance, risks, catalysts, linked Calls/Updates, disclaimer, canonical metadata and structured Report data.
- [x] CI run 48134290137 passed on commit `865545ce65d16720065132f46595a746f3067e38`: 157 tests passed, zero failed; Prisma, TypeScript, Lint, production build and Chromium Admin/Auth + Member OTP E2E passed.
- [x] Reviewed artifact `16201837027` for desktop/mobile/narrow mobile Opportunity detail.
- [x] No Opportunity record, editorial workflow, route or permission changed.


### Phase 21 — Issued Call detail title and metadata
**Status: COMPLETE AND VERIFIED ON MAIN — CI #643 passed; desktop/mobile Persian and English detail screenshots reviewed**

- [x] Apply compact responsive PageFrame heading to public and Alpha Plus Call detail.
- [x] Keep Call author/date/delivery/risk/horizon metadata at 12px with 1.8 line height.
- [x] Add unit contracts for the public/private DAL gate and exact numeric renderers; add Chromium assertions for responsive heading and metadata.
- [x] Preserve exact decimal strings, price plan, invalidation rule, target levels, append-only timeline, source references and disclaimer.
- [x] CI run 48134290137 passed on commit `865545ce65d16720065132f46595a746f3067e38`: 157 tests passed, zero failed; public Call detail browser smoke passed in Persian and English.
- [x] Reviewed artifact `16201837027` for desktop/mobile Call detail including price plan, timeline and sources.
- [x] No access gate, financial value, event record, schema or route changed.


### Phase 22 — Research article detail reading metadata
**Status: CODE AND CONTRACTS VERIFIED ON MAIN — CI #643 passed; article-content screenshot pending fixture**

- [x] Apply compact responsive PageFrame heading to Research article detail.
- [x] Raise publication metadata to 12px, metadata labels to 11px and metadata values to 12px.
- [x] Add contracts for article DAL, canonical/indexability policy, Article structured data, citations, rich-text body, source links and disclaimer.
- [x] CI run 48134290137 passed on commit `865545ce65d16720065132f46595a746f3067e38`: 157 tests passed, zero failed; TypeScript, Lint, Prisma, build and Chromium smoke passed.
- [ ] Browser screenshot review of a published Article detail remains pending because the current smoke DB contains no published Article fixture. Do not treat the Research directory screenshot as an Article-detail screenshot.
- [x] Existing article content, publication policy, structured data and source provenance remain unchanged.
- Next: add a safe, isolated CI Article fixture if the owner approves that test-data extension; meanwhile continue responsive QA on remaining About/Contact and editorial/admin surfaces.


### Phase 23 — Contact, About and Performance metadata localization
**Status: COMPLETE AND VERIFIED ON MAIN — CI #648 and #651 passed; screenshots reviewed**

- [x] Localize Contact copy and metadata; keep verified contact channels unpublished until supplied/confirmed and retain no-index.
- [x] Localize About page title/description and include Persian plus English About entries in sitemap.
- [x] Preserve the canonical brand casing `MemeLand`.
- [x] Localize Track Record/Performance heading, explanatory copy and metadata in both locales; preserve no-index and do not display unverified statistics.
- [x] Set Open Graph locale based on canonical path (`fa_IR` or `en_US`).
- [x] CI #648 passed on `44b308a3f1a9e146013249b752197c9b598c93a5`: 160 tests passed, zero failed. About/Contact screenshot artifact `16202895625` reviewed.
- [x] CI #651 passed on `09e7fa805cbd58e5e70a9499933f075ff2a5c3cc`: 160 tests passed, zero failed. Track Record screenshot artifact `16202374500` reviewed.


### Phase 24 — Published Article detail responsive browser acceptance
**Status: COMPLETE AND VERIFIED ON MAIN — CI #654 passed; all 10 locale/viewport screenshots reviewed**

- [x] Add a real, sourced Article fixture in the isolated CI database and publish it only through the existing independent editorial workflow.
- [x] Capture the article while published, then archive it and confirm the audit event.
- [x] Exercise original English canonical route and Persian fallback route in both locales.
- [x] Verify title scale, date/author/source metadata sizes, content language, article body, sources, disclaimer, canonical path and robots policy.
- [x] Add Article detail browser coverage at 1440px, 1024px, 768px, 390px and 360px.
- [x] CI #654 passed on `7416ef244b6d8aabcc85d22c52ab1fca0e859435`: 164 tests passed, zero failed; TypeScript, Lint, Prisma, build and Chromium smoke passed.
- [x] Reviewed artifact `16208781226`; Article detail screenshots confirmed at all five sizes in Persian fallback and English canonical routes.
- Next: continue route-level UX/stability review for authenticated member account and admin/editorial workspaces; focus on responsive data tables, form error recovery, keyboard navigation and permission-aware empty states. Manual assistive-technology and production release checks remain separate.
