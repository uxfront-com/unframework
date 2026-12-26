# ADR-0178: A pull request's lane jobs are scoped in CI

- **Status:** Accepted
- **Date:** 2026-12-26
- **Plan:** §7.3, §7.9, P1; ADR-0084, ADR-0123; amends ADR-0167 and ADR-0177 (CI is never scoped)
  and ADR-0168 (every lane runs on every pull request that runs the tests, and `Parity matrix`
  requires every cell there)

## Context

ADR-0177 scopes a local run to the cases whose committed files changed, since the golden guard and
the `compile` project tie a page test's result to those files. CI stayed whole: its eight
`Integration: lane` jobs run every case on every pull request, about 34 runner-minutes, and
`Parity matrix` requires every (case, target, layer) cell.

A pull request's commit reaches `main` only through the merge queue (ADR-0123), which runs every
job again on the commit `main` receives. So the run on the pull request is the review's signal,
and the queue's run is the proof P1 asks for.

## Decision

- On a `pull_request` event, `ci.yml` names the scope's ref for the `integration-lane` and `parity`
  jobs: `UF_SCOPE: HEAD^1`, the base of the merge commit the job checks out, with `fetch-depth: 2`.
  On every other event it names none.
- CI is scoped only where its workflow names a ref in `UF_SCOPE` (`unscopedReason`). So the merge
  queue, a push to `main`, a run by hand and the nightly run every lane on every case, as before.
- Each lane job asks `scripts/scope.ts --lane <target>` for its scope, by ADR-0177's rule. With
  cases, its Vitest run takes the path filters `laneFilters` gives: its `toolchain` and `ssr`
  projects whole and its page projects on those cases. Without any, the job runs no test, uploads
  no matrix and passes. With a shared file changed, it runs whole.
- On a scoped pull request, `Parity matrix` (`parityJob`) requires the projects the scope left to
  run, with `compile`, `harness` and `bench`, and lists each lane left out and each one narrowed, as
  a local run's summary does. It is `green (partial run)`. Elsewhere it requires every cell.
- A case's id is kebab-case (`CASE_FILE`). A folder named otherwise is no case's, so its file is
  shared and every lane runs. A lane's filters reach its command through an environment variable,
  so no text from a pull request's file names is part of a script.

## Consequences

**Positive:**

- A pull request that moves no case's file runs no lane's tests. By ADR-0177's replay, that is 17
  of the last 60 commits that touched the compiler's or a target's source, and 7 more run a few
  cases. The other 36 touch something shared and run whole.
- `main` is proven as before: the queue runs every cell on the commit it receives.

**Negative:**

- A failure in a cell the pull request's run left out shows in the merge queue, after review, where
  it costs a queue run. ADR-0177 names the one known way: a change to `cssPropertiesOverlap` or
  `GENERATED_ID_PREFIX` that moves no case's file.
- A merge that bypasses the queue lands with the pull request's partial run. The push to `main`
  then runs every cell, after the fact (ADR-0123 already says so for the canaries).
- A lane job that runs no test still spends its checkout and setup, about a minute or two each.
- `Baselines` and the canaries are not scoped.

**Open:**

- The scoped path has run only in unit tests and by hand: this change's own pull request touches
  the harness, so its lanes run whole. The first pull request that changes compiler source alone
  shows it in CI, and each lane's `Scope` step prints the reason for what it ran.

## Alternatives considered

- **Skip a lane's job from `Changes`.** That job has no installed dependencies, and `scope.ts` reads
  the harness's projects. It would save the setup of a lane left out, and is a change of its own.
- **Scope the merge queue too.** Then nothing proves every cell before `main` moves (P1).
- **A script that runs the lane.** The summary's tests read each job's projects from its
  `vitest run` line in `ci.yml`, so the line stays, and the scope is a step before it.
