# ADR-0189: A browser check reads the settled page once

- **Status:** Accepted
- **Date:** 2026-12-30
- **Plan:** §7.2, §7.7, §7.9; P2; ADR-0085, ADR-0188; amends ADR-0043 (an assertion's wait),
  ADR-0050 (an action's wait) and ADR-0052 (its Context: what a corrupted spec waits for)

## Context

ADR-0043 gives every `expect.element` call the project's 5-second poll timeout, and ADR-0050 gives
an action the same time. ADR-0052 found that "a corrupted spec fails because it waits out a
timeout", sharded the browser canaries for it, and rejected shorter timeouts under a canary: "The
canary would then prove a harness that CI does not run."

The wait buys nothing. A view settles until the page is quiet after its mount and after every step
(ADR-0050), through its adapter's `settle`, which every adapter implements. So a check runs on a
page that has stopped changing, and one that fails retries on it for 5 seconds. In one shard of
`L8-render-nothing`, 1,285 of 1,306 failing tests waited, and the median took 5,230 ms.

## Decision

- **A check with no named wait reads once.** `expect.element(subject)` resolves its element once,
  as Vitest's poll resolves it, and runs its matcher once.
- **A spec names a wait it needs:** `expect.element(subject, { timeout })`, or `expect.poll`, for
  work no adapter can settle, like a real timer. Both stay Vitest's poll. A call that names only an
  `interval` gets the project's poll timeout.
- **A check nobody awaited still fails its test,** as it does with Vitest's poll.
- **An action reads its target first.** A `view.user` action on a locator that matches nothing
  fails at once, with the locator's own error. So does a pointer move onto an element that is not
  visible, by Playwright's own `isVisible()`. The action timeout still bounds the rest of an
  action: an element that keeps moving, one that another covers, or a `fill` on a hidden field.
- **One configuration.** A normal run and a canary run read the same way. No setting depends on
  `UF_CANARY`, and the poll, action and test timeouts keep their values.
- **A page that never settles fails as before:** after ten rounds of changes, at 2 seconds for an
  animation, or at the test's timeout for a framework that never answers.
- **The shard counts stay.** ADR-0052 raises a count when a shard nears the ten minutes. The same
  rule lowers one whose shards no longer need it, from CI's timings of this change. This record
  lowers none.

## Consequences

**Positive:**

- A failing test costs what a passing one costs. On one 14-core machine, a prototype of this change
  took the median failing test of that `L8` shard from 5,230 ms to 295 ms, and the shard from
  471.1 s to 38.6 s. On a busy machine the shard's time falls by less.
- A failure names its locator or its matcher. Vitest's bare "expect.poll() function didn't resolve
  in time." is left to a named wait.

**Negative:**

- A check that needs time the adapter cannot account for fails until its spec names the wait. None
  of the corpus's browser tests did, and its ten `expect.poll` calls became plain reads.
- A project that uses `@unframework.dev/testing` gets the change with the release.
- The wrapper builds the assertion itself, where it only passed a timeout on. A Vitest upgrade has
  to keep `stub/read-once` green.

## Alternatives considered

- **A settle before every check.** The view has settled already. It would add two frames to every
  assertion on real frames.
- **Shorter timeouts, in every run.** Still a wait, and a limit to tune against a loaded runner.
- **Shorter timeouts under a canary.** ADR-0052 rejected it, and that stands.
- **`timeout: 0` on Vitest's poll.** Vitest reads a zero timeout as none, and a 1 ms timer races the
  first read.
- **Reading `expect.poll` once too.** A spec that writes it asked for a wait.
- **An option, off by default.** The package would have two behaviors, and the canaries would prove
  the one its users don't run.
