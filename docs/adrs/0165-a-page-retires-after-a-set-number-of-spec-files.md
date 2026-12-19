# ADR-0165: A page retires after a set number of spec files

- **Status:** Accepted
- **Date:** 2026-12-19
- **Plan:** §7.3, §7.6; ADR-0160, ADR-0161; amends ADR-0092 (a page lives as long as its
  project's browser) and ADR-0135 (the Vitest patch does more than close a finished browser)

## Context

ADR-0092 runs a page project's spec files one after another on each tester page, and the page
keeps every file's modules. So a page's memory grows with the files it runs, and the files grow
with the corpus: 183 spec files on 1 November, 289 on 17 December (UXF-1643's research, Q9). Lanes
(ADR-0160) fix how many pages a run holds, so this growth was the one part of a run's memory left
to grow with the corpus (UXF-1643's decision, change 7).

Vitest 5.1.2 has no option for it. Its browser pool keeps a page until its project's browser closes,
and a page's tester frame until a run ends.

Measured on one lane, `browser:svelte` then `hydrate:svelte` on 6 pages (`lanePages` with 3 lanes),
after the reference job had written its captures: the Chromium processes' summed physical footprint,
sampled each second. Single runs on the shared Mac, at the load average given before each:

| Retirement                 | Load | Wall   | Chromium peak | Chromium mean |
| -------------------------- | ---- | ------ | ------------- | ------------- |
| None                       | 15   | 91.5 s | 1,401 MiB     | 1,083 MiB     |
| None                       | 12   | 75.0 s | 1,434 MiB     | 1,092 MiB     |
| The tester frame, every 24 | 33   | 87.2 s | 1,583 MiB     | 1,106 MiB     |
| The tester frame, every 12 | 22   | 90.2 s | 1,787 MiB     | 1,190 MiB     |
| The tester frame, every 6  | 53   | 91.1 s | 2,125 MiB     | 1,315 MiB     |
| The page, every 24         | 20   | 73.1 s | 1,248 MiB     | 957 MiB       |
| The page, every 12         | 14   | 80.1 s | 1,125 MiB     | 868 MiB       |
| The page, every 6          | 12   | 79.7 s | 1,092 MiB     | 742 MiB       |

Without retirement, each project's footprint climbed for its whole run: `browser:svelte` from
881 MiB to 1,335 MiB, then `hydrate:svelte` from 894 MiB to 1,371 MiB. A new tester frame on the same
page held more, not less: Chromium kept what the closed frame held. A new page let it go.

With half the pages, so twice the files a page, as at twice today's corpus: 826 MiB without
retirement (275 MiB a page) and 646 MiB with a page every 12 files (215 MiB a page), in 128.5 s and
133.8 s. Every run passed all 1,546 tests.

Then interleaved at a quieter load of 5 to 10, the same Svelte lane twice in each order, and
Angular's lane, the slowest, once each:

| Lane    | Retirement         | Wall           | Chromium peak        |
| ------- | ------------------ | -------------- | -------------------- |
| Svelte  | None               | 68.1 s, 69.0 s | 1,425 MiB, 1,441 MiB |
| Svelte  | The page, every 12 | 71.9 s, 71.6 s | 1,175 MiB, 1,166 MiB |
| Svelte  | The page, every 24 | 71.6 s, 68.8 s | 1,258 MiB, 1,272 MiB |
| Angular | None               | 133.6 s        | 1,674 MiB            |
| Angular | The page, every 12 | 133.7 s        | 1,301 MiB            |

A full `pnpm test` with 3 lanes took 324 s on the base and 306 s with a page every 12 files, at 4.3
and 2.6 other cores, with the parity matrix unchanged (`scripts/matrix-diff.ts`: 0 of 50,280
cells differ).

## Decision

- A page project's page runs `FILES_PER_PAGE` spec files, 12, then closes with its browser context,
  and a new page takes the next file (`harness/projects.ts`). The page count holds, and the last
  file of a project closes no page.
- It applies to every page project, browser and hydrate, with a fresh frame per file or a shared
  one, in every run: `pnpm test`'s lanes, CI's jobs, the canaries and the nightly.
- The repository's Vitest patch does it, through a project's `browser.ufFilesPerPage`. Unset, a page
  lives as long as its project's browser, as Vitest does. It supports the Playwright provider alone,
  the one the harness uses, and any other fails the run.
- 12 is the knee of the measurement: 18% to 22% under no retirement, where 24 gave 12% and 6 gave
  24% with twice the new pages. It cost Svelte's lane about 4% of its time, and Angular's none.

## Consequences

**Positive:**

- A page's memory no longer grows with the corpus, so a lane's memory stays set by the lane count.
- No spec file meets more than 11 others on its page, so a state one file leaks reaches fewer files.

**Negative:**

- Each retirement opens a page and loads the testing setup and the framework again: about 4% of
  Svelte's lane. Single full runs on the shared machine varied more than that, from 306 s to 402 s.
- The patch reaches into Playwright's provider for the page and its context, since Vitest has no API
  to close one page. A Vitest bump has to make it again, as ADR-0135 already says.

## Alternatives considered

- **A new tester frame on the same page** (Vitest's `cleanupTesters`). It held more memory at every
  limit measured.
- **A lane in several Vitest runs, each over a slice of the files.** Each run would start the Vite
  servers and compile the framework again, and the summary would read several matrices for one
  project.
- **Fewer pages a lane.** It cuts memory by cutting pages, and the files a page runs still grow with
  the corpus.
