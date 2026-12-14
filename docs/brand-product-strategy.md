# MemeLand — Brand & Product Strategy

**Status:** Owner brief consolidated; product decisions requiring approval are explicitly marked  
**Date:** 2026-12-07  
**Repository:** https://github.com/MehdiGhouryani/Memeland_website  
**Branch:** `main` only  
**Authority:** This document records brand and business intent only. `PROJECT.md` is the sole implementation contract for ChatGPT and developers, including current architecture, security, data contracts, UX priorities, acceptance gates, and execution order. This brief is not a parallel implementation roadmap.

## 1. Brand identity

- **Brand:** MemeLand
- **Positioning:** A specialist DEX research and opportunity-intelligence platform with a professional trading community.
- **Core domains:** DEX trading research, memecoin research, early opportunity discovery, on-chain analysis, project evaluation, entry planning and risk analysis.
- **Mission:** Identify and investigate emerging opportunities early, publish independent research with evidence, and help the community make better-informed decisions.
- **Vision:** Become a trusted and influential specialist source for research and analysis of emerging DEX opportunities in the Iranian market.
- **Primary tagline:** **MemeLand | Discover Early. Enter Smart.**
- Supporting line: **MemeLand؛ یک قدم جلوتر از بازار.**

Brand claims must be earned through research quality, transparent records, source evidence and consistent methodology. Do not claim guaranteed returns, low risk, certain outcomes, or unverified market leadership.

## 2. Product promise and operating principles

The MemeLand website is the brand's public introduction: it should communicate a distinctive identity, explain the evidence-led research approach, show genuine published work and make performance transparency a visible priority. It should not become a feature-heavy trading application. The underlying opportunity and trading workflows remain domain capabilities, but they should not dictate the public navigation or overwhelm the MVP.

1. Research before promotion.
2. Every published claim should have a source, owner and review state.
3. Every Call/Signal must preserve its original issue time and terms.
4. Later amendments must be visible events, not silent edits to history.
5. Successful and unsuccessful calls must remain discoverable under a fair, approved reporting policy.
6. Market movement, paper-signal outcomes and actual execution returns are different measures and must never be conflated.
7. Public and Alpha Plus access must be enforced on the server, not only hidden in the interface.
8. No invented projects, contributors, testimonials, token metadata, prices, statistics, performance or community links.
9. Risk disclosures and conflicts of interest must be clear and close to relevant research/calls.
10. The website remains independent from the Telegram bot and its operational database unless a separately approved integration contract is implemented.

## 3. Product information architecture

The wider business areas remain part of the long-term product vision, but the public website MVP is brand-first. Keep navigation centered on Home, About, Research and Track Record. Market and Member access remain available as secondary destinations only when they serve a real visitor task. This document records product intent; `PROJECT.md` remains the single implementation contract.

| Business area | Product role | Current route / proposed route |
|---|---|---|
| Home | Brand promise, discovery paths, verified highlights | `/` |
| Market / Calls | Primary destination for Public and Alpha Plus Calls | `/market`; details `/calls/:slug` |
| About Us | Mission, method, team and verified credentials | `/about` |
| Research & Articles | Editorial library, education and analysis | `/research` |
| Projects / Opportunities | Research profiles and project lifecycle | `/projects` |
| Track Record | Methodology-backed record ledger and performance | `/track-record` (deferred/noindex until approved) |
| Hall of Fame | Curated historical highlights linked to original records | proposed; do not launch until evidence workflow is ready |
| Community & Rewards | Contributor profiles, Alpha Callers, Signal Providers and rewards | proposed; phased after policy approval |
| Contact Us | Verified contact and collaboration channels | `/contact` |

### Navigation rules

- Home is reached through the brand mark. Primary public navigation is About, Research and Track Record.
- Research is the editorial destination and may group Articles, Opportunities and Updates without promoting each as a separate top-level destination.
- Market remains reachable but is not the dominant public-site CTA in the brand MVP.
- Contact, Risk Disclosure and other utility/legal pages remain accessible from the footer when their content is verified.
- Hall of Fame and Community can be introduced as discoverable destinations when their data, policy and admin workflows are ready; do not add empty or decorative navigation items.
- Preserve existing stable URLs and redirect legacy routes rather than breaking bookmarks or search indexing.

