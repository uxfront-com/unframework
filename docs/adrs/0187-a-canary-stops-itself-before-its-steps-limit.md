# ADR-0187: A canary stops itself before its step's limit, and gives no verdict

- **Status:** Accepted
- **Date:** 2026-12-30
- **Plan:** §7.7, §7.9; P2; ADR-0052, ADR-0073; amends ADR-0185 (a canary has 570 s of its step's
  ten minutes)

## Context

ADR-0185 gives the `Canaries` step ten minutes, so a canary that hangs fails its step and the job
uploads `.canary`. That upload held nothing to read. `pnpm test:canaries` ran Vitest to its end
before it printed or wrote anything, so a step that GitHub stopped left no `vitest.log` and no line
after the case count.

In CI run 52514733510, `Canaries (L13-console-warn, shard 3/4)` was cancelled 518 s into its step,
after a container start of 25 s. The same shard took 280 s on the commit before, and the same
106 cases were caught on every target on a Mac. Its log ends at `Shard 3/4: 106 cases.` Nobody
could tell a stall from a slow run, or from a fault in the change (P2).

## Decision

- **`pnpm test:canaries` takes `--time-limit <seconds>`.** It counts from the script's start and
  covers every canary the script runs. Without it there is no limit: a local run of every canary
  takes over an hour.
- **Both workflows pass `--time-limit 570`.** That is 30 s under the step's ten minutes: the script
  starts 2 to 3 s into its step, and stopping Vitest takes up to about 4 s.
  `canaries.unit.test.ts` holds each workflow's flag at least 20 s under its step's limit.
- **At the limit the script reports, stops and fails, in that order.** It prints the canary, its
  shard, and each project and spec that had started and not finished. Then it stops Vitest's whole
  process tree, the browsers with it, and exits 1.
- **A canary out of time has no verdict.** The log says `OUT OF TIME, no verdict`, never
  `NOT CAUGHT`, and the canary is not counted among those not caught. The canaries of the same
  script that had not started are named, without a verdict either.
- **A canary run records its specs as they start and end.** A reporter appends a line an event to
  `.canary/<id>/specs.jsonl`, synchronously, and the script reads it at the limit. A spec is
  running from the moment Vitest queues it, since a spec can stall while it is imported.
- **Vitest's output goes to `vitest.log` as it comes.** The upload of ADR-0185 then holds what the
  run had printed.

The job still fails, and `Merge gate` with it. Nothing is retried, and every canary still runs in
full (§7.9).

```text
[uf:canaries] L7-wrong-text, shard 5/20: OUT OF TIME, no verdict. Its browser run had finished 15 spec(s), and these had not finished:
    browser:vue cases/async-setup/rerun/rerun.test.ts
    log: .canary/L7-wrong-text/vitest.log
```

## Consequences

**Positive:**

- A canary job that runs out of time names the specs it was on, and its artifact holds the log.
- The next stall can be traced to a spec, and get a fix of its own.
- An interrupted local run stops its browsers too, since the script stops the whole tree.

**Negative:**

- A canary has 570 s where ADR-0185 gave it 600, so a shard's count goes up that much sooner.
- A slow run is reported like a stalled one. The count of finished specs helps tell them apart.
- Every spec open at the limit is listed, and some only shared the machine with the one that
  stalled.
- A spec's "last test reported" can be an earlier test than the one that stalled: a stuck worker's
  reports lag.

**Open:**

- What stalled in the two jobs is not known. The next one names its spec.

## Alternatives considered

- **Only ADR-0185's step limit.** The step fails and uploads, with no log and no spec's name.
- **Printing when GitHub cancels.** A signal would have to reach the script through `docker exec`,
  a shell and two `pnpm` processes, which nothing here shows it does.
- **Vitest's own timeouts.** They run in the stuck page or worker, so a busy loop never reaches
  them.
- **Reading the specs from Vitest's output.** It names a spec when it ends, not when it starts.
- **A retry, or a result `Merge gate` ignores.** §7.9 allows neither.
