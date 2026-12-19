# ADR-0160: A run is one process per target, from a pool

- **Status:** Accepted, amended by ADR-0168
- **Date:** 2026-12-18
- **Plan:** §7.3, §7.6; ADR-0057, ADR-0081, ADR-0091, ADR-0159; supersedes ADR-0018's one Vitest
  run for `pnpm test`, which CI's jobs and the canaries keep

## Context

ADR-0018 runs every project of the corpus in one Vitest run, so the reference's captures reach the
followers in memory. Once a settle stopped waiting for real frames (ADR-0159), that run's main
process became the limit: every page project's browser commands go through it. Measured on the
shared Mac (UXF-1643's research, Q5 and Q7), one process per target, the reference's captures on
disk, took a full run from 490 s to 279 s with 3 processes at once, and to 413 s and 8.0 GiB with 2.

## Decision

- `scripts/run.ts` splits a run of several targets into Vitest processes, from
  `scheduleRun` in `scripts/lanes.ts`:
  - **the reference job:** `browser:vue`, then each case reference's browser project on its own
    cases (ADR-0057), run with `UF_TARGETS` leaving that target out, so the harness keeps it to
    them. In an update run it also holds `compile`, `harness`, every toolchain and those targets'
    `ssr` projects, as `groupOrder`'s update groups order them. With baseline pixels nothing reads
    the reference's capture, so there is no reference job;
  - **the node job:** `compile` and `harness` (and `bench`), beside the reference job;
  - **lanes:** one process per target, that target's selected `toolchain`, `ssr`, `browser` and
    `hydrate` projects, from a pool of `UF_LANES` started when the reference job ends, slowest
    target first (`LANE_ORDER`). Vue's lane leaves out `browser:vue`. A case reference's lane runs
    its whole browser project again, its cases included, and its matrix supersedes the reference
    job's records of that project.
- `UF_LANES` is the one setting: 3 by default in Chromium, 1 in Firefox and WebKit, one browser
  project at a time (ADR-0081).
- Every process takes the scheduler's run id, `UF_RUN_ID=<time>-<scheduler pid>`, so they share
  the run's scratch directories, and none removes them while the scheduler runs. Each lane learns
  which reference browser projects the run holds from `UF_RUN_REFERENCES`, so a follower tells a
  reference that never finished a case (`reference-not-run`, ADR-0091) from one not in the run.
- Every process gets `--passWithNoTests`, since a path filter may leave a lane no file. The run
  fails when no process found a file.
- The summary requires a matrix of every project the scheduler started (`requiredProjects`): a
  lane that died before it reported fails the run by name, never as a partial run. The partial
  matrices merge cell by cell in project order, whichever process ended first, so a cell two
  projects record alike reads as it did from one run. Each reporter writes its matrix and
  supersedes the others under a lock in the reports directory.
- Each process prints its output whole when it ends, after one line with its start, end, exit
  status and Vitest's `Tests` line.
- A run of one target's projects, or of `compile` alone, is one process with the caller's
  arguments, as before. CI's jobs call Vitest directly, and the canaries run their own Vitest
  runs: both keep ADR-0018's single run.

## Consequences

**Positive:**

- A full local run took 309 s at 3 lanes, against 380 s for one process on the same base, at a
  load of 30 to 44. At 2 lanes it peaked at 7.46 GiB against 12.08 GiB. Both matched the single
  run's parity matrix in all 49,920 cells.
- A lane holds one target, so its memory stays bounded by the pool whatever the targets: a run
  with an eighth lane peaked at 9.21 GiB against 9.79 GiB without it, at 3 lanes.

**Negative:**

- A case reference's cases run twice in its browser project: once in the reference job, once in
  its lane. That is one case today, `semantics/listbox`.
- A lane's output shows only when it ends, so a long lane says nothing for minutes.
- The nightly goes through `run.ts`, as one lane at a time; a pull request can't run it, so its
  first run after the merge is the proof.

## Alternatives considered

- **`--shard` inside one Vitest run.** It keeps the one main process that is the limit.
- **One process per project.** Four times the Vite servers and Vitest start-ups, and a target's
  toolchain and server work split across processes.
- **Leaving a case reference's cases out of its lane with `--exclude`.** The option applies to
  every project of the process, so the target's hydrate project would lose those cases too.
