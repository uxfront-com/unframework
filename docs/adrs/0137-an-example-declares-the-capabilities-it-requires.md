# ADR-0137: An example declares the capabilities it requires

- **Status:** Accepted
- **Date:** 2026-12-08
- **Plan:** §7.2 (L10), §8.6, §9 M7; P2, P4, P8; ADR-0033, ADR-0050, ADR-0087, ADR-0091,
  ADR-0110; amends ADR-0087 (a cell's statuses, the report's `passed` and the exit code) and
  ADR-0110 (which tags are read, and by whom)

## Context

`unframework visual` holds every target to the reference's capture (ADR-0087). Astro renders a
component once, on the server, and its `interactivity` cell is unsupported: template refs, watchers
and lifecycle hooks never run there. So a state that only client code can set never shows on
Astro.

A checkbox's `indeterminate` is one: it's a DOM property with no attribute, so a component
sets it from a template ref in `onMounted` or a watcher. A focus ring set on mount, or a size
measured after it, is another.

An example that starts in such a state draws it on six targets and fails on Astro. A design system
then leaves the state out of its examples to keep the run green, or starts the example in another
state and reaches this one only after a click, so the state it ships is never compared.

The corpus solved this for specs. `it(name, { requires: ["interactivity"] }, fn)` (ADR-0050) makes
the setup file skip the test on a target whose cell for that capability is unsupported, with the
reason `requires interactivity: <the target's reason>`, and the parity matrix shows the skip. An
example has no way to say it, and a skipped cell fails the report as `not-captured`.

## Decision

- **`@requires <capability>…`** in the doc comment on an example's default export names the
  capabilities a state of the example needs, separated by whitespace, by their names in
  `CAPABILITY_NAMES`. `readExampleRequirements` reads it into `Example.requires`, and `visual`
  passes it to the example's test as `requires`. The setup file skips that test, as it skips a
  spec's, on a target whose cell for one of them is unsupported. No new harness behavior.
- **A malformed `@requires` excuses nothing.** An empty tag, a name that is no capability, or the
  tag given twice is UF7012 (`malformed-example-metadata`, a warning) at the tag, and the example
  requires nothing, so it's compared on every target. The CLI prints the warning.
- **A third status, `skipped`.** A cell with no capture is `skipped`, with the outcome
  `requires-capability` and the skip's reason as its message, only when its test was skipped for
  a capability its example declares. Any other skip, and a skip for a capability the example
  doesn't declare, fails the cell as `not-captured`, with the skip's reason. `VisualExample` takes
  `requires` when the example declares it.
- **`report.json` stays at `version: 1`.** The new status and outcome are additive: a reader that
  checks `passed`, or `status === "failed"`, reads a run with no skipped cell as before.
- **`passed` holds when every cell passed or was skipped**, and the exit code follows it.
- **The run says which cells it skipped.** The CLI's line for an example names each, as
  `✓ examples/Mixed: passed on 6 targets, skipped on astro (requires interactivity)`. The report
  page shows a skipped cell's status, outcome and reason in place of its image, and counts it in
  the header. It has no failure section.
- **`visual` reads only `@requires`.** The preview's tags (`@category`, `@title`, `@order`,
  `@layout`) still change nothing `visual` captures or reports, and the preview ignores
  `@requires`.

```tsx
import Checkbox from "../src/Checkbox.uf.tsx";

/**
 * A checkbox that starts mixed, which only client code can set.
 *
 * @requires interactivity
 */
export default function Mixed() {
	return <Checkbox />;
}
```

This amends ADR-0087, whose cells only passed or failed and whose run passed only when every cell
passed, and ADR-0110, under which `visual` read no tag of the comment.

## Consequences

**Positive:**

- An example can start in the state a component ships in, and six targets compare it.
- Only a declared example is excused, and only on a target whose cell is unsupported. An Astro
  bug in an example that declares nothing still fails, and a misspelled tag is a warning that
  excuses nothing (P2).
- The option, the capability names and the skip's reason are the corpus's own, so a spec's author
  already knows them.

**Negative:**

- An example with `@requires interactivity` isn't compared on Astro at all, its static parts
  included. The docs tell authors to keep a client-only state in an example of its own, so the
  others stay compared on all seven targets.
- A project whose reference lacks the capability skips the reference's cell. The reference still
  finishes its spec file, with no capture, so each follower fails as `missing-reference-capture`.
  That's loud, and the fix is a reference that has it.

## Alternatives considered

- **Excuse Astro wherever an example uses `interactivity`.** Nearly every component does, with any
  `onClick`, so Astro would stop being compared on almost every example. That weakens a check.
- **Compare Astro with a server render of the reference.** It would keep Astro's static parts
  compared. It needs a second reference capture of each example, a server render inside the
  visual run, which today only the hydrate projects have, and an L10 comparison against a second
  live image, in `@unframework.dev/testing`. That's several times this change. It can come later
  on top of this one, and `@requires` is the signal it would read.
- **A list in `unframework.config.ts`, or a named export.** A list sits far from the example. An
  extra export changes what every target compiles.
- **A friendlier `@clientOnly` tag.** It reads well, and says nothing about which capability is
  missing or why. `@requires` matches the specs' option.
- **`report.json` version 2.** A bump breaks every reader that checks the version, on runs with
  no skipped cell too.
