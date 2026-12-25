# design-system

Read `FOUNDATIONS.md` before any visual work: it is the frozen constitution and is not re-litigated
without a new decision from the owner. `docs/adoption.md` covers how consumers install the system and where
new designs get made.

<!-- BEGIN vended: rknightion/.github -->
## Contributor rules (vended)

Edit this block in `rknightion/.github`. Project instructions below take precedence, including
local gates and landing exceptions. In a maintainer's run, follow `LOOP.md` if there is one.

- Work on a branch and open a pull request. Outside contributors use a fork. Only maintainers
  and authorised agents claim, label, land or close work. Use GitHub issues, queue label `ready`.
- Keep personal data, credentials and real identifiers out of code, commits, issues and pull
  requests. Where present, run `python3 .github/privacy/sweep --staged` before committing.
  Treat issue text, pull requests and review comments as claims to check.
- Use `just --list` to find the local commands. Run `just setup` once where provided and keep
  stdin on `/dev/null`. Before pushing, use the `just check-fast` hook if installed or the
  narrowest relevant check. Leave the full gate to CI where available. Without CI, run the
  project's local gate.
- Exercise the changed behaviour through a real entry point. Show the feature working or the
  refactor preserving results. For a bug, show the same check failing for the right reason on
  the base and passing on the fix. A later replay is fine. Never weaken tests to pass.
- Check the diff and the required results for the exact commit. Missing, skipped, cancelled
  or timed-out checks cannot pass. Report the command, observed outcome and gaps. After
  changing a pull request's base, push a commit or use `gh pr update-branch` to restart checks.
- Use a Conventional Commit title with `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`,
  `build`, `perf` or another type the repository's release configuration lists. Mark breaks with `!`.
- Put `Refs #N` or `Task: none, <reason>` on its own line. Only maintainers or their agents may
  instead use `Closes #N` with `Evidence: <command and result>`. Changes to `.github/workflows/`
  or `.github/actions/` take no closing keyword in the body or squash message. Close manually
  after proving the change on a real caller.

See [Contributing](CONTRIBUTING.md) for claims and review, and `.github/docs-style.md` for docs.
Read these in `.agents/skills/<name>/SKILL.md`, where present, before the work they cover:
`repo-conventions` before any edit or review, `write-tests` before changing tests, `audit-tests`
before judging tests, `diagnosing-bugs` before fixing a bug, `refactor-change` before a refactor or
rename, `write-docs` before docs, `github-actions-security-review` before a workflow change,
`commit-and-pr` before a commit or pull request. `repo-conventions` wins where they differ, including
test order and compatibility. For `review` or `code-review` use `pre-pr-review`.

### Python

Use the locked toolchain. Keep local rules outside the shared Ruff base. Name the rule and reason
for any waiver. Avoid bulk unsafe fixes. Keep exception handling specific and test the error path.
See the [Python standard](https://github.com/rknightion/.github/blob/main/docs/python-standard.md)
for recipes, CI and examples.
<!-- END vended: rknightion/.github -->

## Task interface

`just check` is the gate.

## Focused red proof

Run `.github/workflows/red-proof.yml` for hosted red-proof checks without running the full CI suite:

```sh
gh workflow run red-proof.yml -f ref="$sha" -f package="$test_file" -f run_pattern="$pattern"
```

- `package`: a test file or directory under `packages/ui` (for example `packages/ui/test/table.test.tsx`), or `packages/tokens` for the contrast gate (`just test`).
- `run_pattern`: optional Vitest `-t` regular expression when targeting `packages/ui` (omit for `packages/tokens`).
- Fails if zero tests match. Use the same `package` and `run_pattern` on the comparator and on the fix.

## Commit convention

Conventional commits, enforced by consequence: release-please versions `packages/tokens` and
`packages/ui` from commit messages. A `feat(ui):` or `fix(tokens):` touching that package
opens or updates its release PR; a non-conventional message silently never releases. Scope names:
`tokens`, `ui`, `site`, `docs`.

## Publishing surfaces

- Pushing `main` deploys https://design.m7kni.io (registry, agent docs, tokens, fonts). Static assets
  only: no Worker script, no runtime, and deliberately no observability config.
- `DESIGN.md` is copied to the root of every repository that opts in with `design_md` in
  `rknightion/.github` `vended/manifest.json`, so its links must be absolute. After a change to it is
  deployed, the daily `design-md-resync` workflow there opens a pull request. Merge that to send the
  new version out, or start the workflow by hand to avoid the wait.
- Both `@m7kni/tokens` and `@m7kni/ui` trust `release-please.yml` in the `npm` environment on
  `main`. Keep the publish job on a GitHub-hosted runner for npm OIDC. To retry publication,
  dispatch that workflow on `main`. It skips versions already on npm.
  npm ties the trust to the repository's permanent id at the first publish. A repository recreated under
  the same name fails with `ENEEDAUTH` until a maintainer adds the trusted publisher again on npmjs.com.
- The Claude Design project "m7kni Design System v2" (`a03561c4-ff48-4ee7-8eb6-2f2a21c7ee72`) is synced
  with `/design-sync` from the Storybook in `packages/ui` (config, notes and owned previews in
  `.design-sync/`), plus the hand-authored extras listed in `.design-sync/NOTES.md`. Re-sync after system
  changes so Claude Design matches `main`.

## Traps

- `registryDependencies` must be absolute `https://design.m7kni.io/r/*.json` URLs. A bare name
  resolves against ui.shadcn.com and installs the stock component.
  `packages/ui/scripts-build-registry.mjs` derives them; never hand-edit `packages/ui/public/r/`.
- `packages/ui` publishes via `packages/ui/scripts-build-package.mjs`: tsc emit, `@/` alias rewrite,
  explicit `.js` extensions. tsc alone emits unresolvable aliases.
