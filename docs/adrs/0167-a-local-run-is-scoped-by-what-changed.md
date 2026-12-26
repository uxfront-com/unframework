# ADR-0167: A local run is scoped by what changed

- **Status:** Accepted, amended by ADR-0177 and ADR-0178
- **Date:** 2026-12-19
- **Plan:** §7.3, §7.6; ADR-0084, ADR-0160; amends ADR-0160, whose local run always starts every
  lane

## Context

ADR-0160 splits `pnpm test` into the reference job, the node job and one lane per target. A change
inside one target's `src` still starts all eight lanes, so a one-target change waits for every
target's toolchain, server and browser projects: about 490 s on the shared Mac, where that
target's own lane and the jobs every lane needs take about 130 s (UXF-1643's design, "Estimates
beside today"). No `packages/target-*` package depends on another (P6), so a change inside one
target's `src` can change only that target's output.

## Decision

- `scripts/run.ts` scopes a lanes schedule by the files changed since the merge base of a ref and
  HEAD, tracked, untracked and deleted, as `pnpm test:quick` reads them. The ref is `UF_SCOPE`,
  else `origin/main`. `UF_SCOPE=all` runs every lane. `scripts/scope.ts` holds the rules.
- A run is never scoped in CI, in an update run, when it names its projects (`--project`, `-p`) or
  its targets (`UF_TARGETS`), or with `UF_SCOPE=all`. A path or test-name filter still scopes.
- Each changed file:
  - a doc no test reads (`isUntestedDoc` in `canary-paths.ts`, the rule ADR-0084 gives CI) is
    ignored;
  - a file inside `packages/target-<name>/src/`, outside `src/toolchain/`, keeps `<name>`'s lane;
  - any other file runs every lane, and the run names it.
- When nothing is left once the docs are ignored, or git can't answer (no such ref, a shallow
  clone, no git), every lane runs and the run says why. Scoping never fails a run.
- `scopeSchedule` in `scripts/lanes.ts` drops the other lanes from the schedule `scheduleRun`
  built. The node job and the reference job always run, so a follower's L10 still finds the
  reference's captures on disk.
- The run prints one `[uf:scope]` line before its jobs start. The summary requires only the
  projects the run started, prints `[uf:summary] not run: <lane> (<projects>), <reason>` for each
  lane it left out, writes the same lines under `Not run` in `parity-matrix.md`, and says
  `green (partial run, <n> lane(s) not run)`. No line says a lane that did not run passed.
- The reference (`vue`) and each case reference (`react` today) scope like any other target. A
  change in Vue's `src` changes the capture every follower's L10 compares with, so locally those
  followers show as not run, and CI runs every lane.

```sh
UF_SCOPE=HEAD pnpm --filter @unframework.dev/integration test   # only uncommitted and untracked files count
UF_SCOPE=<parent> pnpm --filter @unframework.dev/integration test   # a branch of a branch
UF_SCOPE=all pnpm --filter @unframework.dev/integration test   # every lane
```

## Consequences

**Positive:**

- A one-target change runs the node job, the reference job and one lane, about 130 s by the
  design's estimate, against about 490 s for every lane. `pnpm test:full`'s corpus step goes
  through `run.ts`, so the gate gets the same scope.

**Negative:**

- A green local run is not the whole corpus. The summary says so, and CI's parity job, which
  requires every cell, is still what marks the work done.
- turbo replays the corpus task by file contents and `UF_*`, not by merge base. A replay after
  `origin/main` moves can show a scope from the older merge base, with its `not run` lines, so a
  replay is still marked partial, never complete.
- On a branch of a branch, every change since `origin/main` counts. Set `UF_SCOPE` to the parent
  branch, or to `HEAD` for uncommitted work alone.

## Alternatives considered

- **Scoping inside `scheduleRun`.** It would mix what the caller selected with what changed, in a
  function that already holds both the reference rules and the lanes.
- **A hash per (case, target) cell, rerunning only the cells whose inputs changed.** Many more
  inputs to get right for each cell, and a wrong one passes a cell that should have run. Dropping
  whole lanes has no per-cell hash to get wrong.
- **Scoping CI too.** CI's parity job is the one place every cell must run, so it stays whole.
