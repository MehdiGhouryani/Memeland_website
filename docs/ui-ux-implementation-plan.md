# MemeLand UI/UX implementation plan

**Date:** 2026-12-09  
**Status:** Approved direction for phased implementation; visual values remain subject to screenshot and contrast verification.  
**Scope:** Shared light/dark foundation, then small, independently verified improvements page by page.

## 1. Product and design direction

This is a refinement program, not a visual rebrand or a full rewrite. Preserve the existing MemeLand identity: dark trading-intelligence character, mint/green accent, licensed Estedad/Inter typography and the Space Grotesk wordmark. Keep the existing route structure, Persian-default/English-`/en` locale contract, data boundaries and admin workflows.

The target experience is calm, precise and content-first:

- One clear purpose and one dominant action per page. Secondary actions should remain visually quiet.
- Reduce card-on-card composition, decorative borders, repeated uppercase eyebrow labels and unnecessary metadata. Use a card only when it groups a meaningful unit of information.
- Use consistent page widths, spacing, heading levels, form controls and status treatments. Long-form reading should stay in a narrower measure than dashboards and directories.
- Keep labels close to fields, show validation beside the affected field, and reserve page-level alerts for global/network failures.
- Make empty states explain the next useful action. Do not invent counts, content, token data, market status or performance.
- Admin lists should become readable stacked rows on narrow screens rather than forcing horizontal scrolling. Preserve the table's column meaning in mobile layouts.
- Keep motion subtle and respect `prefers-reduced-motion`. Keep keyboard focus clear and touch controls comfortably operable.

## 2. Light and dark themes

### Decision

Provide two explicit modes: **Dark** and **Light**. Dark remains the initial default to preserve the existing brand appearance; a user's choice must persist across refreshes, routes, Persian/English switching, Member pages and Admin pages.

This must be a semantic theme system, not a CSS filter or a second copy of every page.

### Current baseline

- `src/app/globals.css` currently sets `color-scheme: dark` and defines the dark palette in `:root`.
- There is no `data-theme` selector or shared theme control in `SiteHeader` or `AdminHeader`.
- The stylesheet has a small token foundation, but numerous surface, input, table-header, hover and button colors are still hard-coded. Examples also remain in Member login, Member management, Audit Log and admin list pages.
- A theme change therefore needs a token migration alongside the toggle; changing only the root background would leave dark input/table surfaces and low-contrast text behind.

### Theme behavior and implementation contract

1. Use `data-theme="dark"` or `data-theme="light"` on the root `html` element. Keep Dark as the server-rendered default.
2. Persist the explicit choice in a small, non-sensitive `memeland-theme` cookie (`dark` or `light`, path `/`, `SameSite=Lax`, one-year lifetime; `Secure` on HTTPS). Read it in the server RootLayout so the correct theme is present in the first HTML response. Avoid a localStorage-only solution that flashes the wrong theme before hydration.
3. Add one shared, keyboard-operable ThemeToggle and use it in the public and Admin shells. Keep the control available on the sign-in surfaces too. Its accessible name and state must be localized in the Persian and English message catalogs.
4. Update the root theme attribute and cookie immediately when the user toggles. No route reload should be required for the visual change. The next server navigation must render the saved theme.
5. Put colors behind semantic variables: page background, base/raised surfaces, translucent/header surfaces, primary/secondary text, border strengths, interactive accent and its on-color, focus, success, warning, danger, information, shadows and decorative glows.
6. Replace hard-coded colors in shared controls, forms, tables, panels, notices and status states as each page is migrated. Do not invert images, charts, logos or token artwork.
7. Keep theme selection out of authentication and authorization decisions. It must not change server data, member entitlement, publication visibility or audit behavior.

### Candidate palette (not yet acceptance-tested)

| Token | Dark baseline | Light starting point |
|---|---|---|
| Page background | `#090d12` | `#f5f8f6` |
| Surface | `#101720` | `#ffffff` |
| Raised surface | `#151f2a` | `#edf2ef` |
| Primary text | `#f3f5f6` | `#17251e` |
| Secondary text | `#9aa8b5` | `#5c6b62` |
| Border | existing cool, low-alpha line | dark green/grey low-alpha line |
| Accent | existing mint `#b7e3cf` | deeper green with sufficient text contrast |
| Accent on-color | `#0b1713` | white or another verified high-contrast color |

The light accent must be dark enough for links and status text; filled buttons must use a separate semantic on-color token. These values are design starting points, not a claim of WCAG conformance. Verify contrast after implementation for every text/control state.

## 3. Shared system work before page styling

Implement and verify these foundations once:

- Root theme attribute, cookie persistence and server-side initial theme.
- Shared ThemeToggle in public, Admin and sign-in shells, with Persian/English labels, visible focus, correct pressed/current state and a minimum 44px target.
- Semantic color tokens and shared background, panel, input, select, table-header, border, hover, link, alert and button treatments for both themes.
- Form primitives for label, hint, field-level error, disabled, pending, success and global error states.
- Shared status styling that does not rely on color alone.
- Responsive page/container and reading-width rules. Do not introduce a new UI package unless a concrete gap cannot be solved with the existing Next.js/React/CSS stack.

Do not rewrite all 60KB of global CSS in one pass. Migrate shared components and page-specific hard-coded colors in small batches, with the existing design contracts and screenshots as guards.

## 4. Page-by-page execution order

