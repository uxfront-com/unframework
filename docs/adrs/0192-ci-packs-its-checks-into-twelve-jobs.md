# ADR-0192: CI packs its checks into twelve jobs

- **Status:** Accepted
- **Date:** 2027-01-02
- **Plan:** §7.7, §7.9; P2; ADR-0073, ADR-0178, ADR-0185; amends ADR-0052 (at most one browser
  canary per job), ADR-0084 and ADR-0089 (the e2e and design system jobs), ADR-0123 (the ruleset and
  the parity job), ADR-0134 (the required checks), ADR-0168 (one job per lane) and ADR-0188 (a job
  per canary in the gate)

## Context

About 20 jobs run at a time in the whole organization. A pull request that doesn't change the
harness started 25, and one that does, 48, so a run waited for runners even alone. The same 25 jobs
took 7.4 minutes with free runners and 29.1 without (runs 52767159772 and 52772227538). Each job
also spends 60 to 90 seconds on its container, its checkout and its install.

Sharing a job costs isolation. ADR-0052 held a job to one browser canary, and ADR-0168 to one lane,
since a job had ten minutes.

## Decision

- **A run has at most 12 jobs without canaries, and 20 with a sample of them.** They are `Changes`,
  `Checks`, three of unit tests, three of two lanes each, `Packages` with the last two lanes, `Bench`,
  `Baselines` and `Merge gate`.
- **The ten minutes belong to a check, not to its job.** Each unit group, lane and canary is a step
  with `timeout-minutes: 10`. Its job's 15 or 20 minutes only bound them together. A step runs
  whatever the checks before it returned.
- **Steps are grouped by their measured time.** Whole lanes set the pace, and most pull requests run
  them whole, so they get four jobs and not three.
- **A lane is an action,** `.github/actions/lane`. Each call has its own scope, Vitest process and
  artifacts, so the parity matrix reads the files it read before.
- **A step runs at most one browser canary.** `canary-matrix.ts` packs a sample into eight jobs by
  the seconds each entry lists. The nightly and a run by hand still give each canary a job.
- **The parity matrix is a step of `Merge gate`,** since both wait for the same jobs.
- **Turbo's cache is restored for builds alone.** Only a push to `main` saves it, and its key holds
  the platform, Node's version and `ci.yml`, which turbo leaves out of a hash. Each job that restores
  it lists what it restored in the run's summary.
- **Tests and type checks are never restored in CI.** Their hashes leave out files they read: the
  analyzer's tests read the corpus, and codegen's type check reads the compiler's source.
  `tests/repo/test/ci-setup.test.ts` holds this rule.

### What the ruleset requires

Ruleset `Default` requires `Merge gate` alone. ADR-0134's required checks, `Build` and
`Format, lint & types`, are steps of `Checks` now, and `Merge gate` carries their result. The pull
request rule needs no approval, and the queue builds two pull requests at once.

## Consequences

**Positive:**

- A run without canaries fits the organization's runners, with room for another repository's jobs.
- Each check is still named in the run, and reports when another one fails.

**Negative:**

- With runners free, a run takes longer than before, since checks that ran side by side now queue in
  a job. By the time of `Changes`, the longest job and `Merge gate`, a usual run went from 7.5 to 8.2
  minutes (runs 53205130499 and 53319026062), and one with canaries from 8.7 to 14.9 (runs
  52969943448 and 53312161876). The gain is in the wait for runners.
- Running one failed check again runs its job's others too.
- A lane, a canary or a suite shares its checkout with the ones before it. Each lane starts by
  deleting the last one's reports.
- The seconds in `canary-matrix.ts` and the groups in `ci.yml` go stale as the suites grow. A test
  holds a packed canary job to 15 minutes by those seconds.
- A change to `ci.yml` starts with a cold cache.

**Open:**

- Declaring every file a test or a type check reads would let CI restore those too, and would fix the
  same stale pass in a local run.

## Alternatives considered

- **Eight lanes in three jobs.** One job then has three long lanes, about 9.5 minutes of tests before
  its setup, which puts the gate past ten.
- **The steps of a lane written out in each job.** Eight copies of four steps, which drift apart.
- **All lanes of a job in one Vitest process.** Their results would share one matrix and one failure,
  and ADR-0160 keeps a target to a process.
- **Fewer canaries.** The sample is what a green gate proves (ADR-0188).
- **Restoring every turbo task.** A change to a corpus case would replay the analyzer's old pass.
