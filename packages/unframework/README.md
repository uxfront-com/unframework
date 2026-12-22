# @uxfront/unframework

Write a component once, get native React, Vue, Svelte, Solid, Angular, Qwik and Astro. This package
is what a `.uf.tsx` file imports: the authoring API and the JSX types (plan §4, ADR-0006, ADR-0017).
The component below is plan §4.1's Counter. The probes type-check it as
[`probes/fixtures/Counter.uf.tsx`](probes/fixtures/Counter.uf.tsx).

```tsx
// Counter.uf.tsx
import { computed, defineEmits, ref } from "@uxfront/unframework";

import "./Counter.css";

export interface CounterProps {
	initial?: number;
	step?: number;
}

export default function Counter({ initial = 0, step = 1 }: CounterProps) {
	const emit = defineEmits<{ change: [value: number] }>();

	const count = ref(initial);
	const doubled = computed(() => count.value * 2);

	function increment() {
		count.value += step;
		emit("change", count.value);
	}

	return (
		<div class="counter">
			<output>{count.value}</output>
			{doubled.value > 10 ? <span>Big</span> : null}
			<button type="button" onClick={increment}>
				+{step}
			</button>
		</div>
	);
}
```

## Entry points

| Import                                 | What it is                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@uxfront/unframework`                 | The authoring API of plan §4.2: `ref`, `computed`, `watch`, `watchEffect`, `onMounted`, `onUnmounted`, `nextTick`, `defineEmits`, `defineModel`, `defineSlots`, `defineExpose`, `defineOptions`, `useTemplateRef`, `useId`, `provide`, `inject`, `defineDirective`, the constant `isDev` (ADR-0117), and their types (`Ref`, `InjectionKey`, `JSX`, `Element`, …). |
| `@uxfront/unframework/config`          | `defineConfig` and the `UnframeworkConfig` type, for a project's `unframework.config.ts` (plan §8.1). Its one import is type-only, so importing it loads no compiler.                                                                                                                                                                                              |
| `@uxfront/unframework/jsx-runtime`     | The `JSX` namespace TypeScript reads for `"jsxImportSource": "@uxfront/unframework"`. Types only.                                                                                                                                                                                                                                                                  |
| `@uxfront/unframework/jsx-dev-runtime` | The same types, for tools that pick the `react-jsxdev` transform.                                                                                                                                                                                                                                                                                                  |
| `@uxfront/unframework/cli`             | `main(argv, io?)`, the command line the bin runs: `@unframework.dev/cli`'s commands, `test` (ADR-0086), `visual` (ADR-0087) and `preview` (ADR-0088, ADR-0111).                                                                                                                                                                                                    |

The package's bin is `unframework` (`build`, `check`, `explain`, `init`, `test`, `visual` and
`preview`). `@unframework.dev/cli`'s README documents the first four.

`test` runs a project's tests on every target, through `@unframework.dev/testing/cli`.
`@unframework.dev/testing` is an optional peer dependency, loaded only when `test` runs, so a project
that never tests installs none of it. `test` exits 2 when it's missing, or when a package it loads as
the command starts is missing, like `vitest`. It lists what to install (`TEST_PACKAGES` and
`TARGET_TEST_PACKAGES` in `src/cli.ts`).

A missing framework or Vite plugin exits 2 too, with a message from `@unframework.dev/testing` that
names its target. `@unframework.dev/testing`'s README documents the command.

`visual` renders a project's examples on every target, through `@unframework.dev/visual/cli`,
another optional peer dependency that loads the same way. When it or a package it loads is
missing, `visual` exits 2 and lists what to install (`VISUAL_PACKAGES`: the visual package and
`TEST_PACKAGES`). `@unframework.dev/visual`'s README documents the command.

`preview` shows every example and component on every target side by side until it's interrupted,
through the same entry's `preview` export, and `preview build` writes the same as a static site.
When it or a package it loads is missing, `preview` exits 2 and lists what to install
(`PREVIEW_PACKAGES`: `VISUAL_PACKAGES` and `vite`).

The package also ships a repair guide for each diagnostic code, `dist/guides/<code>.md`: what the
compiler found, how to repair it and the command that confirms it. A diagnostic prints its path, and
an agent reads it with no web request. The sources are in [`guides/`](guides), and
[`AGENTS.md`](AGENTS.md) says how to write one (ADR-0171).

The root entry's functions are inert stubs. The compiler recognizes them by binding and erases them,
so no `@uxfront/unframework` import survives into any output. Calling one at runtime means the file
wasn't compiled, so each throws ``unframework: `ref` is compile-time only…`` instead of pretending
to work.

`defineConfig` isn't one of the stubs. It's an ordinary function that returns its argument, since
Node runs it when a config loads.

The root entry's signatures are Vue 3.5's, narrowed to one canonical form each (ADR-0007):
`defineModel` needs a name, `defineEmits` takes a map of named tuples, `computed` takes a getter, `useTemplateRef` takes no
key, `provide` and `inject` take an `InjectionKey<T>`. A macro's type parameter defaults to `never`, so
an un-parameterized macro is unusable.

`JSX` isn't a global, so it can't collide with a host app's. Write `import { type JSX } from
"@uxfront/unframework"`, or use the `Element` shorthand (`defineSlots<{ default?(): Element }>()`).

## Type-checking `.uf.tsx`

```jsonc
{
	"compilerOptions": {
		"jsx": "preserve",
		"jsxImportSource": "@uxfront/unframework",
		// tsc never emits a .uf.tsx (the compiler emits per target), and isolatedDeclarations would
		// demand an explicit return type on every exported component (TS9013).
		"declaration": false,
		"isolatedDeclarations": false,
	},
}
```

A stylesheet import (`import "./Counter.css"`) needs nothing more:
`@uxfront/unframework/jsx-runtime` loads an ambient `*.css` module. TypeScript 7's
`noUncheckedSideEffectImports` requires one.

## What the types catch

Stock tsgo with these types is layer 1 of plan §5.6. Props are in the component's signature, so they
are checked for every consumer. Events, models and slots are declared by macros in the body,
where TypeScript can't see them. The types accept every legitimate use of them and leave their
checking to the compiler (layer 2) and the content mapper (layer 3).

The content mapper is still to come. TypeScript 7.1 refuses `.uf.tsx` as a content mapper's
extension, so a separate issue settles the extension before the mapper is built (ADR-0072). Each row
below is pinned by a probe in
[`probes/caught`](probes/caught), with the exact TypeScript error code.

| Where              | Caught                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Elements           | Unknown attributes and tags; wrong value types (`disabled`, `tabindex`, `class`, `popover`, declared `aria-*`), including through a spread; `popover` on an SVG element, and `popovertarget` on anything but a `<button>` or an `<input>` (ADR-0147); unknown CSS properties in `style`; unknown or non-function events and event options; the event object's type (`onClick` gets a `PointerEvent`, `onKeydown` a `KeyboardEvent`, and `onCancel`, `onClose` and `onCommand`, which the package types on every element, an `Event`); children of void elements; `ref` of the wrong element type, or a string; `<component>` without `is`, or with an unknown tag; a slot object on an element; a list's `key` that is not a string or a number (ADR-0036).                                                                                                                                                                                                 |
| Props              | A default that does not fit its member's type (`({ size = 42 }: { size?: "sm" })`): the props are the component's signature (ADR-0034).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| React names        | `className`, `htmlFor`, `onKeyDown`, `onDoubleClick`. The compiler reports them too, as UF3004 (`non-canonical-attribute`), with a fix to `class`, `for`, `onKeydown` and `onDblclick`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Components         | Wrong or missing signature props, including literal unions; an attribute that falls through with a value no element takes (`disabled={{}}`, `popover="hint"`), while a declared prop keeps its own type over an attribute's (ADR-0118); a non-function `on*` handler; a slot object mixed with other children; a slot function returning something that is not a child; a string `ref`; a component returning anything but JSX or `null`, or an async one resolving to anything else, while an async component that resolves to JSX is a tag like any other (ADR-0101, [`probes/allowed/async-components.uf.tsx`](probes/allowed/async-components.uf.tsx)). An explicit `onX` prop keeps its declared payload type. A generic component's props, checked against the `T` they infer, its constraint, or an explicit type argument (ADR-0068). Props types imported from another module: a missing member of an `extends` chain, a literal union (ADR-0067). |
| Authoring API      | Unknown emit names, wrong or extra payloads, a payload that is not a tuple, using `emit`'s result; un-parameterized or call-signature `defineEmits`; `defineModel()` without a name, a wrong model value or default, a model without `default` or `required` read as always set; writing a computed, a writable computed; wrong slot props, undeclared slots; unknown or mistyped `defineOptions`; a non-object `defineExpose`; wrong `provide` values, string keys, an unchecked `inject`; a watched value of the wrong type, `previous` with `immediate`, watching a plain value; a keyed `useTemplateRef`, a template ref read without a null check; `JSX` used as a global; a `<Teleport>` whose `to` is not a string (ADR-0098); a `<Transition>` whose `name` is not a string (ADR-0100).                                                                                                                                                             |
| Composables        | A wrong argument, a value for a getter parameter, an unknown returned member, an extra argument to a returned function, writing a returned computed (ADR-0069).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Configuration      | A target name `defineConfig` does not know, a `vite` config that isn't a function, a plugin without a name, and `liveFonts` that isn't a list of names (ADR-0104, ADR-0105).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Outside the subset | `reactive`, `toRefs`, a setup that returns a render function, `<component is>` over an open set of strings (plan §4.6).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

## What they deliberately do not catch

Each of these is pinned as clean code in [`probes/allowed/blind-spots.uf.tsx`](probes/allowed/blind-spots.uf.tsx)
(and [`framework-import.uf.tsx`](probes/allowed/framework-import.uf.tsx),
[`generic-components.uf.tsx`](probes/allowed/generic-components.uf.tsx) and
[`composables.uf.tsx`](probes/allowed/composables.uf.tsx)), with the layer that catches it. If a
change starts catching one, the suite fails: move the probe to `caught/` and update both tables.

The compiler's checks land with their features (plan §9). Props and static JSX (M1), and the
setup, listeners and template refs (M2), have their own codes (UF2001 to UF3034, many with a fix).
The compiler rejects the constructs of later milestones as not supported yet (UF1002).

| Not caught by the types                                                                                                                                                                                          | Caught by                                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Event payload types on components                                                                                                                                                                                | the content mapper (layer 3), the type-checked outputs (layer 4)      |
| Unknown or misspelled events; children for a component without a default slot; undeclared slot keys                                                                                                              | the compiler (UF3036, UF3038)                                         |
| Model names and model types (`v-model:opne`, `v-model:open={42}`); slot-prop typos                                                                                                                               | the compiler (names, UF3037), the content mapper (types)              |
| Misspelled hyphenated names (`aria-hiddenn`, `v-modl`, `v-model_trimm`): TypeScript never checks an undeclared hyphenated JSX attribute                                                                          | the compiler                                                          |
| `v-model` on an element without a value, or on a non-assignable expression                                                                                                                                       | the compiler                                                          |
| Values outside the upstream's open string unions (`type`, `autocomplete`)                                                                                                                                        | nothing, by design: the upstream declares them open                   |
| JSX outside the returned tree (in a variable, from a helper); early or conditional returns                                                                                                                       | the compiler (UF3012, UF2012)                                         |
| In-place mutation (`list.value.push(x)`, `form.value.name = x`)                                                                                                                                                  | the compiler (UF2004), with a fix (ADR-0008)                          |
| A macro or reactive API inside a condition or a nested function                                                                                                                                                  | the compiler (UF2005)                                                 |
| Non-deterministic rendering (`Math.random()`, `toLocaleString()`)                                                                                                                                                | the compiler, UF3019 (plan §4.5)                                      |
| A number on a CSS length (`marginTop: 2`), a kebab-case style key, a boolean on a `data-*` attribute, SVG's `xlinkHref`                                                                                          | the compiler (UF3018, UF3004), with a fix for the key and `xlinkHref` |
| `innerHTML`, which renders its markup unescaped; `{true}`, a BigInt or an array as a child                                                                                                                       | the compiler (a UF3051 warning, UF3016, UF3012)                       |
| A list without a `key`, a `key` outside a list, a fragment as a list's item                                                                                                                                      | the compiler (UF3013, UF3014, UF3015), with a fix for the first two   |
| `??` on a value that is never nullish; sorting a prop in place (`items.sort()`)                                                                                                                                  | the compiler (UF3023, UF3021), with fixes                             |
| A conditional root (`return show ? <p /> : null`)                                                                                                                                                                | the compiler (UF1102), with a fix that wraps it in a fragment         |
| A stylesheet that is missing, owned by another component, or imported as a CSS module                                                                                                                            | the compiler (plan §4.4)                                              |
| An import from `react`, `vue` or another framework, when it is installed                                                                                                                                         | the compiler (plan §4.6)                                              |
| Explicit type arguments on a generic component (`<Select<User> …>`): the props infer `T`                                                                                                                         | the compiler (UF6006)                                                 |
| Writing a ref a composable returns (`on.value = false`)                                                                                                                                                          | the compiler (UF2036)                                                 |
| An attribute or a DOM listener that falls through to a root that does not take it (`placeholder` on a component whose root is a `<button>`)                                                                      | the compiler (UF3035, UF3045)                                         |
| A name a component does not declare, which may pass on to its root component's own declaration (ADR-0130): a misspelled prop (`intial`), a listener in Svelte's casing (`onchange`), a prop an `Omit` leaves out | the compiler (UF3035), the content mapper (types)                     |

An attribute a component doesn't declare falls through to its root element (ADR-0118). Layer 1
types it as the elements that have it take it, so `<Counter id="x" type="button" />` is clean. The
compiler checks it against the component's root (UF3035). Any other name type-checks too: where
the component's root is another component, a prop that component declares passes on to it
(ADR-0130), and only the compiler and the content mapper can see that root.

## The vendored JSX types

The intrinsic elements come from `@vue/runtime-dom` (HTML attribute names, Vue's event names),
pinned exactly in `devDependencies`. [`src/vendor/vue-jsx.d.ts`](src/vendor/vue-jsx.d.ts) is a verbatim
copy of the JSX region of its `dist/runtime-dom.d.ts`, below a generated header that records the
version, the line range, two sha256 sums and the MIT notice. Only
[`src/jsx-upstream.ts`](src/jsx-upstream.ts), the owned alias, imports it: replacing the upstream is a
change to that one file. [`src/jsx-runtime.ts`](src/jsx-runtime.ts) adds what Vue's types lack: event
options, the popover attributes (ADR-0147), `children` typing, void elements, `v-model`, typed
template refs, `<component is>` and the layer-1 component surface.

To move to a new upstream:

1. Bump the exact `@vue/runtime-dom` version and install.
2. `pnpm --filter @uxfront/unframework vendor:jsx`, and read the diff. The script refuses a version
   that isn't pinned exactly, and an upstream whose JSX region changed shape.
3. `pnpm --filter @uxfront/unframework test`. The tests fail while the copy is stale, and the probes show
   exactly what the new types catch differently.

The repo's formatter and linter skip the vendored file (the root `oxfmt.config.ts` and
`oxlint.config.ts`), so the drift check can compare it byte for byte.

## The probes

[`probes/`](probes) is a type-checked tree with the authoring settings: `fixtures/` (components the
probes use, and the types and composables they import), `caught/` (one `@ts-expect-error TSxxxx
why` per mistake) and `allowed/` (legitimate code and the blind spots, which must check clean).
`pnpm --filter @uxfront/unframework test` runs [`scripts/run-probes.ts`](scripts/run-probes.ts) over it in
three steps:

1. **Layout:** every directive in `caught/` names its code, each file there pins at least one, and
   nothing else holds a directive or a `@ts-ignore`.
2. **Gate:** `tsc` exits 0. A mistake that stops being caught is an unused directive (TS2578). Any
   error in `allowed/` or `fixtures/` is a false error.
3. **Pin:** a copy with every directive disabled must report exactly one error on each directive's
   next line, with the named code, and nothing on any other line. A directive hides every error on
   its line from the gate, so this is what catches a second error beside a pinned one.

Another test compiles `allowed/blind-spots.uf.tsx` with its fixtures. It checks that each
component-API blind spot the compiler catches reports the code its comment names: UF3036 for the
unknown event, UF3038 for the unexpected children and the undeclared slot key, and UF3037 for the
unknown model.

The tests also run the suite against the built package, so the published types pin exactly what the
sources do. To check another TypeScript (a nightly, say): `pnpm --filter @uxfront/unframework probes
--tsc=<path to its tsc>`.

To add a probe, write the mistake in `caught/` under a directive with a guessed code, run the suite,
and correct the code from the report: the pin names the code TypeScript actually gives.
