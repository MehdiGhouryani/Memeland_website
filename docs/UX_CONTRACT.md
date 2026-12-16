# UX and Visual Acceptance Contract

> Specialist contract extracted from the central project contract to reduce default AI context. Load only for page design, UI behavior, accessibility, responsive, theme or localization UX tasks. Product scope and current execution order remain in [PROJECT.md](../PROJECT.md).

## 7. Visual system and UX acceptance contract

### Brand and visual direction

The target is a clean, minimal, professional product experience: calm hierarchy, precise data presentation, clear actions, restrained decoration, and a distinct MemeLand identity. The interface should feel like a mature research/market product, not a casino, generic exchange template, or ornamental dashboard.

Preserve the approved brand assets and roles:

- Primary mark: public/brand/memeland-emblem.webp (geometric M ribbon).
- Home artwork: public/brand/memeland-hero-frog.webp (owner-approved 896×504 WebP: relaxed green mascot in a purple hoodie, illustrative meme-coin character tokens and a floating island, using violet/blue, green and warm-gold tones. Keep all live copy and calls to action in HTML; the image contains no wordmark, market data or CTA).
- About-page accent: the geometric M SVG scene in src/components/brand/. The older memeland-frog-coin.webp asset is retained for reference but is not used by application source.
- Market-filter accent only: public/brand/memeland-market-radar.webp.
- Persian typography: locally hosted Estedad Variable.
- Latin/UI/market-data typography: locally hosted Inter Variable.
- Space Grotesk remains limited to the approved wordmark/brand treatment.

Do not turn supporting artwork into another logo, use random emoji as the brand mark, fabricate token/network logos, invert or CSS-filter images to force a theme, or copy another product's distinctive brand.

### Design principles

- One clear purpose and one dominant action per page.
- Establish hierarchy with typography, spacing, alignment, and content order before adding cards, borders, shadows, or decoration.
- Avoid card-on-card composition, repeated eyebrow labels, unnecessary dividers, excessive badges, and tiny functional text.
- Put essential information first. Use progressive disclosure only when it reduces cognitive load.
- Use consistent typography, responsive spacing, content widths, navigation, controls, tables, feedback, and status language.
- Make mobile layouts deliberate. Do not merely squeeze desktop grids into a phone.
- Every interactive element must work. No dead controls or visual-only buttons.
- Provide meaningful loading, empty, error, success, locked, disabled, and permission-denied states.
- Validation errors must be associated with fields, understandable, and recoverable without losing valid form input.
- Status meaning must not rely on color alone. Use text/icon/semantics as well as color.
- Provide visible keyboard focus, logical tab order, semantic labels, sufficient touch targets, and screen-reader names.
- Respect prefers-reduced-motion. Never use motion to imply live market data when content is static.
- Target WCAG 2.2 AA: normal text contrast at least 4.5:1, large text at least 3:1, pointer targets at least 24×24 CSS px or a documented exception, visible focus, and no focused control fully obscured by sticky UI. Verify computed colors and actual behavior in both themes. Do not claim conformance from CSS inspection alone.

### Mobile navigation and forms

Keep page translations server-only. Render the bottom navigation from the shared site links and ship only recovery copy to the client error boundary. Keep both Home actions reachable side by side on phones. Reserve space for fixed navigation and hide it while editing text on coarse-pointer screens. Verify Home → Research → Member sign-in in both directions. Preserve validated Market filters, channel and pagination when switching languages.

### Editor source picker

Use listSourceOptions for the eight editor routes and view=picker for searches and pagination. Keep usage counts on the Source Library view. Both reads share permissions, validation and ordering. A changed query cancels pending work and keeps selected references visible even for zero matches.

### Admin editing on phones

Keep manual slugs stable across title edits. Disable the editing fieldset while saving and preserve dirty state until the API returns a record ID. Reveal validation errors and focus the first invalid control. Keep menu links and save actions at least 44 CSS pixels tall. Test keyboard dismissal, outside taps and recovery from incomplete responses.

### Dates and time zones

Use the shared UTC formatters in src/lib/i18n/format.ts for repeated dates. Keep admin timestamps explicit about UTC across server rendering and hydration. Reuse formatters by locale and preset only.

### Navigation labels

Use Articles (مقالات), Projects (پروژه‌ها), Updates (تازه‌ها) and Results (عملکرد) in navigation. Keep /research, /projects, /updates and /track-record stable. The internal Opportunity model remains unchanged. Use the interface locale for card controls, counts and pagination even when an article falls back to another language. Keep price ranges and symbols left-to-right.

### Research directories

Use a single link per article or opportunity card. Keep directory language switches on the same validated page with the same filters or search text. Metadata and rendered results must use identical pagination inputs to share the cached read and select the same fallback language. Run the touch journeys in `scripts/lib/mobile-navigation-smoke.mjs` as part of the browser suite.

