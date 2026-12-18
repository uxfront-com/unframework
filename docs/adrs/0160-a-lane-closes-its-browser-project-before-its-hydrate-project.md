# ADR-0160: A lane closes its browser project before its hydrate project

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** §7.3, §7.6; ADR-0157, ADR-0159; amends ADR-0135, whose patch stays and now serves the
  lanes too

## Context

ADR-0135 patches Vitest 5.1.2 to close a finished project's browser in a one-off run, since Vitest
kept every project's browser and pages open until the run ended. UXF-1643's decision expected
the lanes to make the patch unneeded: a lane's browser closes when its process exits. Inside a
lane it doesn't: the lane runs its browser project, then its hydrate project, and without the
patch the finished browser stays open beside the hydrate project's pages.

Measured on the base of this change, one lane of `browser:vue` and `hydrate:vue` on 4 pages:
2.40 GiB with the patch and 3.17 GiB without it in the same 114 s, at a load of 13 to 18; and
2.61 GiB against 3.23 GiB in the same 108 s, at a load of 12 to 15. Every test passed in each.

## Decision

- The patch stays. It closes a lane's browser project before its hydrate project opens pages, and
  it still closes the canaries' finished browser projects.
- The `pnpm-workspace.yaml` comment beside it names this record.

## Consequences

**Positive:**

- Two lanes peak at 7.46 GiB, under the 8.5 GiB the request set; without the patch each lane would
  hold a quarter to a third more.

**Negative:**

- `vitest` stays pinned at 5.1.2. The next Vitest bump needs the patch made again, or dropped if
  Vitest then closes a finished browser itself.

## Alternatives considered

- **Dropping the patch, as UXF-1643's decision said.** Each lane would hold 24% to 32% more, and 2
  lanes would leave no room under 8.5 GiB. Alex chose to keep it (UXF-1646, D1).
