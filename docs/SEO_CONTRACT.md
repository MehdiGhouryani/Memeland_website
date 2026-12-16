# SEO, GEO and AEO Contract

> Specialist contract extracted from the central project contract to reduce default AI context. Load only for discoverability, metadata, indexing or sitemap tasks. Product scope and current execution order remain in [PROJECT.md](../PROJECT.md).

## 8. SEO, GEO and AEO contract

Treat discoverability as a product capability with explicit technical, editorial, data-integrity, and operational owners. The goal is to make genuinely useful public MemeLand content discoverable, interpretable, attributable, and fast—not to manufacture rankings or citations. **No ranking or citation guarantees.** No implementation can guarantee indexing, rich-result display, grounding, or citation outcomes.

### 8.1 Strategy and non-negotiable principles

- SEO is the technical and editorial foundation. AEO/GEO are not separate magic markup systems; make the same accurate, accessible, well-structured public content easy for users, search crawlers, and answer systems to understand.
- Google's May 2026 guidance says generative Search features rely on the same core Search and quality systems. Prioritize a clear technical structure and unique, expert-led, non-commodity content over hacks.
- Do not create llms.txt, AI-only Markdown copies, arbitrary text-chunking schemes, repeated FAQ blocks, keyword-stuffed pages, fake mentions, or special schema solely to chase AI citations. Google explicitly says these are not required for Google generative Search.
- Keep primary content in server-rendered, crawlable HTML. JavaScript may enhance interaction but must not be required to discover the title, summary, core facts, sources, and internal links.
- Write for the intended DEX research audience first. Do not produce pages merely to capture search phrases. No arbitrary word-count targets or mass-generated thin pages.
- Treat token and trading research as high-trust financial subject matter. Clearly distinguish verified facts, source observations, analysis, opinion, forecasts, hypothetical scenarios, and actual execution data.
- Display real authorship, reviewer involvement where relevant, publication/update time, evidence, methodology, risks, conflicts of interest, corrections, and limitations. Never invent professional credentials, author profiles, team members, token facts, prices, outcomes, or testimonials.
- Apply human fact-checking and editorial approval to AI-assisted body copy, translations, metadata, structured data, and image alt text.
- AEO-friendly structure means descriptive titles/headings, a clear short summary, direct explanations where useful, semantic lists/tables, named entities with context, visible evidence, and source links. It does not mean formulaic FAQ stuffing or hiding important caveats.

### 8.2 Verified discoverability foundation — 2026-12-11

- The metadata helper supplies localized page metadata, canonical URLs and optional language alternates. Article/Opportunity detail and language switching use genuinely published sibling translations.
- Public Calls have an English-only indexable canonical; Persian-shell versions canonicalize to English and remain noindex. Alpha Plus stays private/noindex and outside public discovery.
- Listing pagination/filter policies are implemented and specified in Section 8.3. robots covers protected roots and advertises the partitioned sitemap index.
- Sitemap partitions are bounded, have cache headers and expose timing/count observability. Published times/events drive public modification dates; private draft activity must not affect them.
- Page-specific share images, final organization/contact identity, actual production canonicals, webmaster ownership and field performance remain unverified or incomplete. They do not authorize new features during the current UX/launch maintenance pass.
- No verified production deployment exists. Local/CI metadata and successful browser checks are not evidence of production indexing, field Core Web Vitals or AI citations.

### 8.3 Indexability and URL policy — authoritative route matrix

Maintain this matrix in the implementation tests whenever routes or publication rules change.