## 4. Home page content contract

The Home page should communicate what MemeLand does and direct visitors to useful, real content. Recommended sections:

1. **Hero:** introduce MemeLand's perspective on emerging DEX opportunities with a clear, evidence-led promise. Primary CTA: About / approach. Secondary CTA: Track Record. Do not imply guaranteed outcomes or live market data.
2. **What We Do:** Early Gem Discovery, DEX Research, Entry Strategy and Independent Analysis. Describe capabilities, not promised outcomes.
3. **Trust and method:** explain evidence, review, risk and correction principles. Display numerical activity only when sourced, reproducible, defined and timestamped.
4. **Latest Research:** Real published articles and research updates.
5. **Selected Opportunities:** Real published profiles with accurate lifecycle status.
6. **Track Record / Hall of Fame preview:** Only approved records with methodology, original issue evidence and loss/failed outcomes represented fairly.
7. **Community:** Explain participation and link to verified community destinations; no fabricated member counts or testimonials.

Avoid a wall of statistics, fake live tickers, unsupported market widgets and repetitive feature cards. Every section must have a clear purpose and one primary action.

## 5. Research & Articles

Research is the editorial library. It includes educational explainers, DEX and on-chain research, project/narrative analysis, methodology and risk education.

Each article should support:
- Title, slug, cover image and meaningful alt text
- Category and tags (tags are a proposed extension; reuse current category system first)
- Audience/reading level where useful
- Author/analyst identity from verified admin/member records
- Original publication and update timestamps
- Locale and actual content language
- Structured rich-text body
- Source references and citations
- Related articles, opportunities and updates
- Draft, review, approved, published and archived lifecycle
- Immutable revisions and audit trail

Do not publish an untranslated article as if it were translated. Keep the existing source-language disclosure and locale-specific publication rules.

## 6. Projects / Opportunities

An Opportunity is a durable research profile; a Call is a distinct, time-stamped setup. Do not merge these entities.

Each Opportunity may contain:
- Project identity, category/type, ticker and canonical chain/contract identity when applicable
- Official links and verified social channels
- Launch date only when evidenced
- Research thesis, catalysts, risks, strengths and weaknesses
- Tokenomics and holder/liquidity/market-cap observations with source and observation time
- Contract/security review and limitations of that review
- Team/developer information only when attributable to public sources
- Related articles, Calls, Updates and evidence
- Locale-specific editorial status and immutable revisions

Requested lifecycle vocabulary:
- UNDER_RESEARCH
- EARLY_DISCOVERY
- ACTIVE
- COMPLETED
- ARCHIVED

**Mapping rule:** These are product-facing concepts, not permission to change existing persisted enums blindly. Map them to existing Opportunity lifecycle/status fields where semantically correct. Any new enum or migration requires a compatibility review and migration tests. A status must not imply a financial recommendation.

Token and chain data must include provenance, observation time and source. Historical snapshots must not be overwritten by a newer market value.

## 7. Calls / Signals and immutable issue evidence

The existing separate Call/Signal domain is the foundation. Preserve its contracts and stable details.

A Call must preserve:
- Opportunity identity and setup number
- Audience: PUBLIC or ALPHA_PLUS
- Delivery type and trading horizon as separate dimensions
- Exact decimal price strings and explicit quote asset
- Original issued timestamp (UTC), author and source evidence
- Entry plan, targets, invalidation condition and risk disclosures
- Review/approval/publication state
- Immutable issued terms and revision/event history
- Live updates, fills/observations and closure/cancellation/revocation events where supported

**Critical rule:** once issued, the original timestamp, audience and terms cannot be silently edited. Corrections and amendments create attributed, timestamped events. An issued Call must not be deleted to hide an outcome.

Community-submitted Calls must enter a separate submission/review workflow. They must not appear as official MemeLand Calls until verified and approved by an authorised reviewer.

