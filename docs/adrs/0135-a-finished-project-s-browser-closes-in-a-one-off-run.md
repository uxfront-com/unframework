# ADR-0135: A finished project's browser closes in a one-off run

- **Status:** Accepted
- **Date:** 2026-12-02
- **Plan:** §7.3, §7.6; amends ADR-0092 (its memory figures, and "Vitest keeps each project's
  browser open until the run ends") and ADR-0081 (its reason that a project's WebKit stays alive
  after its group); ADR-0093, ADR-0129

## Context

A full corpus run (`pnpm --filter @unframework.dev/integration test`) held 21.4 GiB of physical
footprint at its peak on the 36 GB machine the agents share, so two runs at once didn't fit. Most
of it was idle. Vitest 5.1.2's browser pool (`createBrowserPool`) keeps a finished project's
worker, with its browser and its pages, until the run ends:

- It closes an idle browser only while there are more browsers than `maxWorkers`. The harness
  sets 28 and has 16 browser projects, so none closes.
- It counts only the active workers' pages against the page budget (ADR-0129). A finished
  project's share is free again, and the next project opens fresh pages beside the old ones.

So a full run ended with about 115 pages open, and 163 `chrome-headless-shell` processes, when at
most 28 pages work at once.

`scripts/measure.ts` summed RSS (ADR-0093), which leaves out what macOS's compressor holds: it
read 20.1 GiB for that run. It also named no process and couldn't say how busy the machine was.

## Decision

- A pnpm patch of `vitest@5.1.2` (`patches/vitest@5.1.2.patch`, in `patchedDependencies`) stops a
  worker in the pool's `schedule()` as soon as it finishes, when all of these hold:
  - the run is one-off (`vitest.config.watch` is false), since a watch rerun reuses the pages;
  - the project is headless, since someone watches a headed browser;
  - no queued task is for the same project.
- The stop goes through the pool's own `stopWorker`, without `keepWarm`, so the browser process
  closes too: no later project would take it. A failed stop is logged as Vitest logs its own, and
  `close()` waits for it. `DEBUG=vitest:browser:pool` prints "closing the browser of `<project>`:
  its tests are done".
- The patch reaches this workspace's installs only. `vitest` is a peer dependency of
  `@unframework.dev/testing`, so a project on `defineTestConfig` resolves its own, unpatched
  Vitest. No upstream report is part of this decision.
- `scripts/measure.ts` also reports `peakFootprintGib` and `peakChromiumProcesses` on macOS, from
  `top -l 1 -stats pid,mem` and `ps -o comm=` at each sample, and `otherCpuCores`, the mean CPU
  that processes outside the tree used. The RSS ceiling stays as it was.

## Consequences

**Positive:**

- A full run measured on 2 December, two runs each way, through the new `measure.ts`:

  | Run                  | Wall time | Footprint | Chromium processes | Other CPU |
  | -------------------- | --------- | --------- | ------------------ | --------- |
  | Without the patch, 1 | 432.9 s   | 21.0 GiB  | 163                | 3.2 cores |
  | With the patch, 1    | 518.3 s   | 10.1 GiB  | 70                 | 5.2 cores |
  | Without the patch, 2 | 712.5 s   | 20.4 GiB  | 159                | 7.4 cores |
  | With the patch, 2    | 575.2 s   | 10.2 GiB  | 70                 | 6.9 cores |

  The footprint halves and the process count falls by more than half. The wall times follow the
  machine's other load: the means are 572.7 s without and 546.8 s with. The first pair's parity
  matrices match in all 47,760 cells. In the second, one cell differs: `effects/pre-and-post` on
  Svelte at L12, whose post watcher measured an empty list in the run with the patch. That case
  then passed 44 times alone, 22 on each side, 20 of them under 16 busy loops.

- Two full runs now fit side by side on the shared machine.
- The nightly's WebKit closes each project's browser after its group too.

**Negative:**

- The patch pins `vitest@5.1.2`. A Vitest bump fails the install until the patch is made again for
  the new version, or dropped: pnpm fails a hunk that doesn't apply and a patch nothing uses.
- `measure.ts` runs `top` once a second on macOS, about 0.25 s of CPU each time.

**Open:**

- The nightly's WebKit batches (ADR-0081) stay until a nightly measures WebKit without them.
- Drop the patch once Vitest closes a finished project's browser itself.

## Alternatives considered

- **Limit how many runs start at once.** Each run would still hold 21.4 GiB.
- **Fewer tester pages.** `--maxWorkers=8` halved the memory and doubled the time: 383 s against
  182 s for `browser:*`.
- **Leave the full matrix to CI.** It turns a seven-minute check into 40 to 50 minutes.
- **A queue for heavy runs on a machine-wide budget.** Runs wait, and each still costs as much.
- **A bigger machine.** The waste stays, and each new target adds two more idle browsers.
