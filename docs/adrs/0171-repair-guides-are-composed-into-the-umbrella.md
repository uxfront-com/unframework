# ADR-0171: Repair guides are composed into the umbrella

- **Status:** Accepted
- **Date:** 2026-12-22
- **Plan:** §5.9, §8.3, P8; draws on ADR-0016, ADR-0076 and ADR-0087

## Context

An agent that meets a `UF` diagnostic has the message, a link to the docs site and
`unframework explain <code>`. The link needs the network, and `explain` prints the catalog's entry:
what the code means, and rarely the edit that repairs it or the command that proves the repair.

A file for each code, installed with the project, gives an agent both. Such a file needs a place that
the project can name by one path, whatever its package manager. pnpm links only a project's direct
dependencies at the top of `node_modules`, and `@uxfront/unframework` is the one package that every
project installs directly.

The catalog's words already live in two places: `catalogue.ts`, and the diagnostics page that
`tests/repo` holds to it.

## Decision

- Each code gets one markdown guide, in `packages/unframework/guides/<code>.md`. It holds only what
  the catalog doesn't say: `## Repair`, `## Example` and `## Confirm`.
- The umbrella's build composes each guide with its catalog entry and writes
  `dist/guides/<code>.md`, so a project reads it at
  `node_modules/@uxfront/unframework/dist/guides/<code>.md`. `scripts/guides.ts` does this in
  tsdown's `build:done` hook, in the output directory of that build.
- A guide whose file names no cataloged code fails the build and the test, and a code with no guide
  fails the test.
- `guidePath()`, beside `docsUrl()`, gives that path, the same on every machine. `formatDiagnostic`
  prints it as `= guide:` under `= see:`, and `toJsonDiagnostics` carries it as `guide`.
- A guide's own confirming command proves its example. `test/guides.test.ts` writes each version's
  files to a temporary project and runs the command's arguments through the CLI's `main`. The
  reported version reports the code, and the repaired one reports no error and no warning.
- `unframework visual` needs a browser, so for an example it confirms, the test calls the checks
  that command runs on an example's source, `checkExamples` and `readExampleRequirements`.
- A code that no component's source causes, or whose source is correct, has no example. The test
  lists each one with its reason.
- `@unframework.dev/diagnostics` is a development dependency of the umbrella, for the build and the
  test alone. Nothing in `src/` imports it.

A guide's source starts at its repair, and the build writes what comes above it:

```md
# UF3014 misplaced-key

**Error.** A key belongs on the element a list renders.

## What the compiler found

<the catalog's description>

## Repair
```

## Consequences

**Positive:**

- An agent repairs a code offline, from one short file about that code alone.
- No copy of the catalog is committed, so a change to its wording reaches the guides with the next
  build.
- A compiler change that stops reporting an example, or that reports its repaired version, fails a
  test.

**Negative:**

- A new code needs a guide besides its catalog entry and its section of the docs page.
- The test proves a guide's example and its command, and not its prose. A reviewer reads that.
- In an npm or Yarn workspace, the package can sit in the root's `node_modules`, so the path doesn't
  open from a member's directory. Yarn Plug'n'Play has no `node_modules`, and `unframework explain`
  still works there.

## Alternatives considered

- **Whole guides, checked against the catalog as the diagnostics page is.** Every change of
  wording would then touch a third file.
- **Guides in `@unframework.dev/diagnostics`, beside the catalog.** pnpm doesn't link that package
  at the top of a project's `node_modules`, so no one path would open.
- **One file for every code.** An agent would read 143 repairs to find one.
- **Longer descriptions in the catalog.** `explain`, the docs page and SARIF's rules print them, and
  each would then carry an agent's steps and two code samples.
