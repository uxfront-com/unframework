# ADR-0173: The site publishes the repair guides

- **Status:** Accepted
- **Date:** 2026-12-23
- **Plan:** §5.9, §8.3, P8; draws on ADR-0016, ADR-0076, ADR-0084 and ADR-0087

## Context

An agent that meets a `UF` diagnostic has the message, a link to the docs site and
`unframework explain <code>`. The link opens one page that holds every code, and `explain` prints
the catalog's entry: what the code means, and rarely the edit that repairs it or the command that
proves the repair.

A short file for each code gives an agent both. It needs one address that a diagnostic can print,
the same on every machine and for every package manager.

The catalog's words already live in two places: `catalogue.ts`, and the diagnostics page that
`tests/repo` holds to it.

## Decision

- Each code gets one markdown guide, in `apps/web/content/guides/<code>.md`. It holds only what the
  catalog doesn't say: `## Repair`, `## Example` and `## Confirm`.
- unframework.dev publishes each guide at `/guides/<code>.md`, as a markdown file. No npm package
  holds one.
- `apps/web/modules/guides.ts`, a Nuxt module, composes each guide with its catalog entry while the
  site builds. No composed copy is committed. It composes in the module and never in a server route:
  the site's bundler rewrites text inside the catalog there, and `import.meta.env.DEV` in a
  description came out as `globalThis._importMeta_.env.DEV`. The module runs before the bundler.
- A guide whose file names no cataloged code fails the site's build and the test, and a code with no
  guide fails the test.
- `check:seo` reads the built site and fails unless every code's guide is at the address `guideUrl()`
  gives, in the catalog's exact words. CI runs it after the site's build.
- `guideUrl()`, beside `docsUrl()`, gives the link. `formatDiagnostic` prints it as `= guide:` under
  `= see:`, and `toJsonDiagnostics` carries it as `guide`.
- The sitemap, `llms.txt` and the site's search leave the guides out, since each repeats its code's
  section of the diagnostics page.
- A guide's own confirming command proves its example. `tests/repo/test/guides.test.ts` writes each
  version's files to a temporary project and runs the command's arguments through the CLI's `main`.
  The reported version reports the code, and the repaired one reports no error and no warning.
- `unframework visual` needs a browser, so for an example it confirms, the test calls the checks
  that command runs on an example's source, `checkExamples` and `readExampleRequirements`.
- A code that no component's source causes, or whose source is correct, has no example. The test
  lists each one with its reason.
- `TESTED_DOCS` lists the guides, so a change to one alone still runs the test (ADR-0084).

A guide's source starts at its repair, and the module writes what comes above it:

```md
# UF3014 misplaced-key

**Error.** A key belongs on the element a list renders.

## What the compiler found

<the catalog's description>

## Repair
```

## Consequences

**Positive:**

- An agent repairs a code from one request, for a short file about that code alone.
- The link opens from any project, whatever its package manager and wherever its `node_modules` is.
- A guide's fix reaches every reader when the site deploys, with no release.
- A compiler change that stops reporting an example, or that reports its repaired version, fails a
  test.

**Negative:**

- An agent with no network can't read a guide. `unframework explain` still says what the code means,
  and it doesn't give the repair steps.
- The site publishes one version, for the newest compiler. Codes are never reused, so an older
  compiler's link opens the right code, but a step can name something that compiler doesn't have.
- A new code needs a guide besides its catalog entry and its section of the docs page.
- The test proves a guide's example and its command, and not its prose. A reviewer reads that.

## Alternatives considered

- **Guides installed with `@uxfront/unframework`.** They open offline. The path breaks in a workspace
  that hoists the package and under Yarn Plug'n'Play, and every install carries 143 files.
- **A docs page for each code.** It adds 143 pages to the sidebar and the search, and each repeats
  its section of the diagnostics page.
- **`/diagnostics/<code>.md`.** The redirect from `/diagnostics/:code` takes it first.
- **Whole guides, checked against the catalog as the diagnostics page is.** Every change of wording
  would then touch a third file.
- **One file for every code.** An agent would read 143 repairs to find one.
- **Longer descriptions in the catalog.** `explain`, the docs page and SARIF's rules print them, and
  each would then carry an agent's steps and two code samples.
