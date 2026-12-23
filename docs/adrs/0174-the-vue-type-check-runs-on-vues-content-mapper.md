# ADR-0174: The Vue type check runs on Vue's content mapper

- **Status:** Accepted
- **Date:** 2026-12-23
- **Plan:** §5.5, §7.2 (L4), R8, Appendix C; P2; ADR-0059, ADR-0107, ADR-0118; amends ADR-0022 (Vue's
  checker)

## Context

ADR-0022 keeps the Vue, Svelte, Astro and Angular checkers on TypeScript 6 until each ecosystem
moves. TypeScript 7.1 adds content mappers: a program that `tsc` starts, which turns another file
format into TypeScript. Vue's version 4 tools have no `vue-tsc`. Its place goes to
`@vue/content-mapper`, which TypeScript's own `tsc` runs. It's an alpha.

It differs from `vue-tsc` 3.3.14 on this corpus in two ways:

- It types what clearing a number field writes, `""`, so it rejects a number input bound to a
  `ref<number>`. Seven cases declared their model that way.
- A prop that a component's root component requires is reported where the component is used, not
  inside it. One misuse fixture was such a wrapper.

## Decision

- **L4 for Vue runs `tsc --runExternalCode` on TypeScript 7.1,** with `@vue/content-mapper` named in
  the `contentMappers` of `tests/toolchains/vue/tsconfig.json`.
- **TypeScript 7.1 installs there as `@typescript/native`,** an alias of `typescript`, since
  `typescript` is the TypeScript 6 that typescript-eslint and `vue-tsc` load. The two pins move
  together.
- **The mapper is pinned exactly.** npm's `latest` tag points at an older alpha.
- **`vue-tsc` stays as a test.** Vue users run it today, so
  `packages/target-vue/test/vue-tsc-agrees.test.ts` runs it over every output and misuse fixture. It
  has to accept each output, and to report an error on each line a directive expects. The error's code
  may differ.
- **`dataAttributes` is written twice,** in the mapper's options and in `vueCompilerOptions`, because
  each checker reads only its own.
- **A number field's model is declared `number | string`** in the seven cases, and the code that
  calculates with it wraps it in `Number()`. The fixture puts its component inside a `<main>`.
- **Package mode doesn't change.** It still writes declarations with the project's `vue-tsc`
  (ADR-0082).

## Consequences

**Positive:**

- The check takes about a third of the time over the same files (Evidence).
- The outputs pass the checker Vue users will move to, and the one they run today.
- A check that can't start fails: `test/typecheck.test.ts` covers a missing mapper, one that crashes
  and a run without the flag (P2).

**Negative:**

- The mapper is an alpha, so a new version can change a message, a code or an option. Each bump runs
  the whole corpus.
- Inside an output that only wraps a component, the mapper alone misses a prop that component
  requires. `vue-tsc-agrees.test.ts` catches it, so removing `vue-tsc` would lose that.
- A project that calls `@unframework.dev/target-vue/toolchain`'s `typecheck` has to install
  `@typescript/native` and `@vue/content-mapper`, and name the mapper in its tsconfig.

**Open:**

- The move to a stable `@vue/content-mapper`, once there is one.
- When a root depends on a condition, the mapper reports the missing prop nowhere
  (vuejs/language-tools#6527).

## Alternatives considered

- **Vize's content mapper.** Version 0.928.0 didn't report 9 of the corpus's 78 misuses, and rejected
  one correct output.
- **Staying on `vue-tsc` alone.** It works, but it needs TypeScript 6 and has no version 4 to move to.
- **Skipping the number-input error in the seven cases.** It weakens a check, and the declared type
  was wrong.
- **Taking `tsc` from the repository's root.** A toolchain's checker comes from its own directory
  (ADR-0022), so a project can bring its own.

## Evidence

On 23 December 2026, on macOS, with `vue-tsc` 3.3.14 on TypeScript 6.0.3 and
`@vue/content-mapper` 4.0.0-alpha.16 on TypeScript 7.1.2:

- **Time,** over the same 687 files (every Vue output, the fixtures and three declaration files), as
  the median of 5 runs after a warm-up: 3725 ms for `vue-tsc` and 1082 ms for the mapper. The machine
  was running other work. In three busier rounds, the mapper took 31% to 38% of `vue-tsc`'s time.
- **Agreement:** `test/vue-tsc-agrees.test.ts` finds no error on an output, and an error on each of
  the 78 expected lines. `fallthrough/rest/MisuseProp.vue` is TS2561 in `vue-tsc` and TS2345 in the
  mapper.
- **The wrapper:** an output whose whole template was `<Field lable="Name" />` passed the mapper, and
  failed `test/vue-tsc-agrees.test.ts`.
- **A check that can't start:** TS18075 for a missing mapper, TS18099 for one that crashes and
  TS18068 without `--runExternalCode`. A mapper that sets `dynamicConfig`, as Vue's does, reports a
  crash as TS18069 on each file instead.