| Route/content | Index policy | Canonical/sitemap policy |
|---|---|---|
| Home and About | Index only where the actual locale content is present | Self-canonical Persian root and English /en; include both in sitemap |
| Research and Opportunity directories | Index only a non-empty, unfiltered first-page view for its actual locale; later pagination and filtered views are noindex | Page 1 self-canonical; page 2+ self-canonical with its own `?page=N` and noindex; filtered Opportunities retain their normalized query in a noindex self-canonical. Sitemap includes only the base directory when actual published content exists |
| Article and Opportunity detail | Index only the matching published translation | Canonical to that translation's own locale-specific slug; emit reciprocal hreflang only when equivalent published translations exist |
| Source-language fallback page | Noindex while showing a different source language | Canonical to the actual published source-language page; never claim it is a translation |
| Updates directory | Index only when published updates exist and for the unfiltered first-page view | Page 1 self-canonical; page 2+ self-canonical with its own `?page=N` and noindex; search variants retain their normalized query in a noindex self-canonical. Sitemap includes only the base localized listing |
| Market | English-only indexable base Public listing when non-empty, unfiltered, page 1 | Canonical base `/en/market`; later pages and filters are noindex with their own normalized English canonical URL; Persian-shell Public Market is noindex/canonical-to-English; Alpha Plus has no public canonical and remains noindex/nofollow |
| Public Call detail | English-only indexable | Canonical /en/calls/[slug]; Persian UI variant noindex/canonical to the English content URL |
| Alpha Plus Calls | Noindex and private | Never in sitemap, public JSON-LD, public HTML, or public feeds; preserve server-side entitlement checks |
| /calls | Redirect, not indexable content | Permanent redirect to the appropriate Market route; never in sitemap |
| Contact | Currently noindex because it is a placeholder | Keep out of sitemap until owner-verified useful contact information and content exist |
| Track Record | Noindex until methodology and evidence-backed reporting are approved | Keep out of sitemap until separately approved and fully evidenced |
| Member, Admin, login, API, preview/draft | Never index | No sitemap entries; preserve server auth and no-store behavior |

**Query and pagination rules**

- Filters, search terms, sorting, Member state, and audience/channel parameters must never generate accidental indexable URL variants.
- Research, Opportunity and Updates directories index only their non-empty, unfiltered first page. Every later page is noindex but self-canonical with its own page number; never canonicalize page 2/page 3 to page 1 because the records differ.
- Filtered Opportunity views and searched Updates views are noindex and self-canonical with normalized query parameters. If a filtered/search result is also paginated, preserve both the query and page number in its canonical URL.
- Market has a narrower policy: only the non-empty, unfiltered, first-page English Public listing is indexable. Public pagination, filters, Persian-shell variants and Alpha Plus are noindex. Public pagination/filter URLs retain an English self-canonical that includes the normalized page/filter parameters. The default `channel=PUBLIC` alias is omitted from the canonical URL; Alpha Plus has no public canonical.
- All important Article, Opportunity, and Public Call detail URLs must remain discoverable through HTML links and the sitemap even when a listing variant is noindex.
- Do not include redirects, error URLs, parameter variants, empty lists, drafts, archived records, source fallbacks, private Call routes, or non-canonical locale aliases in the sitemap.
- Use absolute URLs from the verified production origin. Include only real canonical public URLs. Keep sitemap output consistent with each page's canonical and robots state.


### 8.4 Discoverability reference checklist

This checklist describes standards and possible follow-on work; it is not the active implementation backlog. The active implementation order is recorded in PROJECT.md. Recheck actual code before treating an item here as missing. New integrations, author-profile surfaces and editorial workflows remain outside the frozen scope.

**SEO-0 — Domain, policy, and route decisions (blocking precondition)**

1. Confirm the production canonical hostname, HTTPS origin, www/non-www policy, trailing-slash behavior, and permanent redirect behavior. Set production APP_URL to that exact origin.
2. Ensure staging, preview, test, and non-production domains are noindex and never appear in production sitemap/canonical/OG URLs.
3. Approve a route-by-route indexability manifest from Section 8.3, including Market and Call English-only behavior, private Alpha Plus, Contact, and Track Record.
4. Confirm crawler preferences before changing robots: retain OAI-SearchBot for ChatGPT Search and GPTBot blocked as the current training preference; explicitly decide Google-Extended. Google-Extended controls use for Gemini training and non-Search grounding but does not affect Google Search inclusion or AI Overviews/AI Mode. Those Search generative controls are managed separately in Search Console.
5. Verify the canonical domain and DNS ownership before creating Search Console, Bing Webmaster Tools, IndexNow, or production analytics configuration.
6. Approve official author biographies/credentials, reviewer attribution policy, conflict disclosures, organization logo/social URLs, and contact identity. Never fill gaps with invented entities.

**SEO-1 — Technical SEO and international URL foundations**

