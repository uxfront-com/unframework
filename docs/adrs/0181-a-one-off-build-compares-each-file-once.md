# ADR-0181: A one-off build compares each file once

- **Status:** Accepted
- **Date:** 2026-12-27
- **Plan:** §5.10, §8.2, P2, P8; ADR-0050, ADR-0053, ADR-0070, ADR-0075; amends ADR-0071 (the
  plugin's check of what a module reached) and ADR-0179 (its rejected check-free build)

## Context

A CPU profile of `unframework preview build --target qwik` in Inkline, with 541 examples, put 64% of
the main thread's busy time in Unframework and 3% in Qwik. Two pieces of work ran again and again:

- **The plugin read every file on each request.** To see whether a compile is current, it compares
  every file the module reached with the disk. Qwik splits a component into many segments, and each
  segment's imports ask again. One build called `readFile` 164,428 times on 962 files.
- **A shared `.ts` module was parsed for each component that reaches it.** The walk that follows its
  imports (ADR-0070) parsed 158 files 2,337 times.

ADR-0179 rejected a build without the check. It found that the change saved little more, and that it
needed an option for Astro, whose static renders come from a dev server.

## Decision

- **A one-off Vite build compares each file with the disk once.** One-off means Vite's `build`
  command with no `build.watch`. A path counts as compared once its text matched what the project
  holds, or once the project took the change. A read or an update that fails leaves it uncompared, so
  the next request tries again.
- **The record lasts one build.** `buildStart` starts it and `buildEnd` drops it, so a second build
  with one plugin object sees an edit made between the two, and so does a dev server that shares the
  object once the build has ended.
- **Everything else compares on each request, as before:** dev servers, Vitest, watch builds and
  the other bundlers. Astro's static renders in `unframework preview build` come from a dev server,
  so they do too.
- **A project keeps what each shared module imports, by its text.** It compares the text on each
  use, so an edit is never missed. It keeps the import list and no syntax tree.

This answers what ADR-0179 found. The check looked cheap beside the repeated analyses it removed,
and with those gone it's the largest repeated cost on Qwik. It needs no option, since Vite's
resolved configuration says when a build is one-off.

## Consequences

**Positive:**

- In that build, `readFile` runs about 5,000 times. The build takes about a third less time, and
  its output doesn't change.
- Every project's `vite build` gains, with nothing to configure.

**Negative:**

- An edit made while a one-off build runs may be missed, and so may a source file that another
  plugin rewrites after its comparison. ADR-0179 accepted this for the static preview, and it now
  covers every one-off Vite build. The next build sees the edit.

## Alternatives considered

- **An option that only the preview sets.** Vite already says when a build is one-off, so an option
  would leave every other project slow until it found it.
- **Never compare in a build.** The first comparison is what sees an edit between two builds with
  one plugin object, and the reads left are few.
- **Cache each parsed file.** Passes would share a syntax tree, and each of them would have to leave
  it unchanged. The import list is all the walk reads.