## 8. Track Record and Hall of Fame

These are related but distinct experiences:

- **Track Record** is the complete, methodology-governed population of eligible records, including losses, cancellations, open and revoked records with transparent status breakdowns.
- **Hall of Fame** is a curated editorial view of notable historical discoveries. Every highlight must link to the original Call/Signal, immutable issue evidence, Opportunity profile and the corresponding Track Record record. It is not a substitute for the complete record ledger.

Potential record fields:
- Opportunity and original Call reference
- Original issue date/time and timezone display
- Market/price observation at issue, with venue/source, liquidity and timestamp
- Subsequent observations and highest observed price/market cap, with source and timestamp
- Calculation basis, quote asset and decimal precision
- Public/Alpha Plus audience
- Original source post URL or evidence artifact
- Current lifecycle and correction status
- Evidence completeness and independent reviewer
- Methodology version

A maximum observed market cap or price is not proof that a user could execute at that value. Disclose liquidity, venue, source, observation cadence, slippage limitations and whether the metric is merely an observed market move.

The existing `docs/performance-methodology-v0.1.md` remains the controlling technical proposal. It is a DRAFT and requires owner approval. Do not implement public performance totals or ROI claims until its policy decisions, evidence pipeline and acceptance tests are approved and complete.

## 9. Community, Alpha Callers and Signal Providers

Two proposed contributor tracks:

### Alpha Callers
Community contributors who submit early project discoveries with evidence. Proposed flow:
1. Submit an opportunity/call privately with source links and original timestamp evidence.
2. System records submitter identity, submission time and immutable evidence.
3. Authorised MemeLand reviewer checks novelty, evidence, contract/market risks and conflicts.
4. Accepted submission is linked to an Opportunity and, if appropriate, a separately issued Call.
5. Performance is monitored under the approved record methodology.
6. Reward eligibility is determined only under published rules.

### Top Signal Providers
A contributor profile/leaderboard may evaluate:
- Evidence quality and accuracy
- Timeliness, measured against an explicit baseline
- Risk disclosure and invalidation discipline
- Analysis quality
- Consistency across the full eligible record population
- Transparency, corrections and conflict disclosure

Do not rank by raw maximum multiplier alone. A ranking requires minimum sample size, observation window, weighting policy, risk treatment, handling of deleted/revoked/failed records, anti-gaming rules, appeals and a public methodology version.

### Rewards policy — blocked decisions

The brief proposes allocating 25% of subscription revenue to contributor rewards. This is a business proposal, not an implemented or approved financial rule.

Before implementation, owner approval is required for:
- Definition of eligible revenue (gross/net, refunds, taxes, payment fees and chargebacks)
- Reward pool period, accrual and settlement
- Contributor eligibility, minimum thresholds and disqualifying conduct
- Allocation formula between Alpha Callers and Signal Providers
- Fraud, collusion, self-referral and conflict-of-interest controls
- Disputes, appeals, clawbacks, account suspension and audit
- Jurisdictional, tax, consumer and financial-promotion legal review
- Whether subscription billing will exist at all and how it relates to current invitation-only Alpha Plus access

No payment, wallet payout, subscription checkout, automatic renewal or reward liability is to be implemented until these decisions are approved. Keep manual Alpha Plus entitlement separate from any future commercial subscription.

## 10. Membership and access

Current implementation:
- Invitation-only member accounts and email OTP
- Separate member identity/session from admin identity
- OWNER-managed Alpha Plus entitlement, expiry and revocation
- Server-side access enforcement and audit

Do not introduce public self-registration, pricing, checkout, payment processing, automatic renewal or self-service upgrades without a separate approved commercial specification. “VIP” in the supplied brief should map to the existing product term **Alpha Plus** unless the owner explicitly approves a rename.

## 11. Admin control plane — target capabilities

The admin remains a role-gated workspace, not a second public website. Extend existing workbenches before introducing duplicate CMS systems.