1. Audit every public page's initial HTML response, HTTP status, title, description, robots directives, canonical URL, Open Graph fields, locale, and language direction.
2. Extend the shared metadata layer so every indexable page has a unique localized title and description, a correct absolute canonical URL, page-specific Open Graph/Twitter metadata, and the correct index policy.
3. Implement hreflang in one authoritative place (prefer head metadata for this app). Emit reciprocal, self-referencing alternates only for genuinely equivalent published locale pages. Use the actual Article/Opportunity shared parent IDs to resolve translated slugs. Do not infer the translated slug by copying the current slug.
4. Update the language switcher to navigate to the published sibling translation when one exists. If it does not exist, use a deliberate safe fallback (such as the localized directory) and retain the actual source-language notice; never create a broken or falsely translated URL.
5. Make the English Call detail URL the only indexable canonical; keep the Persian shell accessible if desired but noindex it and canonicalize to the English content.
6. Define and test canonical behavior for query variants and pagination. Avoid duplicate crawl paths while retaining access to unique records on later pages.
7. Make robots rules explicit for /api and /admin roots and their descendants, preserve public Google/Bing/OAI search access, and keep robots policy separate from access control.
8. Add automated route-manifest tests for indexable/noindex policy, status, canonical host/path, language/direction, hreflang reciprocity, redirect behavior, and absence of private content.

**SEO-2 — Sitemap, discovery, and change notification**

1. Keep sitemap entries exactly aligned with public canonical indexable pages and actual published locale versions.
2. Correct sitemap lastmod using a true last meaningful published-content modification timestamp. Do not use a draft/internal updatedAt that has not changed public content.
3. Optimize sitemap generation so requests do not execute an unbounded series of sequential page queries. Add cache/revalidation where safe, clear metrics/logging, and a sitemap index/partitioning strategy before 50,000 URLs or 50 MB per sitemap file.
4. Keep a single root sitemap URL advertised in robots.txt. Submit it to verified Google Search Console and Bing Webmaster Tools.
5. Implement Bing IndexNow only after domain/key ownership is ready. Make the key file available at its required public URL and notify only canonical public URLs after actual publish, substantial public update, archive/delete, or URL change. Use bounded retries and observable outcomes; never submit drafts, private Alpha Plus URLs, every route on deploy, or every routine database update.
6. Test sitemap parity automatically: every sitemap URL must be canonical, publicly reachable, indexable, and non-redirecting; every intended public detail URL must be included or linked by a crawlable page.

**SEO-3 — Structured data, social previews, and entity identity**

1. Retain the global Organization and WebSite graph with stable @id values. Add the owner-approved logo and verified sameAs URLs only after confirmation.
2. Keep Article markup on editorial Article pages. Review Report markup for Opportunity/Call detail semantics and retain it only where it accurately describes the visible content. Do not mark a Call as a purchasable financial product or investment outcome.
3. Add stable author Person references and profile URLs only where the authors are real and their profiles are actually available. Represent reviewer/publisher data only when visible and factual.
4. Correct dateModified and all publication timestamps. Add BreadcrumbList only when a corresponding visible breadcrumb trail and true hierarchy exist.
5. Add accurate share images with real, licensed MemeLand assets or generated page previews; give them correct dimensions, alt text, and absolute URLs. No fake token logos, stock artwork passed off as project identity, fabricated social links, or private content in Open Graph previews.
6. Validate JSON-LD syntax, graph links, canonical IDs, language, dates, source citations, and visible-content parity. Use Schema.org validation and Google's Rich Results Test where a supported Google feature applies. A valid schema graph does not guarantee a rich result or better ranking.
7. Do not add FAQPage, rating, review, Product, or financial-performance markup unless the content and the relevant search feature rules genuinely support it. Never add structured data that is hidden from readers.

**SEO-4 — Content quality and AEO/GEO editorial system**

