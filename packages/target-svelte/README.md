# @unframework.dev/target-svelte

The Svelte 5 target of the Unframework compiler: runes-mode components. Every component
declares `<svelte:options runes={true} preserveWhitespace={false} />`, so one without runes never
compiles in legacy mode and the markup's layout holds whatever the consumer's whitespace option.

A component is that line, a module script when it exports a type or declares injection keys, an
instance script when it takes props or has a setup, and its markup (plan §6):

```svelte
<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" module>
  export interface BadgeProps {
    label: string;
    tone?: "info" | "warn";
  }
</script>

<script lang="ts">
  let { label, tone = "info" }: BadgeProps = $props();
</script>

<p class={["badge", `badge-${tone}`]}>{label}</p>
```

- **Props** (ADR-0034). The script copies the type declarations the props reach, as written
  (exported where the source exports them). It reads the props with `$props()`: a destructured
  pattern in source order with the defaults as written, or the source's props object
  (`let props: CardProps = $props()`, read as `props.title`). A destructured prop that no
  expression reads is left out.

  A component that reads none declares `let _props: P` (an empty pattern is `no-empty-pattern`,
  and the `_` keeps `no-unused-vars` off an object nothing reads), as does the object form (`_`
  and its name).

  A props object whose name Svelte reserves (`$`-prefixed) is named `props`.
  Script lines are indented, except for lines inside a multi-line literal. The target finds those
  by parsing the code. `</script` in copied code is written `<\/script`, as a guard: the analyzer
  rejects it.

- **Types** (ADR-0067, ADR-0068). The types a component reads from another file are imported by
  name, under the source's names. A `.ts` module's or a package's are imported from the specifier
  as written, `import type { Tone } from "./types"`. A child's are imported from its output,
  beside the child, `import Field, { type FieldProps } from "./Field.svelte"`. The output of the
  module's main component also writes the module's type exports: an exported type no component
  reaches, and a re-export, `export type { Tone } from "./types"`.

  An output that exports a type declares the types it copies and imports in
  `<script lang="ts" module>`, so a consumer imports them from the component's file:
  `import type { BadgeProps } from "./Badge.svelte"`. The instance script reads the module
  script. A generic component writes its type parameters in the instance script's `generics`,
  `<script lang="ts" generics="T extends string">`.

  An attribute can't hold its own quote, so every string literal in them is double-quoted and a
  template literal stays in backticks. A `'` inside either is written `\u0027`, the same type,
  and the attribute is single-quoted where the text holds a `"`:
  `generics='T extends "don\u0027t" | "b"'`. A scoped slot's props that name a type parameter are
  `Snippet<[{ item: T }]>`. Both cells are native.

- **Shared modules** (ADR-0070). A value the component reads of a `.ts` module is imported as the
  source imports it, `import { sizes } from "./tokens"`, from the copy beside the outputs. The
  module's constants it reads, and those they read, are declared as written, with the types they
  name. They go at the top of the instance script, before `$props()`: `const GAP = sizes.sm * 2;`.

  An output that exports a type or declares the module's injection keys has a
  `<script lang="ts" module>`. It declares them there instead, with the imports of the values they
  read, since a type there may query one (`keyof typeof SIZES`). A type a constant names keeps its
  `export`, unless another component's output declares it. The main output then re-exports it
  from there, and declares it too where its own constant names it.

  A module name that a top-level setup binding shadows is declared under another name, `label_1`.
  Every module text that reads it, a constant, a copied type or an exported one, reads it there.

  A fill's snippet hides a name only from the markup between the child's tags. So a module value
  it would hide keeps its name, and every `typeof` reads that name. The component reads it
  through an alias, `const label_1 = label;` (`src/modules.ts`).