Target modules:
- Overview and operational status (only real metrics)
- Articles, categories, sources and translations
- Opportunities, identity, revisions and updates
- Calls/Signals, submissions, reviews, immutable event ledger
- Track Record evidence, observations, methodology and approvals
- Hall of Fame curation linked to approved records
- Members, invitations, Alpha Plus entitlements and audit
- Community contributors, submissions, moderation and leaderboard policy
- Reward pool ledger and settlement approvals (only after policy approval)
- Site settings, verified social/contact links, legal/risk disclosures
- Audit log and role/permission management

All state-changing operations must be authorised server-side, validated at boundaries, attributable and auditable. Avoid one giant admin page; use clear modules and role-specific navigation.

## 12. Editorial, legal and risk language

- Use clear, factual language. Distinguish research, opinion, educational content, signal/setup and historical observation.
- Disclose conflicts, sponsorships, token holdings or compensation where applicable.
- Explain that DEX and memecoin markets are volatile and may involve liquidity, contract, market-manipulation, custody and execution risks.
- Do not say “guaranteed profit”, “risk-free”, “safe investment”, or imply a signal guarantees an outcome.
- Add appropriate jurisdiction-specific legal review before public launch of recommendations, performance claims, paid access or reward programmes.
- Do not claim regulatory approval, licensing, GIPS compliance or other certifications without verified basis and legal approval.

## 13. Visual and interaction direction

Preserve MemeLand's near-black surfaces, mint accent, deep-teal/gold geometric M ribbon emblem and approved DEX discovery artwork (WebP), Estedad Persian font and Inter Latin/market font. The M ribbon remains the one primary brand mark. A purpose-limited frog-coin illustration may appear only in the About page's meme-culture editorial section; it must never become a site-wide mascot, token identity or endorsement. A minimal radar motif may support the Market filter control. Keep the visual balance premium research/market intelligence with a restrained meme-culture personality; avoid cartoon mascots and emoji-based marks.

Priorities:
- Clear information hierarchy and readable financial data
- Consistent cards, badges, statuses, tables, filters and detail layouts
- Strong Persian RTL and English LTR support
- Responsive mobile-first behavior
- Accessible keyboard and screen-reader interaction
- Reduced-motion support
- Real loading, empty, error, locked and success states
- No decorative fake charts, counters or live indicators

External products may inform interaction principles only; never copy their brand, design assets, wording or distinctive compositions.

## 14. Explicit non-goals

Unless separately approved, MemeLand website does not:
- Execute trades or connect to user exchange accounts
- Custody wallets or private keys
- Read/write the Telegram bot database
- Automatically import Telegram posts
- Claim verified execution where only a price observation exists
- Generate performance statistics from incomplete evidence
- Sell subscriptions or issue automatic renewals
- Pay rewards or make financial transfers
- Fabricate contributors, teams, token facts or community numbers


### Approved complementary asset family — 2026-12-08

- **Primary identity:** `public/brand/memeland-emblem.webp`, the existing owner-approved geometric M ribbon. Retain it in shared BrandMark, header/footer and generic brand states.
- **Home signature:** `public/brand/memeland-hero-frog.webp`, the owner-approved 896×504 3D meme-culture hero: relaxed green mascot in a purple hoodie, illustrative meme-coin characters, floating island and a violet/blue, green and warm-gold palette. Keep all page copy and calls to action in HTML.
- **Meme-culture accent:** `public/brand/memeland-frog-coin.webp`, original 288×288 transparent WebP. Use only in the existing About page's meme-culture editorial panel. The art is illustrative and does not depict a real token or imply endorsement or market coverage.
- **Analytical accent:** `public/brand/memeland-market-radar.webp`, 128×128 transparent WebP. Use as a small decorative image in the Market filter summary control; do not promote it to a second logo.

The home hero deliberately adds violet/blue atmosphere, saturated green and warm-gold coin accents to the established mint/deep-teal product interface. It remains a self-contained image in both themes and is not inverted or CSS-filtered. Its small pixel M motifs are decorative apparel/flag details; the geometric M ribbon remains the sole primary brand mark. The meme-coin faces are illustrative references, not official token/network logos or endorsements. No wordmark, product copy, market data or CTA is embedded in the hero image.
