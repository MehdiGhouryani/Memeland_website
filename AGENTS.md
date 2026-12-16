# AI Agent Instructions — MemeLand

Read this file first. It is the repository entrypoint for AI coding agents.

## Start here — do not load the whole repository

1. Read [PROJECT.md](PROJECT.md) for the compact product contract, invariants and current task state.
2. Read [docs/AI_CONTEXT_MAP.md](docs/AI_CONTEXT_MAP.md) and select only the task-specific source, contracts and tests.
3. Read a specialist document only when the task touches its domain:
   - [UX contract](docs/UX_CONTRACT.md): page design, responsive UI, accessibility, themes, localization.
   - [SEO contract](docs/SEO_CONTRACT.md): metadata, robots, canonical URLs, sitemap and discoverability.
   - [Unified integration plan](docs/UNIFIED_INTEGRATION_PLAN.md): website/Telegram architecture and planned phases.
   - [Bot handoff](HANDOFF.md): the bot's current phase and immediate task.
   - [Operations](ops/README.md): staging, deployment, backups, restore and rollback.
   - [Performance methodology](docs/performance-methodology-v0.1.md): draft only; public performance publication is blocked.
4. Inspect the exact files and their callers before editing. Do not read all docs, all tests, or every source file by default.

## Authority and freshness

- Owner's latest explicit instruction wins.
- [PROJECT.md](PROJECT.md) is the single source of truth for product/engineering invariants, current phase and immediate next task.
- Current source, Prisma schema/migrations, tests and exact-head CI outrank stale prose or historical commit reports.
- Re-fetch `main` HEAD and latest relevant CI at the start of every task. Never trust a SHA, run ID, branch setting or completion claim copied from an older document.
- `docs/AI_CONTEXT_MAP.md` is navigation, not another roadmap. Specialist documents contain domain contracts only.
- Dated audit/progress reports are historical evidence; never use them as current task state.

## Required change procedure

1. Confirm `main` HEAD, clean/expected base, latest relevant CI and owner scope.
2. Use the context map to identify the smallest affected route/handler → service → contract/data boundary → test chain.
3. Trace callers, imports, state transitions, styles, migrations and runtime registration before moving or deleting code.
4. Make one coherent change. Preserve URLs, data, roles, entitlement checks, review lifecycle and compatibility unless explicitly authorized.
5. Add/update focused tests, including denied/negative cases for trust-boundary changes.
6. Run the narrow checks, then the required exact-head CI. For UI work inspect screenshots in affected locales/themes/viewports.
7. Update the relevant source-of-truth document only if a lasting decision or current status changed. Do not append a diary or copy status into multiple files.
8. Commit to `main` with an expected-head lease and no force-push. Inspect the resulting commit and its CI before declaring completion.

## Repository status labels

Use these labels in context notes when they materially help prevent accidental edits:

- **ACTIVE** — part of the current runtime or supported product path.
- **TRANSITIONAL** — still required by current callers but scheduled for replacement; do not delete or expand its authority.
- **TEST_ONLY** — used by tests/harnesses but not registered in the production runtime.
- **LEGACY** — retained for compatibility/history; not a source of new product behavior.
- **ARCHIVED** — historical reference; do not use as an implementation target.

A folder name alone does not establish status. Confirm imports, handler registration, runtime route registration and tests. See the bot/site-specific warning in [bot/signal_bot/site/README.md](bot/signal_bot/site/README.md).

## Token and scope discipline

- Prefer the shortest relevant context chain. Do not re-read `PROJECT.md`, `README.md`, `HANDOFF.md` or specialist docs unless the task requires it.
- Do not copy long specifications into prompts or create parallel AI prompts/roadmaps.
- Do not split a file solely because it is large. Split only when a coherent responsibility boundary improves navigation, testing or ownership.
- Do not refactor unrelated code, redesign approved UI, invent data, add dependencies or expand product scope.
- If a path is marked TRANSITIONAL or TEST_ONLY, do not treat it as the current implementation target without proving why the task requires it.
