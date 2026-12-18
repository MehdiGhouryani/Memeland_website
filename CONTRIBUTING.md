# Contributing and repository workflow

## AI-assisted changes

Start with [AGENTS.md](./AGENTS.md), then [PROJECT.md](./PROJECT.md) and the task-specific row in [docs/AI_CONTEXT_MAP.md](./docs/AI_CONTEXT_MAP.md). Do not instruct agents to read the entire documentation tree. Update the single relevant contract only when a durable decision or current status changes.

## Source of truth

Read [PROJECT.md](./PROJECT.md) before changing the application. It is the only authoritative product contract and current-status record. Its [technical backlog](docs/UNIFIED_INTEGRATION_PLAN.md) holds the detailed work items. The [README](./README.md) is the entry point; the [documentation index](./docs/README.md) explains the supporting references.

## Branch policy

- `main` is the canonical implementation branch.
- The repository owner has explicitly authorized small, coherent direct commits to `main`. This remains the current workflow; do not impose a PR-only process without the owner's approval.
- Use short-lived topic branches when work is risky, independently reviewable, or involves another contributor. Branch from the latest `main`, keep one concern per branch, and open a PR back to `main`.
- Suggested names: `fix/<short-description>`, `chore/<short-description>`, `docs/<short-description>`, `test/<short-description>`, or `feat/<short-description>` only when a feature is explicitly approved.
- Never force-push over another person's work. Do not keep a branch after its change has been merged or explicitly superseded.
- Delete merged topic branches. Preserve closed-unmerged or orphaned branches until their unique commits and file changes have been reviewed.

## Commit messages

Use Conventional Commit-style messages:

- `fix(scope): ...`
- `chore(scope): ...`
- `docs(scope): ...`
- `test(scope): ...`
- `refactor(scope): ...`
- `feat(scope): ...` only for owner-approved product scope.

Keep each commit small and explain the reason, not just the files changed. Do not combine a product change, a mechanical file move and unrelated cleanup in one commit.

## Verification

Use the scripts already defined in `package.json`. For a normal application change, run the relevant subset of:

```sh
npm ci
npm run db:validate
npm run db:generate
npm run db:check-drift
npm run typecheck
npm run lint
npm test
npm run build
```

Run `npm run db:deploy` only against an isolated/local test database. For changes to Admin, Member, authentication, authorization or browser smoke behavior, also run `npm run test:admin-auth` with the isolated test setup. Inspect the exact-head GitHub Actions result before starting the next implementation batch.

For UI changes, inspect real browser screenshots in both Persian RTL and English LTR where applicable, in both themes and at affected mobile/desktop widths. Build success alone is not visual acceptance.

For schema, authorization, publication, evidence or financial-data changes, add negative tests and preserve existing data/security boundaries. Do not weaken a test merely to make CI green.

## Repository hygiene

- Keep secrets, `.env` files, production databases, SQLite WAL/SHM files, encrypted backups, browser artifacts, screenshots from synthetic CI, build output and local logs out of Git.
- Commit only the sanitized `.env.example`; never add real credentials or customer/member data.
- Update `PROJECT.md` in place after a meaningful implementation batch. Do not create a second roadmap, project-status file or chronological diary.
- Add or update a focused document only when it has a distinct purpose; link it from the documentation index.
- Review Dependabot updates weekly. Inspect release notes and peer compatibility before merging.
- Review open PRs, issues, failed workflows and stale branches at least monthly.
- Create a version tag or GitHub Release only after the owner approves the release and the production gates in `docs/MANUAL_RELEASE_ACCEPTANCE.md` are satisfied.
