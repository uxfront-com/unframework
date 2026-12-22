# ADR-0161: A lane takes its pages from the lane count

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** §7.3, §7.6; ADR-0160; amends ADR-0092 (`referencePages`) and ADR-0129 (`groupPages`)
  for the processes of `pnpm test`; CI's jobs and the canaries keep both

## Context

ADR-0092 gives the reference's browser project more pages while it runs alone, and ADR-0129 sizes
a group's page budget by its projects. Both size a project within one Vitest run of every project.
A lane of ADR-0160 holds one target, and the pool decides how many run at once, so the pages are a
matter of the pool's memory, not of a group. UXF-1643's research (Q7) measured 6 pages a lane with
3 lanes, and 4 with 2.

## Decision

- Each lane passes `--maxWorkers=<pages>`, with `pages = min(12, 2 × UF_LANES)` (`lanePages`):
  6 pages with 3 lanes and 4 with 2, as measured. `--maxWorkers` also sizes the lane's node pools.
- The reference job opens the pages the pool's lanes would hold, `UF_LANES × pages`, up to 28
  (`referenceJobPages`): it runs while the lanes wait. An update run's reference job keeps
  Vitest's own count, as update runs always have.
- A `--maxWorkers` or `VITEST_MAX_WORKERS` the caller gives sizes every process instead.
- `referencePages` and `groupPages` step aside for a `--maxWorkers`, as they already did, so they
  still size CI's jobs and the canaries.

## Consequences

**Positive:**

- With 2 lanes a full run peaked at 7.46 GiB, under the 8.5 GiB the request set; with 3 it took
  309 s. Fewer lanes cost less memory twice over: fewer processes, each with fewer pages.

**Negative:**

- The pairs are single samples on a shared machine, measured at a load of 28 to 44. A quieter
  machine may favor another count, and `lanePages` is where it changes.

## Alternatives considered

- **Removing `referencePages` and `groupPages`.** CI's jobs and the canaries still run several
  page projects in one process, and ADR-0129's budget keeps the canaries inside their time limit.
- **A fixed page count per lane.** More lanes at the same pages would only add memory.