1. Create a query/intent map by audience and locale from actual Search Console/Bing data and audience research. Separate informational, research, comparison, and trading-intent questions; do not keyword-stuff or build pages for every phrase.
2. Build topic clusters around the actual MemeLand product: DEX and memecoin research methodology, token identity/chain/contract verification, opportunity evaluation, risk and invalidation, setup mechanics, source quality, and market structure. Each page must add original evidence or analysis.
3. For each Article: require a helpful summary, descriptive title, H2/H3 hierarchy, author/byline, publication and meaningful update time, primary sources, useful explanation beyond source paraphrase, and clear limitations/corrections.
4. For each Opportunity: present verified identity, type, chain/symbol/contract where applicable, concise thesis, evidence, risks/catalysts, source dates, and genuinely related Calls/Updates. Separate facts from interpretation.
5. For each Call: expose issue time, author, horizon, visibility, exact decimal terms and quote symbol, invalidation/risk condition, source evidence, and append-only later events. Keep the Public/Alpha Plus boundary intact.
6. For each Update: keep the author, timestamp, parent Opportunity, distinct source evidence, and relationship to the original thesis visible. Do not silently rewrite past Calls.
7. Add concise answer-first summaries and contextual definitions only where they help readers. Use comparison tables for comparable verified values. Use FAQs only when real user questions and reviewed answers exist; do not create FAQ blocks solely for schema.
8. Maintain accurate Persian and English editorial versions. Machine translation alone is not a publishable translation. Each localized title, description, heading, body, source note, author attribution, and schema value must match the language of that version.
9. Keep risk disclosures, conflicts of interest, methodology, and the distinction between observed movement, paper outcomes, and actual account returns close to relevant financial claims.
10. Add an editorial publish checklist for source validity, originality, author/reviewer, title/description, language, visible schema facts, risk/limitations, dates, and correction path.

**SEO-5 — Performance, accessibility, and runtime stability**

1. Capture a Lighthouse/field baseline by route template and locale before optimization. Measure mobile and desktop, cold/warm visits, image/font loading, server response, and page transitions.
2. Track Core Web Vitals at the 75th percentile where field data is available: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. Use lab data to diagnose; do not treat a Lighthouse score as field proof or a ranking guarantee.
3. Public routes currently use dynamic rendering in several page modules and the DAL uses request-level React caching. Measure TTFB/database cost before changing this. Add shared caching only for published public content with explicit invalidation on publish/update/archive; Admin, Member, draft, entitlement, and personalized responses remain private/no-store.
4. Optimize real LCP images, image dimensions/formats, layout reservations, local font loading/preload/subsetting, CSS delivery, and unused client JavaScript only after measurements show a bottleneck. Do not remove approved fonts or branding by assumption.
5. Keep semantic HTML, crawlable <a href> links, correct heading structure, alt text, language and direction, keyboard accessibility, and mobile layouts as joint accessibility/SEO acceptance criteria.
6. Maintain HTTPS, stable availability, correct HTTP status, bounded redirects, cache headers, compression, and safe security headers. A CSP is a separate security release gate and must be designed/tested for the actual Next.js runtime; do not claim CSP or SEO ranking benefits without evidence.
7. Keep important public content visible in the initial response and test with JavaScript disabled or crawler-compatible HTML inspection where practical.

**SEO-6 — Measurement and ongoing governance**

1. After domain verification, configure Google Search Console and Bing Webmaster Tools. Submit the production sitemap, inspect representative URLs per route type and locale, and resolve crawl/index/canonical/manual-action/security issues.
2. Use Search Console for impressions, clicks, CTR, query/page performance, indexing, Core Web Vitals, rich-result issues, and Google's generative Search reporting where available.
3. Use Bing Webmaster Tools for crawl/index/sitemap health, IndexNow status, and the AI Performance report (cited URLs and aggregated grounding-query/citation trends). Treat AI citations as observed sampled activity, not ranking, traffic, causality, or authority.
4. Monitor access logs and HTTP responses for verified Googlebot, Bingbot, OAI-SearchBot, and other permitted crawlers. Verify crawler identity using each provider's published verification/IP guidance; user-agent text alone can be spoofed.
5. Monitor OpenAI Search visibility via permitted OAI-SearchBot crawl evidence and genuine referral data where available. Do not promise or claim a dedicated OpenAI citation dashboard, guaranteed citations, or ranking control.
6. Establish a monthly technical review and a quarterly editorial/topic review. Compare by locale and page type; investigate loss of indexing, wrong canonical, stale content, crawl errors, Core Web Vitals regressions, and changes in AI citations without assuming a single cause.

### 8.5 Release acceptance checklist

SEO/GEO/AEO is not accepted until all applicable items pass:

