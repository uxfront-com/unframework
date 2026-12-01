# ADR-0129: Page projects share a page budget sized for their group, and no run caches modules

- **Status:** Accepted
- **Date:** 2026-12-01
- **Plan:** §7.3, §7.7, P2, P8; ADR-0018, ADR-0052, ADR-0086, ADR-0092, ADR-0106; amends
  ADR-0092 (which runs keep Vitest's default page count) and ADR-0052 (L13-console-warn's shards)

## Context

Vitest 5.1 changed two things the harness and `defineTestConfig` depend on.

**One page budget for a group.** Vitest 5.0 gave each browser project its own tester pages,
`min(12, maxWorkers)`, where `maxWorkers` defaults to the CPUs less one. Vitest 5.1's browser pool
shares one budget among every browser project of a `sequence.groupOrder` group: the group's
`maxWorkers`. At most that many projects run at once, and each takes a fair share of the pages.
Two projects of one group with different `maxWorkers` still throw.

In CI's baseline mode every project sits in group 0 (`groupOrder`), so a canary run's eight
browser projects shared 3 pages on a 4 vCPU runner, and only three of the projects ran at all. On
Vitest 5.0.3 each of them had 3.

The evidence:

- On Vitest 5.0.3, the 38 canary jobs of a pull request passed, the slowest in 481 s (`L10-root-hidden`, shard 2 of 3).
- On Vitest 5.1.1, with nothing else changed, every L7 to L12 browser canary job hit its
  10-minute limit, 23 of them cancelled at about 605 s.

A local live run is hit as hard. The followers' group holds the browser followers and every
hydrate project (ADR-0106): fourteen page projects on one budget with the default targets.

**A module cache across runs.** Vitest 5.1 turns `fsModuleCache` on by default. It keeps
transformed modules on disk, keyed by a module's own source, the plugins' names and the config
files. A compiled case also depends on the compiler's workspace sources and on `UF_CANARY`, which
the key leaves out, so a canary run judged the modules the previous canary had corrupted. A
design system's run through `defineTestConfig` has the same gap: its components also depend on
`unframework.config.ts` and on the compiler's version.

## Decision

- **Each group of page projects gets a sized budget.** Where a group holds two or more page
  projects (`browser:*`, `hydrate:*`) and no node project, each of them takes
  `maxWorkers = min(28, projects × min(12, cpus − 1))` (`groupPages` in
  `tests/integration/harness/projects.ts`). Each project gets the pages Vitest 5.0 gave it, up to
  28 pages in all, the count ADR-0092 measured best on 14 CPUs (`MAX_REFERENCE_PAGES`). On CI's
  4 vCPUs, a canary run's eight projects get 24, 3 each, as on Vitest 5.0.
- **Everything else keeps what it had.** A group with a node project keeps Vitest's default,
  since its `maxWorkers` also sizes the node pool. The reference alone in its group keeps its own
  count (`referencePages`, ADR-0092). A run outside Chromium runs one file at a time (ADR-0081),
  and a caller's `--maxWorkers` or `VITEST_MAX_WORKERS` sizes every project.
- **A canary runs its node projects before its page projects, in a run of their own**
  (`canaryRuns` in `tests/integration/scripts/canaries.ts`). In baseline mode the two kinds would
  share group 0, which keeps Vitest's default. L13-console-warn's run of `ssr:*` and `browser:*`
  together left its eight browser projects on 3 pages, and one shard took 563 s, where on Vitest
  5.0.3 it never took more than 459 s. Every node project runs its harness file over the whole
  corpus in each shard, so the run of its own adds about 110 s a shard, and L13-console-warn runs
  in four shards, not three. No time limit changes.
- **A page project whose toolchain can't load** becomes a node project with its group's
  `maxWorkers`, so its group still has one value and the run still reports the failure.
- **No run caches modules.** Every harness project sets `fsModuleCache: false`, and so does every
  project `defineTestConfig` builds, which `@unframework.dev/visual` takes its projects from. There
  is no option to turn it back on. A toolchain's Vite configuration that sets it throws, as for any
  option the harness or `defineTestConfig` owns.
- **A design system's own runs keep Vitest 5.1's default budget.** `defineTestConfig` sizes no
  group: a project's suites are small, and its owner can pass `--maxWorkers`.

## Consequences

**Positive:**

- A canary run has the pages it was measured on, with the same time limits. Only
  L13-console-warn takes another shard.
- On 14 CPUs, a local live run got faster than on Vitest 5.0.3. The `L7` canary, shard 1 of 2
  over eight targets, was caught in 227 s against 255 s on `main`. A full
  `pnpm --filter @unframework.dev/integration test` passed in 371 s against 439 s.
- Every run compiles each case again, so a canary, a compiler edit or a changed
  `unframework.config.ts` is always what a run judges.
- A new target, or a project moved to another group, is counted from the run's selected projects
  without a change.

**Negative:**

- Every run transforms its modules again. Vitest's summary suggests turning the cache on for each
  project, and we decline it. Vitest 5.0 had no such cache, so no run got slower than before.
- A canary of node and page projects starts Vitest twice a shard, and L13-console-warn's fourth
  shard costs one more CI job on every harness pull request, the merge queue and the nightly.
- A large machine gets no more than 28 pages a group. The cap comes from one machine's
  measurement.
- A design system's multi-target run shares one budget on Vitest 5.1. Its owner sizes it with
  `--maxWorkers`.

## Alternatives considered

We tried these in order and kept the first one that passed:

- **Each project's Vitest 5.0 count, with no cap.** This restored Vitest 5.0's pages exactly,
  but locally the followers' group of fourteen projects had a budget of 168 pages on 14 CPUs. The
  full run took 810 s, and 140 tests timed out. The `L7` canary alone was faster (174 s), since its
  followers' group holds six projects.
- **Each target in its own Vitest run, with more shards** (`canaryRuns` already does this for
  load-evidence projects). This would fit the time limits too, but it costs about 51 s a run to
  start eight times a shard, and more shards cost CI minutes on every harness pull request, the
  merge queue and the nightly. It would also leave a local run's followers on one budget.
- **A sized budget for a group with node projects too.** A group's `maxWorkers` also sizes its
  node pool, so L13-console-warn's eight `ssr:*` projects would get 24 forks on 4 vCPUs.
- **One `maxWorkers` for the whole run** (`VITEST_MAX_WORKERS=96`, as Vitest 5.0 had locally).
  This also sizes every node pool and turns off `referencePages`. The canaries went uncaught,
  with locator timeouts.
- **The module cache on, with a key over `unframework.config.ts` and the compiler's version**
  (`defineCacheKeyGenerator`). This would still miss linked compiler sources in the workspace and
  `UF_CANARY` in the harness, for more code than turning the cache off.
