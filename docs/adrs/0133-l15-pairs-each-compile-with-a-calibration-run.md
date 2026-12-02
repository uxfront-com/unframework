# ADR-0133: L15 pairs each compile with a calibration run

- **Status:** Accepted
- **Date:** 2026-12-02
- **Plan:** §7.2 (L15); P1; ADR-0078; amends ADR-0078 (its budgets section: "measures with
  tinybench", the clock "through tinybench's `now`" and the calibration)

## Context

ADR-0078 measures a case's compile time as a ratio with `basics/hello`. tinybench ran 20 iterations
of the calibration case, then 20 of the case, for every case in turn. A ratio divided the case's
median by the median of all those calibration medians, one divisor for the whole run.

On a loaded machine, L15 failed many cases at once on unchanged code. A full `pnpm test:full` on a
change of only Markdown failed 151 `bench` cells, about 19 cases, at a load average of 5 to 11.

One bad `basics/hello` run can't do that: the divisor is a median of about 270 medians. The cause is
that thread CPU time isn't independent of load.

On an Apple M4 Max, with performance and efficiency
cores, the same `basics/hello` compile took a median of 0.97 to 1.37 ms with light load, and 1.42 to
6.0 ms within one run under load. A thread on an efficiency core, or on a down-clocked or cache-cold
one, uses more CPU time for the same work. Each case's median reflects the machine during its own few
seconds, and the divisor reflects the whole run, so a case measured in a slow stretch read up to
3.3 × too high.

Measured against a light-load run of the same code, with 12 busy loops on and off every 20 s:

| A case's ratio                                        | Drift under load (p5 / median / p95 / max) | Cases above 2 × budget |
| ----------------------------------------------------- | ------------------------------------------ | ---------------------- |
| The case's median ÷ the run's divisor (ADR-0078)      | 0.78 / 0.91 / 2.85 / 3.32                  | 57                     |
| The median of each iteration's case ÷ its calibration | 0.89 / 1.01 / 1.11 / 1.26                  | 0                      |

Paired ratios read about 20% lower than ADR-0078's for the same case in the same process: a median
of 0.79 to 0.80 over 39 cases. A plausible cause is that `basics/hello` now compiles right after a
different case, with colder caches, so the divisor grows. Against the budgets ADR-0078's method
wrote, every case would fail only at about 2.5 × its real cost.

## Decision

- **Each iteration is a pair:** one `basics/hello` compile, then one compile of the case, back to
  back, each timed with the thread's CPU time (`cpuTime`). A case runs 5 warm-up pairs, then 20 timed
  pairs.
- **A case's ratio is the median, over its 20 pairs, of the case's time ÷ the calibration's time**
  (`pairedRatio`). The two compiles of a pair run within milliseconds, on the same core under the
  same load, so a slowdown divides out, and the median leaves out a pair that straddled a change of
  core. `basics/hello`'s own ratio is still 1.
- **A plain loop runs the pairs,** since tinybench runs each task's iterations in a block. tinybench
  leaves the dependencies.
- **The time budgets in `budgets.json` were measured again** with the paired method, by
  `pnpm test:budgets:update`. Keeping the old ones would have widened every case's tolerance by about
  25% with no reason. Sizes are measured as before. The same run wrote 1,080 size values that
  had gone stale on `main`, all within their budgets plus 5%: `main`'s own update gives the same
  sizes, byte for byte.
- `TIME_MARGIN` stays at 2, `SIZE_MARGIN` at 5%, and the iteration and warm-up counts as they were.

## Consequences

**Positive:**

- A time failure under load reflects the case, not when in the run it was measured.
- The margin stays at 2 × each case's real paired cost, so a slow compile still fails its case.

**Negative:**

- A pair can still straddle a change of core. The median of 20 pairs absorbs it: the largest drift
  under a bursty load was 1.26 ×, inside the 2 × margin.
- A change that adds a case to `budgets.json` while another changes the method has to run the update
  again after merging `main`, as for any generated file.
- The load check that shows the fix is manual and depends on the machine. A Linux runner has no
  efficiency cores.

## Alternatives considered

- **A wider margin.** One wide enough to absorb a 3.3 × swing would let a 3 × regression through.
- **A calibration block before each case, divided by its own median.** It still drifted up to
  2.15 × under a steady load: 20 iterations of each take seconds, long enough for the machine to
  change.
- **Minimums instead of medians.** A minimum follows the fastest core the run happened to get, and
  one lucky iteration moves it.
- **The clock on the wall.** ADR-0078 rejected it: it charges a compile for whatever else the machine
  runs.
