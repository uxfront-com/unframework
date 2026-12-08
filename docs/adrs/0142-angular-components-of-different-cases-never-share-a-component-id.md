# ADR-0142: Angular components of different cases never share a component ID

- **Status:** Accepted
- **Date:** 2026-12-08
- **Plan:** §7.3, §7.6, P2; ADR-0092, ADR-0095, ADR-0106

## Context

Angular gives each component an ID when it defines it (`getComponentId` in `@angular/core`
22.3.0). The ID hashes the selectors, the host bindings, `consts`, `vars`, `decls`, the inputs,
the outputs and the prototype's property names. It leaves out the template and the styles. When a
second component with an ID the page already holds is defined, Angular's development build warns
NG0912 on the console.

The `browser:angular` and `hydrate:angular` projects run their spec files one after another on
shared pages (ADR-0092, ADR-0106), so a page keeps every case's modules it has loaded. Two cases,
`fallthrough/change-listeners` and `fallthrough/rest-own-listener`, each held a `CheckControl`
with the selector `uf-check-control` and the same shape. When both loaded in one page, NG0912 fell
into whichever test ran next, and L12 failed it for the unexpected console message. Which test that
was depended on the load order, so `Integration: hydrate (angular)` failed some runs and passed
others.

A shared name alone doesn't collide: 77 Angular selectors are shared by 278 components across
cases today, and their shapes differ. The shape the ID hashes comes from the compiled template too,
so the source doesn't show it.

## Decision

- No two Angular components of different case sources share a component ID. A case that repeats
  another case's component, by name and shape, gives its own a distinct name.
- The Angular page projects check it in every run but a canary run. Their last setup file
  (`harness/component-ids-setup.ts`) imports the spec file's case sources, and reports each
  exported class's `ɵcmp.id` to the `ufComponentIds` command (`harness/component-ids.ts`).
- The command keeps one registry per run and project in Vitest's main process, so every page of a
  project shares it. A component whose ID another source's component already holds fails the spec
  file that brings it, with a message that names both components, both sources and the ID.
- A case the target has no output for, or can't compile yet, loads a stand-in (ADR-0068), and
  reports nothing.
- A canary run leaves the check out. A canary corrupts the output on purpose to prove its layer
  catches it, and one that changes components' shapes gives two cases' components one ID:
  `L8-render-nothing` renders every component as one empty element, so `Page` in
  `async-setup/provide` and in `dynamic/default-slot` collide. The check would fail those spec
  files before L8 records a result, and the canary would go uncaught.

## Consequences

**Positive:**

- A collision fails every run where both cases run in the same project, whatever pages they land
  on. It no longer depends on the load order.
- The failure names both cases' sources, where NG0912 names only the class and the selector.

**Negative:**

- The spec's module evaluation runs before the setup file's `beforeAll`. On a page where the pair
  meets, Angular still warns NG0912 first. The next test there fails its console check (L13, or L12
  in a hydrate project) as well as the spec file the check fails.
- A canary run doesn't check the IDs. A colliding pair there warns NG0912 as it did before, and
  that fails the console check of a test the canary already corrupts.
- The registry sees only the spec files a run runs. Under `--shard` or a `-t` filter that skips a
  file, two colliding cases may never meet, and nothing flakes there either.

## Alternatives considered

- **Unique component names across the corpus.** 77 selectors are shared today, and renaming them
  would change goldens on seven targets for no collision.
- **A static check of each output's selector, inputs, outputs and methods.** The ID also hashes
  `consts`, `vars` and `decls`, which only the compiled template gives, so such a check fails
  components that don't collide.
- **A fresh page per spec file on Angular.** It hides a collision instead of preventing it, and
  goes back on ADR-0092's and ADR-0106's costs.
- **Filtering NG0912 out of the console rule, or retrying.** Both weaken a check (P2).
