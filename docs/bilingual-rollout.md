# Bilingual rollout: Persian default and English

**Status:** Implemented on `main`; remaining work is translation coverage and release QA.

## Locale contract

- Persian (`fa`) is the default locale and uses unprefixed canonical URLs.
- English (`en`) uses the stable `/en` prefix.
- Legacy `/fa/*` URLs redirect permanently to the corresponding unprefixed Persian route.
- The language switcher preserves the current path when a localized equivalent exists.
- Admin routes remain English/LTR.
- Locale is derived only from the canonical request path: `/en` means English; all unprefixed public paths mean Persian.
- The proxy overwrites the internal `x-memeland-locale` request header. An inbound client-supplied header must never select or override the locale.
- API routes remain language-neutral.

## Implemented public coverage

The Persian-default / English-prefixed UI and locale-aware path helpers are implemented for:
- Home
- Research listing and article detail
- Opportunities listing and detail
- Updates listing
- Calls list and detail UI
- Member sign-in and shared public navigation

The shared shell, Research sub-navigation, date/number formatting, document `lang`/`dir`, locale switching, metadata and sitemap generation use the typed locale registry and message catalog.

## Content-language integrity

- UI translation does not mean editorial content has been translated.
- Article, Opportunity and Update translations are separately authored and published through the CMS.
- When a translation is missing, the source-language text may be displayed only with its actual `lang`/`dir` and an explicit source-language notice.
- The sitemap includes only content genuinely published for the corresponding locale.
- Never label English source content as Persian or silently imply that an unpublished translation exists.
- Calls currently localize their surrounding UI; the authoring language of each Call remains the language of its source content.

## Remaining work

1. Complete locale review of secondary public routes, admin feedback, validation messages and member email templates.
2. Complete Persian and English editorial translations where the owner wants both languages indexed.
3. Review canonical, hreflang, Open Graph and structured metadata for every localized route.
4. Perform browser QA at mobile, tablet and desktop widths in both RTL and LTR.
5. Verify locale switching, keyboard access, focus visibility, screen-reader labels and mixed Persian/Latin values.
6. Keep filtered/search result routes and private/member pages out of indexing.

## Acceptance criteria

- A Persian unprefixed public route renders `lang="fa"` and `dir="rtl"`.
- An `/en` route renders `lang="en"` and `dir="ltr"`.
- An arbitrary incoming `x-memeland-locale` header cannot change the path-derived locale.
- Switching language preserves the current content identity when a corresponding route exists.
- Missing translations are disclosed honestly and are not indexed as translations.
- Member-only and private Call data is never exposed by localized public routes, metadata or sitemap.