- The production domain is verified, HTTPS-only, and consistently canonical across redirects, metadata, sitemap, Open Graph, and internal links.
- Every route has a documented index policy. Indexable pages return 200 and have unique correct-locale titles/descriptions, one correct canonical, and meaningful server-rendered content. Noindex/private routes are absent from sitemap.
- Every genuine translated pair has reciprocal, self-inclusive hreflang and locale-specific canonical URLs. No source-language fallback is presented as a translation.
- Public Calls are indexable only at the English canonical. Alpha Plus data never leaks into public HTML, JSON-LD, sitemap, metadata, or unprotected APIs.
- robots.txt explicitly allows the intended search crawlers, excludes protected roots from routine crawling where appropriate, and matches the approved training policy.
- Sitemap contains only canonical, public, published, indexable, non-redirecting URLs, with accurate meaningful lastmod values, correct pagination/locale coverage, and a scalable generation strategy.
- Structured data parses, has stable entity references, matches visible facts, and has no invented properties or incorrect dates.
- Social previews render with accurate page-specific metadata and images where available.
- Content passes the page-type editorial checklist, with real authors, sources, methodology, risks, timestamps, and language review.
- Automated tests cover route/index parity, metadata uniqueness, canonicals, hreflang, robots, sitemap, privacy boundaries, and schema parity.
- Field Core Web Vitals and Search Console/Bing monitoring are established after production data exists. Do not claim field performance before sufficient data is available.

### 8.6 External owner decisions and release dependencies

- **Canonical production domain:** the owner reports that `MemeLandPro.com` has been purchased, but the domain is not yet connected to hosting and the website has not launched. Record `memelandpro.com` as the reserved project domain only; it is **not** an active production origin. Before launch, choose the canonical host (apex or `www`), connect DNS to the selected host, provision HTTPS, verify permanent redirects and domain ownership, then set production `APP_URL` to the verified HTTPS origin. Do not hardcode a production URL, publish production canonicals/sitemaps, or submit webmaster ownership before those checks pass.
- **Google-Extended policy:** current wildcard robots behavior implicitly allows it. Decide whether to allow or disallow Google-Extended, understanding that it affects Gemini AI training and non-Search grounding, not Google Search inclusion or AI Overviews/AI Mode. Recheck Google's announced shared __usage_ai-training token support before launch in 2027.
- **Verified organization identity:** approve the logo file, official organization details, and any public social URLs before adding them to Organization schema or sameAs.
- **Real author profiles and reviewer policy:** approve the information that can be shown publicly; no fabricated bios/credentials.
- **Public content policy:** approve when Contact can become indexable and when (if ever) Track Record can be made public after its methodology/evidence gate.
- **AI crawler preference:** current policy allows OAI-SearchBot and blocks GPTBot. Revisit only with explicit owner approval; ChatGPT-User is user-initiated fetching, not the automatic search crawler.

### 8.7 Official reference set — reviewed 2026-12-09

- Google, Optimizing your website for generative AI features in Search: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide and May 15, 2026 announcement: https://developers.google.com/search/blog/2026/05/a-new-resource-for-optimizing.
- Google, Search Essentials: https://developers.google.com/search/docs/essentials, people-first content: https://developers.google.com/search/docs/fundamentals/creating-helpful-content, SEO developer guidance: https://developers.google.com/search/docs/fundamentals/get-started-developers, canonicalization: https://developers.google.com/search/docs/crawling-indexing/canonicalization, localized versions/hreflang: https://developers.google.com/search/docs/specialty/international/localized-versions, sitemaps: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap, structured data policies: https://developers.google.com/search/docs/appearance/structured-data/sd-policies, and Core Web Vitals: https://developers.google.com/search/docs/appearance/core-web-vitals.
- Google, Google-Extended token: https://developers.google.com/crawling/docs/google-extended and generative AI content controls: https://developers.google.com/search/docs/fundamentals/gen-ai-controls.
- Bing, Webmaster Guidelines: https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a, IndexNow URL submission: https://www.bing.com/webmasters/help/URL-Submission-62f2860b, AI Performance report: https://www.bing.com/webmasters/help/ai-performance-9f8e7d6c, and AI Performance public preview announcement: https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/.
- OpenAI, Crawler overview and robots controls: https://developers.openai.com/api/docs/bots.
