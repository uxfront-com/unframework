# ADR-0175: Each diagnostic code has its own docs page

- **Status:** Accepted
- **Date:** 2026-12-23
- **Plan:** §5.9, §8.3, P8; draws on ADR-0016, ADR-0076, ADR-0084 and ADR-0087

## Context

An agent that meets a `UF` diagnostic has the message, a link to the docs site and
`unframework explain <code>`. The link opens one page that holds every code, and `explain` prints
the catalog's entry: what the code means, and rarely the edit that repairs it or the command that
proves the repair.

A short page for each code gives a person and an agent both. It needs an address that a diagnostic can
print, the same on every machine and for every package manager. A released compiler prints its
addresses forever, while the docs can move.

The catalog's words already live in two places: `catalogue.ts`, and the docs that `tests/repo` holds
to it.

## Decision

- Each code gets one docs page, `apps/web/content/docs/3.reference/2.diagnostics/<code>.md`, a
  committed file like every other docs page. It holds the catalog's title and description, then
  `## Repair`, `## Example` and `## Confirm`.
- A diagnostic links to that page twice, with one address. `docsUrl()` gives `/diagnostics/<code>`,
  which opens the page. `guideUrl()` adds `.md`, which opens the page's markdown copy, the one the site
  already serves for every docs page under `/raw/`. No npm package holds a guide.
- `formatDiagnostic` prints the second link as `= agent guide:` under `= see:`, so its label says who
  it's for. `toJsonDiagnostics` carries it as `guide`.
- Both addresses are redirects. A hook in `apps/web/nuxt.config.ts` writes them to Cloudflare's
  `_redirects` from the catalog, four for each code: the page and its copy, for the code in upper and
  in lower case. Each rule is exact, since the site's paths are lower case and a placeholder can't
  change case. They aren't Nuxt route rules, which would send all of them to the browser.
- The Diagnostics page is the index: a table for each band, with a row for each code. The row keeps
  the anchor its section had, so an old link, `/docs/reference/diagnostics#<code>`, lands on it.
- The sidebar leaves the code pages out. The search, `sitemap.xml` and `llms.txt` list them.
- `tests/repo/test/diagnostics-page.test.ts` fails a code with no row or no page, a page with no code,
  and a row or a page whose words differ from the catalog's.
- `check:seo` reads the built site and fails unless both links of every code reach that code's file.
  CI runs it after the site's build.
- A page's own confirming command proves its example. `tests/repo/test/guides.test.ts` writes each
  version's files to a temporary project and runs the command's arguments through the CLI's `main`.
  The reported version reports the code, and the repaired one reports no error and no warning.
- `unframework visual` needs a browser, so for an example it confirms, the test calls the checks
  that command runs on an example's source, `checkExamples` and `readExampleRequirements`.
- A code that no component's source causes, or whose source is correct, has no example. The test
  lists each one with its reason.
- `TESTED_DOCS` lists the pages, so a change to one alone still runs the tests (ADR-0084).

A diagnostic ends with the two links:

```txt
   = see: https://unframework.dev/diagnostics/UF3014
   = agent guide: https://unframework.dev/diagnostics/UF3014.md
```

## Consequences

**Positive:**

- One request gives an agent the meaning, the repair and the command that proves it, for that code
  alone.
- A person and an agent read the same page, and whoever has one link can work out the other.
- The links open from any project, whatever its package manager and wherever its `node_modules` is.
- A page's fix reaches every reader when the site deploys, with no release.
- A compiler change that stops reporting an example, or that reports its repaired version, fails a
  test.

**Negative:**

- An agent with no network can't read a page. `unframework explain` still says what the code means,
  and it doesn't give the repair steps.
- An agent has to follow a redirect to reach the markdown.
- The site publishes one version, for the newest compiler. Codes are never reused, so an older
  compiler's link opens the right code, but a step can name something that compiler doesn't have.
- A new code needs a page and a row in the index besides its catalog entry, and a change of wording
  touches the catalog and the docs.
- The site has 143 more pages to build, and `_redirects` has 572 more of the 2,000 static rules
  Cloudflare allows.
- The test proves a page's example and its command, and not its prose. A reviewer reads that.

## Alternatives considered

- **Guides installed with `@uxfront/unframework`.** They open offline. The path breaks in a workspace
  that hoists the package and under Yarn Plug'n'Play, and every install carries 143 files.
- **A plain file for agents at `/guides/<code>.md`, beside one page for every code.** The two
  addresses share only the code, the file repeats part of the page, and a build step has to compose
  it.
- **Pages composed from the catalog while the site builds.** They have no source file, so the site's
  markdown copy, its dates and "Edit this page" would each need a special case.
- **Printing the page's own address.** It's longer, and it breaks when the docs move.
- **Codes in lower case in the printed links.** The compiler, the docs and the search all write
  `UF3014`.
- **Listing the codes in the sidebar.** 143 entries would bury the other docs pages.
- **Longer descriptions in the catalog.** `explain`, the docs page and SARIF's rules print them, and
  each would then carry an agent's steps and two code samples.
