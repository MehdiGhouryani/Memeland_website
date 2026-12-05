# Bilingual rollout: English and Persian

## Current stage: infrastructure foundation

The current public experience remains English. This stage prepares shared infrastructure without exposing a partial language switcher or changing existing URLs.

Implemented foundation:
- A typed locale registry for English (en) and Persian (fa).
- English remains the default locale and keeps the existing unprefixed URL shape.
- Persian's canonical URL prefix is /fa.
- A trusted request-header contract for resolving the active locale on the server.
- A typed English/Persian message catalog for shared navigation, footer and the Home page.
- Locale-aware date, number, currency and percentage formatters.
- Document-level lang and dir attributes, with RTL typography and logical CSS properties.
- Browser screenshot coverage now includes a tablet viewport (820 × 1180).

The language switcher is intentionally not exposed yet. It should appear only after every public destination reachable from the primary navigation has a reviewed translation and route mapping. This avoids mixed-language journeys and untranslated dead ends.

## Locale and URL policy

- English is the default and remains available at the current URLs.
- Persian will use an explicit /fa prefix.
- Locale selection must be explicit; do not silently change a visitor's language from browser preferences.
- Locale path helpers must strip an existing locale prefix before applying another one, so switching languages never creates nested paths such as /fa/fa/research.
- API and admin routes remain language-neutral unless a separate product requirement is approved.

## Content and publishing rules

- A page presented as Persian must use Persian editorial content where that content is user-authored, not merely translate the surrounding controls.
- Never silently substitute English editorial content into a Persian page. Missing translations should be treated as unavailable until the product owner approves a clear fallback policy.
- Translation completeness and editorial approval must be tracked per locale. A source publication does not automatically approve its translation.
- Existing article, project and update data-access calls already accept locale inputs, but current page routes hard-code English. The public Calls data-access layer also needs a dedicated locale audit before it can be offered in Persian.
- This foundation does not change the database schema. Any translation-model change must follow a separate schema and migration review.

## SEO requirements before public launch

- Each translated page needs a locale-correct canonical URL and reciprocal hreflang alternates only when the counterpart is genuinely published.
- Sitemaps must list only published, indexable locale variants.
- Structured data and Open Graph locale metadata must match the rendered language.
- Search pages, filtered archives and incomplete translations must retain their existing indexing safeguards.

## Rollout sequence

1. **Foundation (complete):** typed locale configuration, message catalog, formatters, request locale adapter, RTL baseline and tablet browser screenshots.
2. **Shared shell (implementation started):** Header, Footer, mobile navigation, Research sub-navigation, PageFrame and Home now consume the typed message catalog and locale-aware path helper. Existing English labels and URLs remain unchanged.
3. **Public content routes:** migrate Research, Opportunities and Updates, including pagination, filters, empty states and article/project details. Query the correct published translation for each locale.
4. **Calls and secondary pages:** audit call-specific data and translate About/Contact/other public routes before exposing them in the language switcher.
5. **CMS and SEO:** add locale-aware editorial review, reciprocal alternates, canonical metadata, sitemap variants and end-to-end language-switch tests.
6. **Release gate:** verify no mixed-language navigation, no cross-locale content fallback, RTL layout at phone/tablet/desktop widths, and keyboard/screen-reader behavior in both languages.

## Acceptance criteria

- Existing English URLs and content remain unchanged during the rollout.
- A Persian URL always renders lang="fa" and dir="rtl"; English renders lang="en" and dir="ltr".
- All user-facing UI strings are sourced from typed catalogs rather than duplicated inline.
- Dates and numbers use the selected locale while machine-readable timestamps remain ISO/UTC.
- Language switching preserves the current content identity where a published counterpart exists.
- No language switcher is enabled until all of its destination routes pass the locale QA gate.