### Mobile Market

Keep channel selection and the filter disclosure on one row at phone widths. Applied filters stay visible outside the collapsed form. Retain channel and locale on reset. One title link covers each setup card. Keep exact entry values, risk labels and the date hierarchy visible. Test native touch, landscape menus and both text directions with the browser suite. Physical iOS and Android keyboard and safe-area checks remain manual.

### Quiet UX — research-backed design rules

This section is a desk-research synthesis of established usability and accessibility guidance. It is not a substitute for testing MemeLand tasks with actual visitors, members, editors, and owners.

**Minimal UX means removing competition, not removing useful information.** A quieter interface should make the next useful action and the important information easier to find. Do not hide risk, status, evidence, financial context, required form fields, or permission feedback merely to make a screen look sparse.

Apply these rules page by page:

1. **One task, one hierarchy.** State the purpose of the page clearly, give it one dominant action, and make secondary actions visually quieter. Keep the active navigation, page title, relevant context, and action feedback easy to recognize.
2. **Remove visual noise before information.** Remove repeated eyebrow labels, redundant icons, duplicate metadata, unnecessary card shells, ornamental lines, and decoration that does not aid scanning. Do not remove information needed to decide, compare, verify, or recover.
3. **Use staged disclosure for infrequent complexity.** Keep the default view focused. Put advanced filters, optional settings, long evidence details, and rarely used actions behind a clearly named disclosure. Show active filter state and make it easy to clear or change. Never hide a required field, access limitation, risk warning, or critical workflow state.
4. **Preserve system status.** After submit, save, review, publish, resend, grant, or revoke, give prompt visible feedback. Prevent accidental double-submit while pending. A quiet screen must not become a silent screen.
5. **Make errors recoverable.** Associate field errors with their labels and inputs; explain what happened and how to fix it; preserve values that were already entered. Use a page-level summary when multiple fields fail. Distinguish user-correctable validation errors from service failure and permission denial.
6. **Design tables for scanning and decision-making.** Keep only columns needed for the current task; use semantic headers; align comparable financial values consistently; keep numbers readable with tabular numerals. Prefer pagination or separated task-specific views over shrinking dense tables. On narrow screens, use labelled stacked records or a deliberately scrollable table only when column comparison is genuinely essential.
7. **Use progressive density.** Public Market and Research pages should lead with summary, identity, status, and a clear next step. Detailed evidence, full histories, and advanced analysis belong in their relevant detail context—not repeated on every card.
8. **Respect expert workflows without burdening everyone.** Admin tasks may need precise metadata and keyboard efficiency, but keep advanced details contextual and avoid turning every list into a dense control panel.
9. **Keep visual semantics consistent.** The same status, action, field, spacing, and feedback pattern should mean the same thing across public, Member, and Admin surfaces. Do not make color the only carrier of status.
10. **Measure before removing.** For each page, list the user's main task, success condition, essential information, distracting elements, failure path, and responsive behavior. Validate with browser tasks and, when feasible, short usability sessions before and after the change.

**MemeLand-specific application**

- **Market cards:** prioritize Opportunity identity, Call/setup state, audience visibility, entry/target context, risk/invalidation, and issue/update time. Do not turn every field into an equally prominent badge. Preserve any information necessary to understand the setup and its limitations.
- **Research / Opportunity / Update:** prioritize title, content type, author/source context, publication state/date, and the next relevant destination. Do not repeat the same parent Opportunity information in every nested component.
- **Member:** make the OTP task a short, focused flow. Keep the email visible while entering the code; provide clear resend/back/pending/error/expiry feedback without exposing whether an uninvited address has an account.
- **Admin lists:** prioritize record identity, workflow state, owner/reviewer-relevant metadata, and the single next permitted action. Keep filters discoverable and applied state visible. Preserve OWNER-only controls and never imply that hiding an action changes authorization.
- **Editorial and Call forms:** group fields by the actual writing/review task. Keep source evidence, risk, exact financial terms, quote unit, and invalidation requirements visible at the point where they affect the decision. Use disclosure only for genuinely optional/advanced controls.

**Desk-research sources**

- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) — reviewed 30 January 2024. The minimalist-design heuristic focuses attention on relevant content; it is not a mandate for flat or empty interfaces.
- Nielsen Norman Group, [10 Usability Heuristics Applied to Complex Applications](https://www.nngroup.com/articles/usability-heuristics-complex-applications/) — applies staged disclosure and error recovery to dense, expert workflows.
- GOV.UK Design System, [Error message](https://design-system.service.gov.uk/components/error-message/) — field association, specific recovery instructions, and preserving entered values.
- GOV.UK Design System, [Table](https://design-system.service.gov.uk/components/table/) — reduce unnecessary columns/data and avoid shrinking text unless the table is genuinely dense.
- W3C, [WCAG 2.2](https://www.w3.org/TR/wcag/) and the [Contrast Minimum explanation](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) — at least 4.5:1 for normal text and 3:1 for large text under SC 1.4.3 AA; also assess keyboard focus visibility/not obscured and target size (SC 2.5.8).

### Admin and CMS — current maintenance scope

The shared Admin layout, grouped role-aware navigation, operations queues, bounded searchable/sortable directories, block authoring, private previews, translation workflows, revision comparison/restore, Source usage/correction, Member directory and OWNER team/session management already exist. Preserve their server-side permission, publication, authorship and audit boundaries; do not rebuild these capabilities from the superseded December 9 audit.

Remaining work is defect correction and consistency within those existing tasks: field-associated validation, focus and error recovery, unsaved input protection, theme/state parity, readable typography and responsive layouts. Do not add Settings, new member lifecycle capabilities, bulk publication, autosave or other speculative workflows. Section 11 is the sole current execution sequence.

### Light and dark themes — implemented foundation and completion contract

**Dark remains the default theme** to preserve the established MemeLand identity. Add a complete explicit Light theme; do not replace the dark brand or ship a partial light palette.

The server-rendered Dark/Light foundation and shared theme toggle are implemented. Root data-theme is selected from the validated memeland_theme cookie. Completion means fixing demonstrated gaps in component surfaces and interaction/error states, not recreating this foundation.

Maintenance and completion contract:

1. Use semantic CSS variables for page background, surface levels, border, primary/secondary text, accent, accent-on-color, focus, success, warning, danger, info, and overlays.
2. Support root data-theme="dark" and data-theme="light" selectors. Keep component styles token-driven; do not rely on changing only the body background while form controls, tables, dialogs, badges, and hover states remain dark.
   The global-error fallback now preserves the explicit theme, and standard Public/Member/Admin fields and primary actions share semantic control states. Continue auditing remaining component-specific states in focused slices; do not mass-rewrite globals.css.
3. Dark is the default and the fallback for invalid/missing preference.
4. Persist the explicit choice in a non-sensitive memeland_theme cookie with path /, SameSite=Lax, and a one-year lifetime. Add Secure on HTTPS.
5. Read the cookie on the server in the root layout and render the correct initial theme on the HTML element to avoid a wrong-theme flash. Do not use localStorage as the sole persistence mechanism.
6. Add one shared, keyboard-operable, accessible theme control to the public shell, Member sign-in/account surfaces, Admin shell, and standalone sign-in surfaces. Localize public labels in Persian and English; admin remains English/LTR.
7. Update the HTML color-scheme and native form-control appearance consistently with the active theme.
8. Check foreground/background, muted text, borders, focus rings, controls, validation states, tables, dialogs, dropdowns, and disabled states in both themes. Aim for WCAG 2.2 AA; test real computed/rendered combinations.
9. Do not invert logos, photographs, charts, token artwork, or other media. Supply appropriate theme-specific surfaces around unchanged approved assets.
10. Test SSR/hydration, direct navigation, refresh, locale switching, cookie persistence, keyboard access, mobile menus, and reduced motion.

Do not add a system/automatic mode unless the owner explicitly asks for it. The approved first release is a clear Dark/Light choice with Dark as the default.

### Route coverage

Follow the phased sequence in Section 11. Within each affected phase, verify shared Public navigation, Home, About, Research and details, Opportunities and Updates, Market/Calls, Contact, Track Record, Member login/account and the existing Admin directories/editors/review/access screens. Include the relevant roles, locales, viewports and normal/empty/loading/error/locked states. This is a regression coverage list, not authorization to expand product scope.

### Per-page acceptance checklist

A page is not complete until all applicable items are verified:

- Correct Persian/English route, content language, document lang/dir, and localized labels.
- Light and Dark screenshots at 1440px and 390px. Forms/tables also checked at 1024px, 768px, and 360px.
- No horizontal overflow, clipped controls, unreadable long URLs/addresses, broken tables, or content hidden behind fixed navigation.
- Clear heading hierarchy, restrained cards, consistent spacing, readable financial data, and one obvious primary action.
- Real loading, empty, success, failure, locked, and permission-denied states as applicable.
- Correct labels, field-level error semantics, keyboard focus/order, Enter/Space behavior, and recoverable submission errors.
- WCAG 2.2 AA contrast target in both themes; status is not color-only; reduced-motion behavior is verified.
- No change to routes, publication gates, role checks, Member entitlements, workflow transitions, source provenance, revisions, audit history, or exact financial values unless explicitly scoped and tested.
- Automated tests and real-browser checks pass. Inspect the actual screenshots; do not treat screenshot generation as screenshot review.
- Record any manual screen-reader test that remains outstanding. Do not claim full accessibility certification from automated checks.
