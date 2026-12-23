# Test toolchains

One package per target: the checker, the tsconfig and the lint configurations that the toolchain
projects (L3, L4, L5) run over every case's golden output (ADR-0022, ADR-0028, ADR-0042).
TypeScript 6 lives only in the Vue, Svelte, Astro and Angular packages and in `qwik-eslint`. Vue's
outputs type-check on TypeScript 7.1, installed beside it as `@typescript/native`, through Vue's
`@vue/content-mapper` (ADR-0174).

The checkers of React, Solid, Qwik, Svelte and Astro run on TypeScript 7.1.2. Svelte's and Astro's
packages hold it as `@typescript/native`, since their `typescript` is the TypeScript 6 their lint
needs. `tsc` reads `.svelte` files through `@sveltejs/ts-content-mapper` and `.astro` files through
`@astrojs/ts-content-mapper`, which each `tsconfig.json` names and only `--runExternalCode` runs
(ADR-0173). `svelte-check` and `astro check`, which users run, stay installed for the two
`*-agrees` tests in `packages/target-svelte` and `packages/target-astro`. The Angular checker runs
on TypeScript 6.

## Consumer fixtures (L4)

L4 also checks that each output's public types stop a consumer that misuses them (plan §7.2,
ADR-0059). The fixtures are hand-written in each target's own language, one directory per case:

```
tests/toolchains/<target>/consumers/<area>/<case>/<Fixture>.<ext>
```

A fixture imports the case's golden output by its relative path,
`../../../../../integration/cases/<area>/<case>/__output__/<target>/<File>`, and uses it as a
consumer would. Each case with fixtures has, per target, one correct consumer, which must check
clean, and one fixture per misuse: a prop, an event, a model or a slot.

A misuse carries a directive on the line before it, a line comment in code and an HTML comment in
markup (an Angular template's included):

```tsx
// @uf-expect TS2322 FileRow.prop:path
return <FileRow path={42} size={12} />;
```

```vue
<!-- @uf-expect TS2322 FileRow.event:open -->
<FileRow path="notes.txt" :size="12" @open="(index: number) => index + 1" />
```

The directive names the checker's code and the declaration the misuse breaks, as
`<Component>.<prop|event|model|slot>:<name>`. The toolchain projects judge each fixture with the
case's L4 cell (`harness/consumers.ts`):

- every directive must be met by a diagnostic with its code on the next line;
- any other diagnostic fails, in a correct consumer too;
- a directive's declaration must exist in the case's IR (`__output__/ir*.json`).

A failure names the declaration's `.uf.tsx` line from its IR span, until source maps (M6, L14):

```
tests/toolchains/vue/consumers/events/emit-payloads/MisuseProp.vue:7: expected TS2322 for FileRow.prop:path (FileRow.uf.tsx:9), got none
```

A target that cannot check a kind declares it in `CONSUMER_GAPS`, with its reason. A directive of
that kind fails, so a gap is never filled with a weaker check. Astro has no events, so it has no
event fixtures.

The `L4-consumer` canary types every output's props and events `any`, where each checker reads
them, and every directive must then go unmet (`pnpm test:canaries L4-consumer`).

**Notes per checker.**

- Nothing resolves React, Solid, Qwik or Vue from this directory, where the fixtures sit. Those
  four tsconfigs map the framework with `paths` to `tests/integration`'s copy, the one the outputs
  resolve. Without it, Vue's checker checks a handler passed by name (`@open="open"`) against nothing.
- `solid2` holds Solid 2 itself, which `tests/integration` doesn't: it is the only place Solid 2
  is installed for the corpus, and every solid2 layer resolves Solid from here (ADR-0102). Its
  tsconfig maps `solid-js` and `@solidjs/web` with `paths` to its own copy, for the outputs and the
  fixtures alike, and names `@solidjs/web`'s JSX runtime's types, which `paths` would otherwise
  look for past the package's `exports`.
- Vue's mapper reports a prop that a component's root component requires where the component is used,
  not inside it. So a misuse fixture puts the component it misuses inside an element. vue-tsc reports
  it inside, and `packages/target-vue/test/vue-tsc-agrees.test.ts` runs it over every output and
  fixture. The two checkers read `dataAttributes` from their own options in `vue/tsconfig.json`:
  change both together.
- Angular reports a mistyped handler argument as TS2345, not TS2322.
