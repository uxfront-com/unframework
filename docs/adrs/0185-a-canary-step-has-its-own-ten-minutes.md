# ADR-0185: A canary's step has its own ten minutes

- **Status:** Accepted, amended by ADR-0187
- **Date:** 2026-12-29
- **Plan:** §7.7, §7.9; amends ADR-0052 and ADR-0115 (the job's timeout stays at ten minutes)

## Context

ADR-0052 and ADR-0115 give each canary job ten minutes, and hold that a shard that nears them gets
a higher count while "The job's timeout stays". That limit covers the whole job, so GitHub's start
of the container and `Setup` use up the canary's time.

In CI run 52472641636, `Canaries (L10-root-hidden, shard 2/3)` was cancelled at the ten minutes with
its canary still running. Its container took 189 s to start, where the other L10 jobs' took 21 to
29 s. `Setup` took 33 s, which left the canary 370 s of the 425 s it had taken in run 52309780518.
`Merge gate` then failed for a reason that had nothing to do with the change.

The nightly has the same limit. In run 52095369473, `L10-stylesheet-rule-dropped` 2/2 took 515 s in
its `Canaries` step and 576 s in all.

## Decision

- **The `Canaries` step has `timeout-minutes: 10`.** It is the canary's own budget, and nothing
  before the step counts against it.
- **The `canaries` job has `timeout-minutes: 20`.** It is only a backstop for what surrounds the
  step.
- **Both limits are the same in `ci.yml` and `nightly.yml`.** `canaries.unit.test.ts` holds each
  workflow to them, and looks for the ten minutes on the `Canaries` step by its name.
- **When a shard nears the step's ten minutes, the count goes up.** Neither limit does.

Twenty comes from the slowest parts seen: a container start of 189 s, a `Setup` of 64 s and a canary
that uses its full 600 s come to 863 s with the job's other steps. A cold pnpm cache can take about
40 s more to save, which passes fifteen minutes.

ADR-0052's and ADR-0115's other points stand.

## Consequences

**Positive:**

- A slow container start alone no longer fails a canary job, or `Merge gate` with it.
- The corpus still meets a ten-minute limit as it grows, since its time is the `Canaries` step's.
- A canary that hangs fails its step, where the job was cancelled before. So the job's upload of
  the canary's logs, which runs on a failure, now runs for it.

**Negative:**

- A canary gains the minute or so that the container and `Setup` used to take, so a shard's growth
  shows that much later.
- A hung canary holds its runner longer, by the time its container and `Setup` took.
- A container that takes more than about eight minutes to start can still cancel a job whose canary
  uses its full ten.

## Alternatives considered

- **More shards.** Several canaries would need them, each adds a job, and a slower container start
  could still use up the room.
- **Only a longer job timeout.** A hung canary would run past ten minutes, and nothing would hold
  the corpus to its budget, which is why ADR-0052 rejected it.
- **A retry.** §7.9 allows none, and it would hide real failures.