The public site already has substantial route, locale and viewport coverage in CI. The current open QA priority is authenticated Member and Admin/editorial workspaces. Theme regression will still be run against public pages, but public page hierarchy should not be redesigned again without a concrete issue.

### Phase 0 — baseline and shared theme foundation

- Capture the current shared shell in Dark mode before making visual changes.
- Implement the semantic tokens and shared theme control.
- Verify initial render, reload, navigation, locale switch, Admin navigation and sign-in routes retain the selected theme without a flash.
- Add both themes to the Playwright screenshot/assertion matrix.

### Phase 1 — Member experience

Routes: `/member/login`, `/en/member/login`, `/member`, `/en/member`.

Review the email → OTP → account flow: field labels and constraints, pending/success/error feedback, resend/back behavior, six-digit entry, small-screen layout and active/inactive/expiring entitlement display. Preserve the existing invitation-only boundary, generic non-enumerating sign-in errors, OTP/session security and server-derived entitlement. Do not disclose whether an unknown email has an account.

### Phase 2 — Admin shell and operational overview

Routes: `/admin/login`, `/admin`.

Review brand/header hierarchy, dense navigation, role-aware links, mobile menu keyboard behavior, sign-in errors, workspace overview hierarchy and the five status totals. Keep OWNER-only destinations hidden from other roles and keep server-side permission checks unchanged.

### Phase 3 — OWNER controls and audit

Routes: `/admin/members`, `/admin/audit`.

Review invitation form, separate entitlement grant form, member status, expiry, revoke action, confirmation/feedback, empty state and long email/name wrapping. Review Audit filters, result density, pagination and event metadata. Preserve OWNER-only access, read-only audit history and metadata allowlisting.

### Phase 4 — Editorial content and evidence library

Routes: `/admin/articles`, `/admin/articles/new`, `/admin/articles/[translationId]`, `/admin/articles/[translationId]/edit`, `/admin/articles/categories`, `/admin/sources`.

Review list-to-detail navigation, article editor hierarchy, category prerequisites, source picker pagination, selected-source visibility, preview, revision history, field-level validation and reviewer feedback. Test empty category/source states, first and later pages, invalid input recovery and permission-denied behavior.

### Phase 5 — Opportunities and Updates

Routes: `/admin/projects`, `/admin/projects/new`, `/admin/projects/[translationId]`, `/admin/projects/[translationId]/edit`, `/admin/projects/[translationId]/updates/new`, `/admin/project-updates`, `/admin/project-updates/[translationId]`, `/admin/project-updates/[translationId]/edit`.

Review the relationship between an Opportunity and its dated Updates, source evidence, revisions, field-level validation, review-request feedback, independent approval and publication states. Keep long token identifiers, URLs and audit-backed feedback readable at tablet/mobile widths.

### Phase 6 — Calls and Setups

Routes: `/admin/calls`, `/admin/calls/new`, `/admin/calls/[callId]`, `/admin/calls/[callId]/edit`.

Review the list, creation form, exact-decimal price fields, quote asset labels, target/invalidation hierarchy, source evidence, revision and append-only event timeline. Preserve role/author/reviewer rules, public vs Alpha Plus visibility and exact decimal strings; never convert prices through JavaScript `number`.

### Phase 7 — public theme regression and final polish

Re-run Home, Market, Call detail, Research listing/detail, Opportunity listing/detail, Updates, About, Contact and Track Record in both themes. Existing public content/SEO/locale rules remain authoritative. Track Record remains non-indexable and must not show unverified performance figures.

## 5. Per-page acceptance checklist

A page is complete only when all relevant checks are recorded:

- Persian and English where the route is localized; Admin remains intentionally English/LTR.
- Dark and Light screenshots. For core pages: 1440px and 390px. For data tables/forms: also 1024px, 768px and 360px.
- No horizontal overflow, clipped labels, clipped controls or unbounded long URLs/identifiers.
- Clear heading hierarchy, restrained number of cards, one dominant action, visible loading/empty/error/success states.
- Field-level validation is associated with its input; pending state prevents accidental duplicate submission; network failure is recoverable.
- Keyboard-only operation, visible focus, sensible tab order, semantic labels and status text that is not color-only.
- Normal text and controls meet WCAG 2.2 AA contrast targets. Reduced-motion behavior remains intact.
- Negative authorization checks still pass. No content, source, permission, workflow, entitlement, audit or financial-value contract changes as part of visual-only work.
- Playwright smoke and relevant unit/contract tests pass. Inspect the screenshots; a successful build alone is not visual acceptance.

Manual screen-reader/assistive-technology review remains a human QA gate; automated tests do not replace it.

## 6. First implementation batch

After this plan is recorded, the first code batch should be limited to:

1. Dark/Light semantic tokens and RootLayout theme persistence.
2. One shared accessible ThemeToggle with localized Persian/English labels, shown in public and Admin shells.
3. Shared form/surface token migration for Member sign-in and the Admin shell.
4. Regression tests for server-rendered theme, toggle persistence, keyboard access, both themes, RTL/LTR and screenshot routes.

Then complete the Member pages before moving to the Admin page groups above. Keep each page or tightly related pair in its own reviewable batch.

## 7. Explicit non-goals

No new content or fabricated market data; no changes to authentication, invitation, entitlement, reviewer independence, publication, source provenance, audit immutability or exact-decimal contracts; no schema migration for theme; no paid subscription/billing; no bot sync; no live price feed or Performance calculations; no full rebrand or wholesale component rewrite.
