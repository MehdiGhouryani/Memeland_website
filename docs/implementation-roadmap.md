undefined

### 2026-12-08 — Priority 2, audit pass 1 (reference tracing + exact CSS deduplication)

- [x] Reconfirmed `main` HEAD before the batch and used expected-head protection for the commit.
- [x] Inventoried 202 tracked files and grouped the Next.js routes, components, modules, libraries, scripts, tests, Prisma migrations, public assets and configs.
- [x] Traced suspected low-usage modules: Better Auth options are used by runtime and CLI config; trusted locale signing is used by Proxy/request locale; performance decimal contracts are used by Call schemas and public DAL; loading/error views are used by Next route boundaries; backup/restore scripts are wired to package commands and tests; CI mail mock and SQLite extras have explicit smoke/schema-test references.
- [x] Audited CSS selector repetition. Kept differing declarations and responsive overrides. Removed only two exact same-context duplicate rules and added regression assertions.
- [ ] Continue full import/re-export and static asset reference graph for all source files; record any candidate as retained unless runtime/CLI/test/config references are disproven.
- [ ] Complete dependency audit against package scripts, runtime imports, tooling/config, typechecking and lockfile before any package removal.
- [ ] Complete CSS unused-selector review with rendered-route/class evidence before removing any rule.
