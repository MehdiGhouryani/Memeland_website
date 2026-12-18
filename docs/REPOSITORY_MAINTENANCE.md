# GitHub repository maintenance

Verify current settings on GitHub before changing policy. Use [PROJECT.md](../PROJECT.md) for the working agreement.

## Repository settings to apply in GitHub

1. **Automatically delete head branches:** enable it so merged PR branches do not accumulate.
2. **Merge strategy:** keep squash merge enabled; disable merge commits and rebase merge for a compact, consistent history.
3. **Protect `main` without changing the owner's current workflow:** prevent force-push and branch deletion. Preserve the owner's explicitly authorized direct commits to `main`; do not enable a PR-only rule unless the owner changes the policy in `PROJECT.md`.
4. **If the project later moves to PR-only collaboration:** require the `CI / verify` check on PRs targeting `main`, resolve review conversations before merge, and require review appropriate to the number of active maintainers.
5. **Actions security:** keep the workflow's minimal `contents: read` permission and concurrency cancellation. Do not add repository secrets to CI unless a test genuinely requires them; production credentials must never be used in CI.
6. **Releases:** create a version tag and GitHub Release only after the production release gates and owner approval are complete.

## Recurring maintenance

### After every implementation batch

- Check the current `main` SHA and latest CI result before editing.
- Keep commits coherent and use the commit conventions in [CONTRIBUTING.md](../CONTRIBUTING.md).
- Inspect exact-head CI before beginning the next batch.
- Update [PROJECT.md](../PROJECT.md) in place with verified status and one immediate next task.
- Keep local databases, secrets, browser output, screenshots and build artifacts out of commits.

### Weekly

- Review Dependabot npm and GitHub Actions updates.
- Read changelogs and check peer compatibility, lockfile changes, Prisma/SQLite impact and CI before merging.
- Do not auto-merge major dependency changes.

### Monthly

- Review open PRs/issues, failed Actions runs, stale branches, labels and release status.
- Delete merged/superseded branches after verifying the PR state and current head.
- Confirm that the documented branch policy and GitHub settings still match the actual repository.
