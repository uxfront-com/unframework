# ADR-0173: Svelte and Astro type-check on TypeScript 7

- **Status:** Accepted
- **Date:** 2026-12-23
- **Plan:** §5.5, §7.2 (L4), §7.3, R8, Appendix C; ADR-0059, ADR-0107, ADR-0117; amends ADR-0022
  (the Svelte and Astro checkers, and their `check` scripts) and ADR-0028 (Svelte's and Astro's L4)

## Context

ADR-0022 keeps TypeScript 6 in the toolchains whose checkers need its API, until each one moves
(R8). TypeScript 7.1 has content mappers: a package turns a file `tsc` can't read into TypeScript,
with a map back to the source. Svelte and Astro each publish one. React, Solid and Qwik already
type-check with `tsc` 7, in one run whose output `typecheckWithTsgo` reads.

`astro check` accepts only TypeScript 5 or 6, so it can't move. `svelte-check` 4.8 can run on
TypeScript 7, with a cost: it blanks the `declare module '*.svelte'` block in the installed
`svelte` package, on purpose, and `pnpm install` doesn't restore it.

`typescript-eslint` still needs TypeScript 6 in both toolchains, for L5.

## Decision

- **Both targets run `tsc` 7.1.2 through `typecheckWithTsgo`,** with `@sveltejs/ts-content-mapper`
  0.2.2 and `@astrojs/ts-content-mapper` 0.2.1. Each toolchain's `tsconfig.json` names its mapper
  under `contentMappers`, and `--runExternalCode` lets it run. The mappers are young, so the catalog
  pins them exactly.
- **TypeScript 7 installs there as `@typescript/native`,** an alias of `npm:typescript@7.1.2`.
  `typescript` stays the TypeScript 6 that lint needs. The two pins of TypeScript 7 move together,
  by hand, so Dependabot ignores both.
- **A missing `.svelte` import is found by the compiler's own resolution.** `svelte` declares every
  `*.svelte` module, so `tsc` accepts an import of a file that doesn't exist. `unresolvedImports`
  runs `tsc --listFilesOnly --traceResolution` beside the check and returns what didn't resolve.
  Svelte's `typecheck` reports each import of one where `svelte-check` does, as TS2307, or TS2882
  for an import without bindings. Svelte's own parser gives the positions, so an import quoted in
  a comment or a string isn't one.
- **Svelte's mapper runs with `SVELTE_TS_CONTENT_MAPPER_EMIT_ON_TEMPLATE_ERROR=false`,** so a file
  Svelte can't parse is reported at the error, and not as a failed transform on line 1 (TS18069).
- **The parser reads a mapper's own codes,** `svelte-1` and `astro1000`, and the docs link that
  follows a Svelte one. It still rejects any other line it doesn't know.
- **`import.meta.env` is declared in `tests/toolchains/astro/environment.d.ts`.** Loading
  `astro/client` would make `tsc` check Astro's own components too.
- **The checkers that users run stay as tests.** `svelte-check-agrees.test.ts` and
  `astro-check-agrees.test.ts` run `svelte-check` and `astro check` on TypeScript 6 over every
  output and consumer fixture, and expect an error on every `@uf-expect` line and nowhere else.

## Consequences

**Positive:**

- With Vue's move (ADR-0174), TypeScript 6 is left with the Angular checker, with lint, and with the
  tests that run `vue-tsc`, `svelte-check` and `astro check`.
- L4 has one runner for six targets, so its rules for a run that can't be trusted hold for Svelte and
  Astro as well.
- Two gaps close: Astro's L4 reports an error in a file that an output imports (ADR-0028), and
  Svelte's checks a file under `node_modules`.

**Negative:**

- Someone who calls either toolchain's `typecheck` has to install two more packages and name the
  mapper in their `tsconfig.json`.
- Svelte's check starts two `tsc` processes. They run at once, and the second only resolves.
- `unresolvedImports` reads the text of a trace, which TypeScript may change. It rejects a run
  without one, and a test covers each form of import.
- `@ts-ignore` and `@ts-expect-error` don't silence a missing `.svelte` import, since `tsc` never
  sees the error. `svelte-check` honors both. No output needs either.
- A missing `.svelte` import is reported in a `<script>` without `lang="ts"` too, where
  `svelte-check` says nothing.
- A syntax error in one file hides the type errors of the others until it's fixed, as on React. The
  run still fails.

**Open:**

- `svelte-check` has to stay on TypeScript 6 while it edits the `svelte` package on TypeScript 7.

## Alternatives considered

- **`svelte-check` on TypeScript 7.** It catches the same misuses. The edit to `svelte` stays in the
  checkout, so a branch without this change then fails its own check for no visible reason.
- **Finding missing `.svelte` files by parsing the imports.** A relative path is easy to look up. An
  alias or a package's subpath needs TypeScript's own resolution rules, and a file that only an
  import reaches needs the program.
- **A trace from the check itself.** The trace is 12 MB of prose over the corpus, so the parser could
  no longer reject a line it doesn't know.

## Evidence

- **Misuses:** each of the 49 Svelte and 38 Astro directives is met on its line with the code it had,
  and both L4 canaries are caught on each target (`pnpm test:canaries L4`).
- **Missing imports:** over a probe with 27 of them, in a component, a `.ts` and a `.svelte.ts`
  module, the new check and `svelte-check` 4.7.8 gave the same file, line, column and code for each.
  `packages/target-svelte/test/typecheck.test.ts` pins the forms.
- **A mapper that can't do its work** gives TS18075 (not installed), TS18099 (crashes), TS6054 (not
  configured) or TS18069 (fails on a file). Both targets' tests pin all four
  (`packages/codegen/test/broken-mappers.ts`).