- **Composables** (ADR-0069). A `.uf.ts` module's composable is a separate module,
  `useToggle.svelte.ts`, and vite-plugin-svelte compiles its runes. It holds the source's exported
  function, with its parameters and type parameters as written and its setup lowered as a
  component's is (below). It returns an object with a getter for each ref and computed value it
  returns, and its functions and constants as they are, since a destructured rune would hold its
  value once: `return { get on() { return on; }, toggle };`. The module imports every type its
  parameters, setup and functions name, and declares the module's types and constants it reads.

  A caller imports it as `import { useToggle } from "./useToggle.svelte"`. svelte-check, `tsc` and
  the unplugin resolve that to the module. It keeps the object, `const toggle = useToggle(false)`,
  and reads each destructured name through it, `toggle.on` and `toggle.toggle()`, in the script
  and the markup alike. The object takes the name of the one member the call renames
  (`const wide = useMediaQuery(…)` for `{ matches: wide }`), or else the composable's exported
  name without `use` (`toggle`, for `useToggle` imported under any alias).

  That name may be one of the destructured members. Those vanish from the output: UF3024 keeps
  every parameter and local off them. It gives way to the next free name, `toggle_1`, where the
  setup takes it otherwise, a fill's snippet would hide it, or it's a reserved word (`switch_1`
  for `useSwitch`).

  A getter and a callback are passed as written. Both cells, `composables` and
  `composable-effect-order`, are native: the composable's effects and hooks run where its call
  sits.

