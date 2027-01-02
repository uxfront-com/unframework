# ADR-0188: The gate runs a sample of the canaries, and the nightly runs them all

- **Status:** Accepted, amended by ADR-0192
- **Date:** 2026-12-30
- **Plan:** §7.7, §7.9; P2; ADR-0052, ADR-0073, ADR-0115, ADR-0123, ADR-0129, ADR-0185; amends
  ADR-0052 (which cases a shard judges, and where the matrix is listed), ADR-0073 (the nightly's
  matrix is no copy) and ADR-0123 (the gate runs a sample)

## Context

A CI run with canaries starts 45 canary jobs: 10 canaries that run whole, and 13 in 35 shards. In
nightly run 52509805036 they took 259 runner-minutes. A corrupted spec fails by waiting out a
timeout (ADR-0052), and a run already has as many pages as were measured to help (ADR-0129), so more
pages or more shards don't lower that cost.

A canary asks whether its layer still catches one corruption. A pull request that
changes the harness asked it on every case, on each push. The bet here is that a change that blinds
a layer blinds it on enough cases for one shard to show it.

Two smaller costs came with the shards. All 45 jobs started the Playwright container, a median of 26
seconds, and 9 of them run no page. And each of `L13-console-warn`'s 4 shards ran its `ssr:*`
projects over the whole corpus, about 225 seconds in CI run 52771813986, then read a quarter of the
answers.

## Decision

- **The gate runs a sample.** On a pull request and in the merge queue, each sharded canary runs one
  shard, and every other canary runs whole: 23 jobs. When the canaries run at all is still ADR-0073's
  and ADR-0123's rule.
- **The shard is `run_number mod n + 1`,** for a canary of `n` shards. `n` run numbers in a row give
  each shard once. A run that is run again keeps its number, so it runs the same shards, and can't
  pass by drawing others. Other runs take numbers in between, so a pull request's next `n` pushes
  don't promise every shard.
- **The nightly and a run by hand run every shard.** `workflow_dispatch` takes a `canaries` input,
  which names the entries to run, and a `max-workers` input, which sets `VITEST_MAX_WORKERS` for a
  measurement. No other event has them.
- **One script lists the jobs:** `tests/integration/scripts/canary-matrix.ts`. It holds each entry
  and its shard count, and prints the matrices that `ci.yml` and `nightly.yml` read. A sample can't
  be a static matrix: a job's `if` can't read `matrix`, and an expression has no remainder. The
  script imports Node's builtins alone, since the jobs that run it install nothing, so its list says
  which projects each entry runs, and `canary-matrix.unit.test.ts` holds that to the harness. An
  event with no rule fails the job (P2).
- **A canary that runs no page runs in no container.** `canaries-node` is the `canaries` job without
  it, for L1 to L5, `L6-wrong-text`, `L14-map-shifted`, `L14-ssr-map-shifted` and L15. `Merge gate`
  needs both jobs.
- **A canary's node projects run in one shard of a run.** They run every case whatever the shard, so
  they're now judged on every case. In a full run shard 1 runs them, and the others pass
  `--skip-node`. In a sample the one shard does.

### What each run proves

| Run                                | A canary with no shards  | A sharded canary                                             |
| ---------------------------------- | ------------------------ | ------------------------------------------------------------ |
| A pull request, or the merge queue | Every case, every target | One case in `n`, every target. Its node projects: every case |
| The nightly, or a run by hand      | Every case, every target | Every case, every target                                     |

So a green gate says that each layer still catches its corruption on a part of the corpus. A miss on
a case outside that part waits for the nightly. It can stay on `main` for more than a day: the
nightly is set for 03:23 UTC and has started 7 to 8.5 hours late. After that it stays until someone
reads the nightly, which reports to nobody yet.

No canary, evidence, timeout or assertion changes, and a job is as strict as before on the cases it
runs.

## Consequences

**Positive:**

- A gate run starts 23 canary jobs, not 45, and leaves the other runners to the test jobs.
- Nine jobs no longer wait for a container.
- `L13-console-warn` renders the corpus on the server once in a run, not four times.
- A shard count is one number, in one file.

**Negative:**

- A harness change that blinds a layer on a few cases can merge. The nightly is then the only run
  that shows it.
- Two pushes of one pull request can run different shards, so a canary can fail on a push that didn't
  cause it. The run by hand settles which.
- The list says which projects a canary runs, which the harness knows too. A unit test holds the two
  together.
- The node canaries run on the runner's own image, which GitHub changes, and not on the pinned one.

**Open:**

- A failed nightly has to reach someone. Until it does, "until the next nightly" means until someone
  looks.

## Alternatives considered

- **The shard by the commit's hash.** Two pushes in a row can draw the same shard, and no number of
  pushes promises every one.
- **The shard by the pull request's number.** A pull request would never run its other shards, and a
  merge group holds several pull requests.
- **The shard by the day.** A run that is run again after midnight would change shards.
- **An image with the dependencies installed.** `Setup` downloads nothing on a cache hit, so an image
  saves at most about 14 of a job's 62 seconds before its canary, for a public package and a job that
  can write packages.
- **A job of its own for `L13-console-warn`'s node projects.** It is one more job in every gate run,
  for a canary that already has one.
- **A lower page cap, fewer shards or bigger runners.** The wait is the cost, and none of them
  shortens it.
