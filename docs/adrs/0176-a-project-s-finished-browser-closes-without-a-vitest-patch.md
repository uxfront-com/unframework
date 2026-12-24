# ADR-0176: A project's finished browser closes without a Vitest patch

- **Status:** Accepted
- **Date:** 2026-12-24
- **Plan:** §7.3, §8.5, §8.6; ADR-0086, ADR-0087, ADR-0160; amends ADR-0135 (its patch "reaches
  this workspace's installs only") and ADR-0129 (what a design system's run holds)

## Context

ADR-0135 closes a finished project's browser with a pnpm patch of Vitest. A project that installs
`@unframework.dev/testing` resolves its own Vitest, which has no patch, so its `unframework test`
and `unframework visual` keep a Chromium for each target until the run ends. Vitest closes an idle
browser only while there are more browsers than `maxWorkers`, 13 on a Mac with 14 CPUs, and
Inkline has seven targets.

Several such runs at once fill the 36 GB Mac the agents share.

## Decision

- Each browser project `defineTestConfig` builds holds a plugin, `closeFinishedBrowser`
  (`packages/testing/src/config/close-browser.ts`). Through Vitest's `configureVitest` hook, it adds
  a reporter that closes the project's browser once the project's last module has ended and every
  page it opened is idle.
- It applies to a one-off, headless run, as the patch does. `unframework visual` takes its projects
  from `defineTestConfig`, so it has the plugin too, and so does a plain `vitest run`.
- "Idle" reads `_browserReadySessions`, a field Vitest marks as internal, since a module's end is
  reported before its page is cleaned up. `vitest` is an exact peer version, and
  `test/close-browser.test.ts` fails if an update moves the field. In a run without it, no browser
  closes early, as before.
- The corpus keeps the patch: its harness builds its own projects, and the patch also retires pages
  (ADR-0165).

## Consequences

**Positive:**

- Four of Inkline's component families (70 test files on seven targets), one run each on the shared
  Mac at a load of 37 to 56, through an unpatched Vitest 5.1.2:

  | Run                | Wall time | Footprint, peak | Chromium, peak | Chromium processes, peak |
  | ------------------ | --------- | --------------- | -------------- | ------------------------ |
  | Without the plugin | 75 s      | 7.1 GiB         | 5.0 GiB        | 57                       |
  | With the plugin    | 71 s      | 4.2 GiB         | 2.4 GiB        | 32                       |
  | ADR-0135's patch   | 80 s      | 4.3 GiB         | 2.4 GiB        | 32                       |

  The same 806 tests passed in each.

- A project needs no patch, option or change of its own.

**Negative:**

- It depends on an internal field of Vitest, so a Vitest update may need a change here.
- The targets still start together, so each run still opens every browser at its start. Enough runs
  at once can still fill a machine.

## Alternatives considered

- **One process per target**, as the corpus runs (ADR-0160). A caller's `--shard`, `--reporter`,
  `--outputFile` and `--coverage` would apply to each process rather than to the run, and `visual`
  reads its captures from the memory of one process.
- **Ask each project to patch Vitest.** Every project would carry the patch, and make it again for
  each Vitest version.
- **Lower `maxWorkers` below the number of targets**, so Vitest closes idle browsers itself. It also
  takes pages from every project, so the run gets slower.