- **Setup** (ADR-0045 to ADR-0049), in source order after `$props()`, with what it imports from
  `svelte` and `svelte/events` (each name claimed beside the source's):

  | Source                                                    | Svelte                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
  | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `const count = ref(0)`                                    | `let count = $state(0)`; `$state.raw(…)` for anything not known to be a primitive (`isPrimitiveState` from `@unframework.dev/codegen`): state is replaced whole (ADR-0008), and a raw value is the source's own object                                                                                                                                                                                                                                                                                                                                                                                                                            |
  | `count.value`, `count.value += 1`                         | `count`, `count += 1`, in the script and the markup alike                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
  | a setup value reading a prop, a state or a computed value | wrapped in `untrack(() => …)`, the snapshot `state_referenced_locally` asks for                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
  | `computed(() => e)`                                       | `$derived(e)`; `$derived.by(() => {…})` for a block getter                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
  | `useTemplateRef<T>()`, `ref={el}`                         | `let el: T \| null = null` and `bind:this={el}`, which sets `null` when the element goes; `$state<T \| null>(null)` when a condition renders the element                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
  | `useId()`                                                 | `const uid = $props.id();` once, then `` `uf-id-${uid}-0` ``, `` `uf-id-${uid}-1` ``, …: every id has a suffix, so `${id}-${n}` of one never spells another                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
  | `const`, `let`, `function`                                | as written                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
  | `watch(source, cb, options)`                              | `$effect.pre` (or `$effect` for `flush: "post"`) that reads the sources, calls back in `untrack` only when one changed by `Object.is`, with the previous value it recorded; a getter through a `$derived`; `onCleanup` runs before the next call and, through `onMount`, at unmount; an array source's values are the mutable tuple Vue hands the callback (`[typeof a, typeof b]`), never `as const`; the previous value starts as the sources' own, read in a function (`untrack((): [typeof a, typeof b] => [a, b])`), since a type query at the top of the script reads a state as its initial value narrows it (`false` for `$state(false)`) |
  | `watchEffect(fn)`                                         | `$effect`, its `onCleanup` the function it returns; an async body runs as an async function the effect starts, `$effect(() => { void (async () => {…})(); })`, so the part before its first `await` is tracked                                                                                                                                                                                                                                                                                                                                                                                                                                    |
  | `onMounted(fn)`, `onUnmounted(fn)`                        | `onMount(() => {…})`, `onMount(() => () => {…})`: browser only, never `onDestroy`; an `onUnmounted` declared before a watcher or a `watchEffect` with a cleanup comes after the last of them, so every cleanup runs before it, as on Vue (Svelte tears effects down in creation order)                                                                                                                                                                                                                                                                                                                                                            |
  | `nextTick()`                                              | `tick()`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
  | `if (isDev) { … }`                                        | `if (process.env.NODE_ENV !== "production") { … }`, in `untrack` at the top level where it reads a prop or state (ADR-0117)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
  | `defineEmits`, `emit("change", v)`                        | a callback prop `onchange` (the name in lower case) in `type Props = <props type> & { onchange?: (value: number) => void }`, destructured where called: `onchange?.(v)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
  | `const { on, toggle } = useToggle(false)`                 | `const toggle = useToggle(false)`, each name read through the object: `toggle.on`, `toggle.toggle()`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

- **Listeners** (ADR-0047). `onclick={…}` and `onclickcapture={…}`, the handler a setup function's
  name or an arrow. Svelte has no attribute for `once` or `passive`, for the events
  `svelte/elements` doesn't type (`animationcancel`, `command`, `securitypolicyviolation`), nor
  for a non-passive `touchstart`/`touchmove` (its attribute listens passively). Those listen
  through `on` from `svelte/events` in an attachment, with `addEventListener`'s options
  (`{@attach (node) => on(node, "wheel", zoom, { passive: true })}`). So does every bubbling
  listener of an event another listener of the element listens to that way, and that keeps
  their order.

  A `once` listener's handler goes through `once`, a shared wrapper whose guard is set when the
  handler first runs (`{@attach (node) => on(node, "click", once(save))}`), never
  `{ once: true }`. `on` runs the handlers Svelte delegated below its element inside its
  listener, so the option would be used up by an event one of them stopped.

  A handler's event parameter annotated with lib.dom's interface where Svelte hands another
  (`InputEvent` on `oninput`, which gives an `Event`) takes the nearest interface both extend.
  One annotated with a union (`MouseEvent | KeyboardEvent`) keeps it where each event it receives
  extends a member. It takes the nearest interface they all extend where one doesn't
  (`src/handlers.ts`, `src/events.ts`).

  Every capability is native except `event-once`, emulated by `once`, and `style-binding`,
  emulated by `styleText`. That helper writes a style bound to an object as a declaration list
  (ADR-0065).

  The native ones include `event-capture`, `event-passive`, `event-semantics`,
  `use-id` and `next-tick`. Of composition's cells, `fallthrough` (`mergeStyle`),
  `model-modifiers` (`modelText`) and `reactive-context` (`refObject`) are emulated, and the
  others are native. Of styling's, `child-root-scope` (`scopeAttributes`) is emulated.

  These helpers are separate modules in the tree's `_unframework/` (ADR-0121). They go through
  `EmitContext.helper`, and `src/shared.ts` prints them: `once.ts`, `mergeStyle.ts`,
  `styleText.ts`, `scopeAttributes.ts`, `teleport.ts`, `transition.ts` and
  `modelText.svelte.ts`, a runes module, since it calls `$effect`. Each imports Svelte by its own
  names, so its text depends only on the helper.

  The instance script imports each without `.ts`, as in
  `import { once } from "./_unframework/once"`. It imports `modelText` as
  `./_unframework/modelText.svelte`. `refObject` and `restAttributes` stay inline, after the
  setup, and so does every helper of a context without `helper`.

- `directive` is native (ADR-0099): an attachment, `{@attach vFocusTrap(() => open)}`. Its
  factory, `vFocusTrap.svelte.ts` for a `.uf.ts` module's, runs `mounted` untracked, an `$effect`
  for `updated` and its teardown for `unmounted`. In a branch, the value is a `{@const}` the
  branch declares. The getter reads it, so it keeps the branch's narrowing.
- `transition` is emulated (ADR-0100): each element of a `<Transition>`'s conditional takes an
  `in:enter` and an `out:leave`, imported from the shared `transition.ts`. That module's functions
  return a deferred config that Svelte calls for every run: it stops what the element's other
  phase still runs, runs Vue's classes and gives Svelte the element's duration. The classes go at
  `introend` and `outroend`. With `appear`, `in:` is global, so the enter runs as the element
  first mounts too.
- `teleport` is emulated (ADR-0098): the element renders once the component has mounted, in a
  separate `{#if}`. An attachment, `teleport`, moves it into `to`, gives back the focus the move
  took and removes it on teardown.
- `async-setup` is native (ADR-0101): each `const user = await loadUser(id)` is a top-level
  `await` in the instance script, `const user = await untrack(() => loadUser(id));`. That
  compiles under Svelte's `experimental.async` compiler option, set by the host.

  What Svelte needs during the component's synchronous start moves above the awaits, in source
  order. Template refs and the `onMount` of `mounted` hooks move, so a hook reads the ref
  `bind:this` has set. Each `provide` whose value reads only props, module values and globals
  moves too, since `setContext` after an await throws. A `provide` that reads an awaited value or a
  later item is UF1002, and the component emits nothing.

- **Composition** (ADR-0053 to ADR-0055), with what it imports beside `svelte`:

  | Source                                              | Svelte                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
  | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `import Field from "./Field.uf.tsx"`, `<Field />`   | `import Field from "./Field.svelte"`, each child a sibling file's default export; a component that renders itself imports its own file, as Svelte 5 writes recursion                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
  | `label="Name"`, `tone={tone.value}`, `onClear={f}`  | `label="Name"`, `{tone}`, `onclear={f}`: the child's callback prop                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
  | `defineSlots<{ default?(); item?(p: P) }>()`        | `children?: Snippet` and `item?: Snippet<[P]>` in the props type, destructured where the component reads them (`item: itemSnippet` where a source name such as a list's `item` would be captured)                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
  | `{slots.item?.({ item })}`, `?? fallback`, presence | `{@render item?.({ item })}`, `{#if item}{@render item()}{:else}…{/if}`, `item`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
  | a fill, a scoped fill, a forwarded slot             | the default slot's content between the tags; `{#snippet title()}…{/snippet}`, `{#snippet item({ item })}…{/snippet}`; `{title}`, the parent's own snippet, absent where the parent got none; a parent binding named like a slot it fills takes a name of its own (`header: header_1`), as the snippet would hide it                                                                                                                                                                                                                                                                                                                                   |
  | `defineModel<number>("value", { default: 0 })`      | `value = $bindable(0)`, `value?: number`; a parent binds it with `bind:value={count}`, and an unbound one is local                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
  | `v-model` on a control                              | `bind:value` (a text field, a `<textarea>`, a `<select>`), `bind:checked` (a checkbox), `bind:group` (checkboxes into an array, radios); a number or range input and a modifier through the shared `modelText` attachment, Vue's `vModelText`, with `value={untrack(() => x)}` for the server's and the first render's value                                                                                                                                                                                                                                                                                                                          |
  | fallthrough `class` and `style`                     | `class?: ClassValue` and `style?: string` props of a component whose root is one element, one `<component is>` over tags (ADR-0119) or one component, merged into it: `class={["tag", className]}`, and `{style}` alone or `style={mergeStyle({ padding: "2px" }, style)}` beside a style of the root's own, where the shared `mergeStyle` drops the root's declaration of a property the consumer sets to a nullish value (written `color: `) and passes the empty declaration on, as an object merge does; passed on to a root component; with `inheritAttrs: false`, merged into the element that spreads the props' rest, and else none           |
  | fallthrough attributes and DOM listeners            | the props' rest, `...attributes`, spread last on the root, `{...attributes}`, so the consumer's attribute wins (ADR-0118); the props type declares the root element's attributes from `svelte/elements` but for the component's own names, `Omit<HTMLButtonAttributes, "title" \| "class" \| "style" \| "ref"> & {…}`, so a parent's `id`, `aria-*` and `onclick` type-check; every declared prop is bound apart from the rest, `_count` where nothing reads it; a listener of the root's own calls the consumer's after its own code, `onclick={(event) => { onpick?.(label); onclick?.(event); }}`; a parent writes them as an element's attributes |
  | `{ label, ...rest }`, `<input {...rest} />`         | with `inheritAttrs: false`, the props' rest, `...rest`, spread last on that element, which merges the consumer's class and style as a root does; on an element other than the root, the root keeps the styled parents' scope attributes, `{...scopeAttributes(rest)}`, and the element spreads the others, `{...restAttributes(rest)}`                                                                                                                                                                                                                                                                                                                |
  | `{ label, ...rest }`, `<Control {...rest} />`       | the props' rest on a child component (ADR-0136): the root merges the consumer's `class` and `style`, and the child takes the rest, `{...restAttributes(rest)}`, with `bind:ref` for the consumer's `ref`                                                                                                                                                                                                                                                                                                                                                                                                                                              |
  | `defineExpose({ focus })`, `ref={field}`            | `export function focus`, `bind:this={field}`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
  | `ref={field}` on a child that exposes nothing       | the child's `ref = $bindable(null)` prop, `ref?: HTMLElementTagNameMap["input"] \| null`, which its root binds, `bind:this={ref}`, or `bind:ref={ref}` on a root component, and a root's own ref beside it through a function binding that sets both; the parent binds it, `bind:ref={field}`, to a `$state` ref (ADR-0118)                                                                                                                                                                                                                                                                                                                           |
  | `InjectionKey`, `provide`, `inject(Key, fallback)`  | `export const Key = Symbol("…") as symbol & { readonly __value: T }` in the `<script lang="ts" module>` of the module's main component, with the types it copies; `setContext(Key, value)`; `hasContext(Key) ? getContext<(typeof Key)["__value"]>(Key) : fallback`, a consumer importing only the key; a provided ref as the inline `refObject(() => count)`, whose `value` reads it                                                                                                                                                                                                                                                                 |
  | `<component is={…}>`                                | `<svelte:element this={…}>` over tags; over components, `const Component = $derived(…)` and `<Component />`, or, where the condition reads a list's item or a fill's parameter, `{#if …}<Chip />{:else}<Card />{/if}` where it sits                                                                                                                                                                                                                                                                                                                                                                                                                   |

- **Styles** (ADR-0063). A component with a stylesheet imports the sheet `compile()` scoped,
  `import "./Card.uf.tsx.css";`, after its other imports. Svelte's own `<style>` is never used,
  since it drops the selectors it can't match. Every element of its markup carries
  `data-uf-<id>=""`.

  A child's tag takes the parent's attribute in an object spread,
  `<Button {...{ "data-uf-a33d603f": "" }} />`, since svelte-check rejects a prop the child
  doesn't declare. The child's root spreads the `data-uf-*` props of its styled parents. On a
  root element or component, it spreads them with the props' rest, `{...attributes}`. Elsewhere
  they're picked out of `$props()` by a shared helper, `{...scopeAttributes(attributes)}`
  (`child-root-scope`, emulated), on each node Vue's fallthrough reaches.

  The imports of sibling outputs are sorted by specifier, as the other targets sort theirs, so the
  children's sheets load, and cascade, in Vue's order. Content filled into a child whose sheet
  uses `:slotted()`, a snippet's included, carries the child's `-s`, and the fill of a
  `<component is>` that of each candidate.

- **Markup** (`svelteDialect` in `@unframework.dev/codegen`). `{expr}`, `{#if}{:else if}{:else}{/if}`,
  `{#each source as item, index (key)}…{/each}` (the index only when an expression reads it),
  `name={expr}`, and Svelte's shorthands where the value is the variable of the same name
  (`{href}`, `style:color`).

  An attribute Svelte's element types declare on other elements only (`autocorrect` outside
  `<input>`) is an object spread, `{...{ autocorrect: "off" }}`, and svelte-check doesn't reject
  that. So is a bound `value` on an `<li>`, a `<meter>`, a `<data>`, a `<button>` or an `<input>`
  (`{...{ value: score }}`). Svelte's `set_value` writes nothing while the element's own `value`
  holds the bound one (0, "", "on"), where the spread assigns it on every render.

  Beside `bind:group` it stays `value={…}`: Svelte's client assigns it there on every render, and
  its server checks the input only through it. Svelte writes "0" for one that becomes nullish on
  a rerender (test/assigned-values.browser.test.ts pins it), so the analyzer reports a value that
  may be nullish there (UF1002).

  A class is one `class={…}` (clsx): a lone value, the toggles' object, or an array of static
  names, toggles and values. It's never `class:` directives. Those remove a token a value
  produces (ADR-0038).

  A style is a static `style="…"` when every declaration is static. Otherwise it's one `style:`
  directive per declaration in source order: `style={{…}}` renders `[object Object]`. A spread is
  written out key by key, its `class` merged into the element's class (ADR-0039).

  Whitespace that Svelte would trim or condense is a string-literal mustache (`{" "}`). Siblings
  break lines inside tags (`</li\n><li>`) or after a block's closing, as Svelte keeps whitespace
  between them.

  Svelte's server renders a `style:` directive, and every attribute of an `<option>` or of an
  element with a spread, through its runtime. That runtime escapes static text twice and folds a
  style's whitespace where its client doesn't. So a static value there holding `&`, `<` or `"`,
  and a style holding a tab, a line break or a run of spaces, is a string-literal mustache too
  (`style:font-family={"\"A\", serif"}`).

Its toolchain, for tests and tooling (the target's main entry never loads it):

- **`@unframework.dev/target-svelte/toolchain`**: `@sveltejs/vite-plugin-svelte` for Vite. L3 runs
  `svelte/compiler` for the client and the server and reports its errors and warnings
  (accessibility included), and a component that would compile in legacy mode. It compiles a
  composable's `.svelte.ts` module (ADR-0069) as vite-plugin-svelte does, Vite's TypeScript
  transform then `compileModule`, and a shared `.ts` module (ADR-0070) with the transform alone.

  L4 runs TypeScript 7's `tsc`, from the toolchain directory, once over every file, for types only
  (the compiler's warnings are L3's). The directory has to install `@typescript/native`
  (`npm:typescript@7.1.2`) and `@sveltejs/ts-content-mapper`, and its `tsconfig.json` has to name
  the mapper under `contentMappers` (ADR-0173). `svelte` declares every `*.svelte` module, so `tsc`
  accepts an import of a file that doesn't exist. L4 finds those in a second run, which only
  resolves modules, and reports each one as TS2307 or TS2882.

  L5 runs oxlint's shared baseline over the script and ESLint with eslint-plugin-svelte over the
  whole file and over each `.svelte.ts` module, and a shared `.ts` module is oxlint's alone
  (ADR-0042, `tests/toolchains/svelte`). The rules that judge the author's code are off
  (`svelte/prefer-svelte-reactivity`: a handler's own `new Map()`, and
  `svelte/prefer-writable-derived`: the author's `watchEffect` that writes a state, which a
  `$derived` would render on the server).

  In the browser, Vite pre-bundles `svelte`, `svelte/events` and the runtime entries the compiled
  output imports. A component whose instance script awaits at its top compiles under
  `experimental.async`, in Vite through `dynamicCompileOptions` and in L3 and L15 alike. Only
  that one does: the runtime flag such a module turns on is the page's (ADR-0101,
  `src/toolchain/async.ts`).

  The entry also exports that rule as `awaitsAtTop(parse, code)`, with `parse` from
  `svelte/compiler`. The integration harness orders its Svelte spec files by it (ADR-0151).

- **`…/toolchain/client`**: mounts with `mount` and `flushSync`. `settled` settles. Each key of
  the props reads a separate `$state.raw` box (`src/toolchain/props.svelte.ts`), so a value is
  the caller's own object, never a deep proxy (identity and `structuredClone` hold, ADR-0046).
  A box starts with its value, so making one at a template effect's first read writes nothing.
  Svelte's async mode forbids a write there once an async component has loaded on the page
  (ADR-0101).
  An absent key gets its box at its first read, made in an `$effect.root`. Svelte doesn't
  subscribe a reader to state it created itself, so that reader would miss the value a rerender
  sets.

  `rerender` empties the keys the new props lack, and that restores their `$props()` defaults.
  It assigns the others whose value changed, as a parent does (ADR-0043). Re-assigning an unread
  key's same value would hand an effect's teardown Svelte's value from before the flush,
  `undefined`. The test's listeners are callback props in it, `onchange` for an event `change`,
  kept across a rerender (ADR-0050).

- **`…/toolchain/hydrate`** (L12, ADR-0095): hydrates with `hydrate` and `recover: false`, and
  reports `[svelte] hydration_*` warnings as mismatches. `renderForHydration` is `renderToString`.
- **`…/toolchain/server`**: renders with `svelte/server` and returns the `body`.
