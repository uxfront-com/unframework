# ADR-0134: Release-only and docs-only changes skip the build and test jobs

- **Status:** Accepted, amended by ADR-0192
- **Date:** 2026-12-02
- **Plan:** §7.7, §7.9; P2; ADR-0073, ADR-0084, ADR-0123; amends ADR-0084 and ADR-0123

## Context

A change that touches no source still paid for the whole of `ci.yml`. The Version Packages pull
request from `changeset-release/main` deletes the `.changeset/*.md` files, rewrites each
package's `CHANGELOG.md` and changes only the `version` line in each `package.json`. PR #305, merged
as `9bf8eae0b`, did that for 21 packages. Three of those `package.json` files are on
`CANARY_PATHS`, and `packages/testing/package.json` is on `HARNESS_PATHS`, so the pull request ran
about 70 jobs, the canaries included, and the push that merged it ran 35.

Two rules made that happen:

- ADR-0084 skips the test jobs only for documentation, and a `package.json` isn't documentation.
- ADR-0084 and ADR-0123 run every test job on a push to `main`, whatever it changes, and
  `Build` never waits for the filter.

The organisation keeps one rule for a release-only change in the shared `changes` action
(`uxfront-com/.github/.github/actions/changes`), which every repository pins. It sets `source` to
`false` for a pull request from `changeset-release/main`, and for a diff of only `.changeset/*`,
`CHANGELOG.md` files and `package.json` files whose only change is the top-level `version`. It
diffs a pull request from its merge base, a merge group from its `base_sha` and a push from its
`before`. Every other event, and every error, gives `true` with a warning.

Every one of the 13 Version Packages merges in this repository's history (#175 to #305) passes
that rule as a `push` and as a `merge_group`. Workspace dependencies use `workspace:*`, which
changesets never rewrites, and none of them touched `pnpm-lock.yaml`.

The required checks are `Build` and `Format, lint & types`, in ruleset `Default`. A job that its
`if` skips reports `skipped`, which passes a required check, so a gated job can still be required.
A workflow-level `paths` filter would leave the check pending instead (ADR-0073).

## Decision

- **The `changes` job asks the shared action first.** It checks out the whole history
  (`fetch-depth: 0`), which the action needs, and calls it with `paths: "**"`, pinned to a commit on
  `uxfront-com/.github`'s `main` with a `# main` comment, as `setup` is. With every path counted as
  source, `source=false` means a release-only change, or no change at all. The job exports
  `source` only when its `Filter` step succeeded, so a failed filter skips nothing as release-only.
- **`canary-paths.ts` keeps Unframework's own rules.** It still decides the canaries (ADR-0073,
  ADR-0123) and the docs-only rule (ADR-0084), and adds a third output, `build`. A job runs only
  when both the action and the script allow it.
- **`Build` needs `changes`** and runs on
  `!cancelled() && needs.changes.outputs.source != 'false' && needs.changes.outputs.build != 'false'`.
  `build` is `true` whenever `tests` is, and for any change under `apps/web/content/**`, which the
  docs site is built from (`SITE_PATHS`). No package build and no other part of the site reads
  another Markdown file.
- **Every test job and the canaries also skip on `source == 'false'`.** The canaries keep
  ADR-0073's gate, so a failed filter still skips them and `Merge gate` fails.
- **A push to `main` follows its own diff.** `Filter` diffs `github.event.before` against the
  head, since the merge queue can land several pull requests in one push, so the parent of the
  pushed commit can belong to another one. The push then decides `tests` and `build` as the merge
  queue does, and still runs no canary. A push with an all-zero `before`, which creates the branch,
  passes no diff, and an empty list runs everything (P2). This amends ADR-0084 and ADR-0123,
  whose push to `main` always ran every test job.
- **`Format, lint & types` never waits for the filter.** oxfmt checks every Markdown file and every
  `package.json`, which are exactly what a release-only or docs-only change touches. Had it
  skipped, a misformatted `CHANGELOG.md` could reach `main` and turn this required check red on
  every later pull request. It takes about two minutes.
- **`TESTED_DOCS` lists every doc a test reads.** It adds the changelog entries, the testing and
  visual tooling pages, ADR-0085, ADR-0113 and `.github/CONTRIBUTING.md`, and a deleted package
  `README.md` runs the tests, since `tests/repo/test/template.test.ts` requires one. The push run
  on `main` was the backstop for these, and this decision removes it. The guard in
  `canary-paths.unit.test.ts` now finds a doc a test names as a quoted path, a path it builds with
  `join`, `resolve` or `new URL`, or a directory it lists, and its `READS` table names each test
  that names more than it reads, with the reason.

The canary lists, the canaries' rule for each event, `Merge gate` and `nightly.yml` don't change.

## Consequences

**Positive:**

- The Version Packages pull request, its merge-queue run and the push that merges it each run
  three jobs: `Changes`, `Format, lint & types` and `Merge gate`, instead of about 70 and 35.
- A change to documentation that neither a test nor the site reads runs the same three jobs on a
  pull request, in the merge queue and on the push. A docs-site page adds `Build`.
- The release-only rule lives in one action that every repository shares, so it can't drift.

**Negative:**

- After a Version Packages merge, no CI run builds the new versions until the next source change.
  No test reads a workspace package's own `version`, so nothing it checks changes.
- A test that reads a doc in a form the guard doesn't recognise would skip on a change to that doc
  alone. The sweep found none, and `nightly.yml` still runs every canary.
- `Changes` clones the whole history, about 38 MB and a few seconds, and `Build` now waits for it.
- A push whose `before` isn't in the clone, like one after a force push, fails `Filter`. The tests
  and `Build` then run, and `Merge gate` is red.

## Alternatives considered

- **Judge release-only changes in `canary-paths.ts`.** It would parse each `package.json` against
  its base, duplicating the shared action's rule, which then drifts from the other repositories'.
- **Gate `Format, lint & types` too.** It is the check that reads the files a release-only change
  touches.
- **Diff a push against `HEAD^1`.** A merge-queue push can hold several pull requests, and the
  first parent would then hide all but the last.
- **Keep the push run on `main` as a backstop.** It ran 35 jobs on every Version Packages merge,
  which the brief asked to stop. Listing every doc a test reads covers what it caught.

## Evidence

```sh
# The shared action's rule on the Version Packages merge, from a full clone.
gh api 'repos/uxfront-com/.github/contents/.github/actions/changes/changes.sh?ref=3e78f1f7d85d696f051a5deb47aa0438f6c7fe6e' -H 'Accept: application/vnd.github.raw' > changes.sh
printf '{"before":"%s","after":"%s"}' "$(git rev-parse 9bf8eae0b^1)" "$(git rev-parse 9bf8eae0b)" > event.json
GITHUB_EVENT_NAME=push GITHUB_EVENT_PATH=event.json PATHS='**' GITHUB_OUTPUT=out GITHUB_STEP_SUMMARY=/dev/null bash changes.sh   # source=false

# Unframework's rules on a docs-only commit and a source commit.
git diff --no-renames --name-only 3c503190f^1 3c503190f | node tests/integration/scripts/canary-paths.ts --event push           # canaries=false tests=false build=false
git diff --no-renames --name-only fbd7ba22e^1 fbd7ba22e | node tests/integration/scripts/canary-paths.ts --event pull_request   # canaries=false tests=true build=true

# The required checks.
gh api repos/uxfront-com/unframework/rulesets/24289733 --jq '[.rules[]|select(.type=="required_status_checks")|.parameters.required_status_checks[].context]'   # ["Build","Format, lint & types"]
```
