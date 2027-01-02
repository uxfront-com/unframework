# ADR-0168: CI runs one job per target lane

- **Status:** Accepted, amended by ADR-0178, ADR-0192
- **Date:** 2026-12-19
- **Plan:** §7.3, §7.9; ADR-0062, ADR-0162, ADR-0167; amends ADR-0084 (one `Integration: toolchain`
  job), ADR-0095 (a hydrate job per target) and ADR-0160 (CI's jobs keep ADR-0018's single run)

## Context

CI ran a pull request's corpus in 19 integration jobs: `Integration: compile`, one
`Integration: toolchain` job for every target's toolchain project (ADR-0084), one
`Integration: SSR` job for every target's server project, and a browser job and a hydrate job per
target (ADR-0095). Each job spends about a minute on setup: the container, Node with the pnpm store
and `pnpm install`. Locally, ADR-0160 already runs each target's `toolchain`, `ssr`, `browser` and
`hydrate` projects as one lane, one process, and ADR-0162 orders a target's hydrate project after
its own browser project in that process.

Since the frame clock (ADR-0159) and one Angular program per process (ADR-0166), Angular's slowest
kinds, its browser and hydrate steps, take 136 s and 118 s on CI's runners (UXF-1643's PR #395).
One job can run a whole lane inside the ten-minute job limit. CI compares pixels with the committed
Linux baselines (ADR-0062), never with a reference target's captures, so a lane in CI needs no
reference job.

## Decision

- `Integration: lane (<target>)` (`integration-lane` in `ci.yml`) runs one target's `toolchain`,
  `ssr`, `browser` and `hydrate` projects in one Vitest process, with `timeout-minutes: 10`. Its
  matrix is the eight targets, and every lane runs on every pull request that runs the tests.
- It replaces `Integration: toolchain`, `Integration: SSR`, `Integration: browser (<target>)` and
  `Integration: hydrate (<target>)`. The integration jobs go from 19 to 9.
- The lane job runs in the Playwright image that generates the Linux baselines, as the browser job
  did, and keeps the shared `needs: changes` and `if:` of every test job (ADR-0084, ADR-0134).
- It uploads its partial matrix as `parity-lane-<target>`, and on failure the
  `visual-diffs-<target>` artefact the browser job uploaded. `Parity matrix` and `Merge gate` need
  it in place of the four jobs.
- It calls Vitest directly, not `scripts/run.ts`: for one target the scheduler builds one process
  with the same projects (`kind: "single"`), and CI is never scoped (ADR-0167).
- `Integration: compile`, `Bench`, `Baselines`, the canaries, the triggers and `nightly.yml` are
  unchanged.
- A lane that outgrows ten minutes gets a lower `--maxWorkers` or shards, as the job's comment
  says, never a retry or a split back into kinds.

It amends three records, and the rest of each stands:

- It amends ADR-0084, whose one `Integration: toolchain` job runs every target's toolchain project.
- It amends ADR-0095, which adds a hydrate job per target.
- It amends ADR-0160, whose CI jobs keep ADR-0018's single run: CI's lane job is a single run of
  one target's projects.

## Consequences

**Positive:**

- Ten fewer jobs a pull request, about ten runner-minutes of setup, and ten fewer places in the
  organisation's job queue. Runner-minutes without the canaries fall from 89 on the base to about
  80 by the plan's estimate. The pull request's own run gives the figure.
- CI runs the corpus the way a local run does, one process per target, so a failure that depends
  on a lane's process shows in both.

**Negative:**

- The slowest integration job grows from about 3.5 minutes to about 6, Angular's lane by the plan's
  estimate. `Unit tests (core)` and the canaries still set CI's wall time.
- A lane's four projects share one runner's four vCPUs, where each kind had its runner to itself.
- A failed lane reruns every kind of its target, not just the one that failed.

## Alternatives considered

- **Run the scheduler in each job (`UF_LANES=1 pnpm test -- --project '*:<target>'`).** It builds
  the same one process for one target and adds a layer between the job and Vitest, and the parity
  job's test reads each job's `vitest run --project` line from `ci.yml`.
- **A lane job that also runs `compile`.** `compile` proves every target's bytes once. A copy per
  lane costs eight times its 140 s.
- **Keep the toolchain and SSR jobs apart.** Their projects take seconds per target, and their two
  jobs' setup is part of what this saves.
