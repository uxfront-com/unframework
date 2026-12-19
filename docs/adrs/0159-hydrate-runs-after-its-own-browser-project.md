# ADR-0159: Hydrate runs after its own browser project

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** §7.2 L12, §7.3, §7.6; ADR-0095, ADR-0157; supersedes ADR-0120 for the processes of
  `pnpm test`

## Context

ADR-0120 runs the hydrate projects after every browser follower, because every page project's
browser commands went through one Vitest main process, and beside the hydrate projects a
follower's test took more than twice as long. A lane of ADR-0157 is a process of its own, with
one target's browser and hydrate projects, so that contention is gone. UXF-1643's research (Q5)
measured hydrate falling from 155 s to 95 s once each target ran in its own process.

## Decision

- In a lane, a target's hydrate project runs right after its own browser project. `groupOrder`
  already orders them so: the lane holds no other target's page project.
- An update run still runs the hydrate projects after every project that writes the shared
  expectations: those run in the reference job, before any lane.
- A single Vitest run of several targets in Chromium, as CI's jobs and the canaries make, keeps
  ADR-0120's order, since its reason holds there.

## Consequences

**Positive:**

- A target's hydrate project no longer waits for the slowest follower: each lane ends on its own.

**Negative:**

- A lane runs its browser and hydrate projects one after the other, so ADR-0135's patch closes the
  browser project's browser before the hydrate project's pages open (ADR-0160).

## Alternatives considered

- **Hydrate in a process of its own.** Twice the processes and Vite servers for each target, and
  the canaries would still need ADR-0135's patch.
