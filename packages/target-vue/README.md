# @unframework.dev/target-vue

The Vue 3.5 target of the Unframework compiler, and the reference target (D10): what Vue renders,
and what it does when a test interacts with it, becomes every target's shared expectation. It
emits one single-file component per component (plan §6): its script, its template, then, for a
component that imports a stylesheet, its sheet.

## The script

**`<script setup lang="ts">`** when the component takes props, declares events, has setup code
or a listener its template can't hold (`src/script.ts`). A component with none of these is a
template alone. The source's Composition API is Vue's (plan §4), so the script is the source's
setup as written, `.value` included (ADR-0045 to ADR-0049). In order:

1. **The imports** from `vue` (`ref`, `shallowRef`, `computed`, `watch`, `watchPostEffect`,
   `onMounted`, `onUnmounted`, `useTemplateRef`, `useId`, `nextTick`), each under a name no
   source name takes, and the source's `import type` names the script reads, by name
   (ADR-0067): from a `.ts` module or a package as written, `import type { BadgeProps } from
   "./types"`, and from a child's output, `import Field, { type FieldProps } from "./Field.vue"`.
   Then the values it reads of its module (ADR-0070), imported as the source imports them,
   `import { sizes } from "./tokens"` from the copy of the `.ts` module beside the outputs. And
   each composable it calls, from the composable's own output, `import { useToggle } from
   "./useToggle"` (ADR-0069).
2. **The type declarations** the component reaches (its props, its events and its setup code),
   copied as written, and in the output of the module's main component its other type exports.
   They're an exported type no component reaches and a re-export (`export type { Tone } from
   "./types"`). All of them come in source order (ADR-0068). Then the module's constants it reads,
   and those they read, as written: `const GAP = sizes.sm * 2;` (ADR-0070).
3. **`defineProps<P>()`** with the source's annotation, which compiler-sfc resolves through the
   output tree: relative modules, `extends` chains, intersections and the five utility types.
   A member a package declares is the exception: compiler-sfc resolves a package only through
   TypeScript's classic API, and TypeScript 7 lacks it. So the props are printed as a type
   literal of their members, `defineProps<{ closed: boolean; label: string }>()` (ADR-0067).

   A generic component's block takes its type parameters, `<script setup lang="ts"
   generic="T extends Item">` (ADR-0068). An attribute can't hold its own quote, so each string
   literal there is double-quoted, a `'` inside one written `\u0027`, and the attribute
   single-quoted around them: `generic='T extends "a" | "b"'`.
   - Destructured props use Vue 3.5's reactive destructure:
     `const { label, tone = "info", count = undefined } = defineProps<BadgeProps>();`. Every
     optional prop gets a default, the source's or `undefined`, for two reasons. Without a default,
     Vue casts an absent `Boolean` prop to `false`, where every other target leaves it `undefined`
     (ADR-0034).

     And `vue/require-default-prop` asks for a default for each optional prop, read or not, so
     unread optional props stay in the pattern, each under a local that starts with `_`
     (`size: _size = 2`). The unused-variable rule ignores those locals. Vue compiles the
     pattern away, so the local never meets the `_` names of its compiled code. A required prop
     is in the pattern only when some code reads it, setup code and handlers included.

   - The object form is `const props = defineProps<P>()`, through
     `withDefaults(…, { title: undefined })` when a prop is optional.
   - A component that reads no prop declares its props with `defineProps<P>();` alone.
   - Some names can't be declared as they are, so the binding gets a fresh local
     (`{ Map: Map_1 }`) and every reference reads that local:
     - Vue's compiler macros, which vue-tsc declares in the script's scope (TS2451)
     - the globals Vue's template compiler never prefixes (`Map`, `console`, `require`, …),
       which every expression but a lone identifier reads as the global
     - in the object form, a name with Vue's own `_` or `$` prefix (`__props` is declared by
       the compiled `setup`): the object is declared as `props`.

4. **`const emit = defineEmits<E>();`** with the source's type argument, right after the props
   (Vue's macro order), or `defineEmits<E>();` alone when nothing calls `emit`.
5. **The setup, in source order**:

   | Source                                    | Vue output                                                     |
   | ----------------------------------------- | -------------------------------------------------------------- |
   | `const count = ref(0)`                    | the same for a primitive; `shallowRef(…)` otherwise (below)    |
   | `const total = computed(() => …)`         | the same                                                       |
   | `const field = useTemplateRef<T>()`       | `useTemplateRef<T>("field")`, keyed by the binding's name      |
   | `const id = useId()`                      | `` `uf-id-${useId()}` `` (the generated-id prefix)             |
   | `const`, `let`, `function`, arrow `const` | as written                                                     |
   | `watch(source, callback, options)`        | the same; a prop or a `shallowRef` by a getter                 |
   | `watchEffect(effect)`                     | `watchPostEffect(effect)`: after the render, never on a server |
   | `onMounted`, `onUnmounted`, `nextTick`    | the same                                                       |
   | `if (isDev) { … }`                        | `if (process.env.NODE_ENV !== "production") { … }` (ADR-0117)  |
   | `const { on, toggle } = useToggle(false)` | the same: getters and callbacks as written (ADR-0069)          |

   State is replaced whole (ADR-0008, UF2004), so a state not known to hold a primitive
   (`isPrimitiveState` from `@unframework.dev/codegen`: its type argument or its initial value) is a
   `shallowRef`. Its value is the source's own object, never a deep proxy: identity with a
   prop's item, `structuredClone` and an emitted payload read it as the source does (ADR-0046,
   as Svelte's `$state.raw`).

   Vue calls a watcher back on every run once one of its sources is shallow, changed or not (two
   writes that end on the value it had included). So such a source, alone or in an array, is
   read through a getter (`watch(() => selected.value, …)`,
   `watch([() => picks.value, count], …)`). Vue compares the getter's value.

6. **The listeners' functions**: a handler the template can't hold, as `function onClick(…)`.

The target writes `</script` in copied code as `<\/script`.

## The template

Printed by the Vue markup dialect (`@unframework.dev/codegen`'s `vueDialect`, owned with this
target):

- `{{ }}` interpolations and `:attr` bindings, with a setup ref's value read as the ref. Vue
  unwraps it (`{{ count }}`, `:aria-pressed="selected === task.id"`). Everything else is as
  written.
- `v-if`, `v-else-if` and `v-else` (on a branch's element, or on a `<template>` around other
  content), and keyed `v-for`, never beside a `v-if`
- a static `class` beside `:class`, a static `style` beside `:style`. That binding's keys are the
  CSS properties as written (`:style="{ color: tone, 'font-weight': weight }"`), the keys Vue
  gives a static `style`. That way, fallthrough merges a consumer's declaration into the root's,
  and a nullish one removes it. A spread is written out as one binding per declared key.
- `popover`, `popovertarget` and `popovertargetaction` as one object binding,
  `v-bind="{ popover: 'auto' }"`, since Vue's element types don't declare them (ADR-0147). The table
  is `VUE_UNTYPED_ATTRIBUTES`, in `@unframework.dev/codegen`'s `markup/vue.ts`:
  - beside another object binding, it's `v-bind.attr` and comes first:
    `v-bind.attr="{ popover: 'auto' }" v-bind="$attrs"`. vue-tsc types what a consumer passes only
    from `v-bind="$attrs"` as written.
  - it's `Object({ popover: 'auto' })` where vue-tsc checks no other attribute of the tag, since it
    rejects an object that shares no key with the tag's type.
- `ref="field"` for a template ref
- listeners (`src/listeners.ts`):
  - a setup function by name: `@click="save"`
  - an inline handler of one expression the template can read, as Vue's inline statement:
    `@click="count++"`, `@click="select(task.id)"`, `@click="emit('refresh')"`. One that reads
    its event, or is `async`, is written as the arrow it is:
    `@input="(event) => (note = (event.currentTarget as HTMLInputElement).value)"`.
  - the options as Vue's modifiers, `.capture`, `.once`, `.passive`, and a handler's leading
    `stopPropagation()` and `preventDefault()` as `.stop` and `.prevent`
    (`@click.stop="record('stopped')"`, `@submit.prevent`)
  - any other handler moves to a script function the template names, its unannotated event
    parameter typed as `@vue/runtime-dom` types the event.
  - a capture listener of a field's `input` also writes the field's `v-model`, after its
    handler: `@input.capture="seen = text; writeText($event)"`. `v-model`'s own listener runs
    after it, and Vue renders in between when the handler writes state. That would put the old
    value back.

    `writeText` writes what `vModelText` writes, for a text field, a `<textarea>`,
    `type="number"`, a range and `v-model.number`: nothing while an input method composes, the
    text trimmed for `.trim`, and cast as `looseToNumber` casts it where Vue casts. A capture
    listener on an ancestor, and a `<select>` or a checkbox beside a `change` capture listener,
    aren't covered.
- attributes in `vue/attributes-order`: `ref` with `key`, listeners last, then the props' rest,
  whose place sets which listener runs first and which value wins (ADR-0139).

## The stylesheet

A component that imports a stylesheet (`import "./Card.css"`) ends with
`<style src="./Card.uf.tsx.css"></style>`: the sheet `compile()` emits beside the source, already
scoped by the compiler, so the block has no `scoped` attribute (ADR-0063). plugin-vue
asks the unplugin for it, and the author's `./Card.css` is never loaded. The scope attributes are
the shared markup printer's, and a child's root takes its parent's through Vue's own
fallthrough. L3 skips an external `<style src>`: the compile project parses the sheet instead.

## Capabilities

Single-selection list boxes are declared unsupported (`listbox`): Vue's client selects their
first option. HTML and the other targets select none (ADR-0033). Every other capability is
native: the listeners' options and DOM semantics, `useId` and `nextTick` are Vue's own, and so is
all of composition, composables and their effect order included.

A directive is Vue's own custom directive (ADR-0099): an `ObjectDirective`, `vFocusTrap.ts` for a
`.uf.ts` module's. `<script setup>` imports it and resolves it by its name. An in-file one is a
`const` there.

Its hooks read the value from Vue's binding. `updated` returns early on the same
value, since Vue calls it after every update of the component.

A `<Teleport>` is Vue's own, behind a `mounted` ref set in `onMounted`, so neither the server
nor the hydrating client renders its content. A component whose whole render is a teleport sets
`inheritAttrs: false`, so Vue doesn't warn about a parent's scope attribute (ADR-0098).

A `<Transition>` is Vue's own, around `v-if` and its branches, with no `name` when it's `"v"`.
`appear` is bound as an object, `v-bind="{ appear: true }"`: Vue's server compiler wraps the child
in `<template>` when it finds `appear` as an attribute or a `:appear` binding. It reads no object
binding, so the server renders the settled child (ADR-0100).

An async setup (ADR-0101) awaits in `<script setup>`. Vue compiles that through
`withAsyncContext`, so every item after an await binds to the component. Vue renders it only
under a `<Suspense>`: a parent prints one around each use of an async child. A component whose
whole render is an async child turns `inheritAttrs` off and binds `$attrs` on it, since
`<Suspense>` drops fallthrough.

`defineExpose` comes before the first await, with the functions it names as declarations, or the
parent's ref keeps the bare proxy. The toolchain's client and hydrate adapters render a root whose
`setup` is async inside a `<Suspense>`.

## Composables

A `.uf.ts` module's composable is a separate module, `useToggle.ts` (ADR-0069,
`src/composable.ts`): the source's exported function, its parameters and type parameters as
written, its setup as a component's script writes it (above), and `return { on, toggle }`. Vue
reads a getter and calls a callback as the source does, so nothing changes at the boundary.

The module imports what it uses from `vue`, the types its parameters and setup name, and the
values and constants it reads of its module, as a component does. A caller reads a returned ref
through `.value` in its script, and unwrapped in its template, as it reads its own
(`{{ on ? "On" : "Off" }}`).

## Composition

Components, slots, fallthrough and `defineExpose` (ADR-0053, ADR-0054) are Vue's own:

- a child is imported by its output file, `import Field from "./Field.vue"`, a component of the
  same file included. A component that renders itself names itself with
  `defineOptions({ name: "Tree" })` instead of importing its own file, which
  `import/no-self-import` rejects, and which Vue resolves as a self-reference.
- a component's props and events are hyphenated in the template (`:item-label`, `@level-change`),
  as `vue/attribute-hyphenation` and `vue/v-on-event-hyphenation` ask. A listener on a child keeps
  its inline handler in the template where the template can read it
  (`@save="(label) => record(label)"`). One that reads anything else, like `setTimeout`, moves to
  a script function the template names (`@save="onSave"`), its unannotated parameter typed with
  the child's payload, as does a native listener's on a child (`@click="onClick"`).
- `defineSlots<{ default?(): unknown; item?(props: P): unknown }>()`, bound as `slots` only where
  the template tests or forwards a slot, through `<component :is>` too. Slots render as
  `<slot>`, a scoped slot's props key by key, the fallback as its content. Fills are the
  children, or `<template #title>` and `<template #item="{ item }">`. A forwarded slot is the
  parent's own `<slot>` in a template under its presence, `<template v-if="slots.title" #title>`.
- `class`, `style`, the other attributes and the DOM listeners a component doesn't declare fall
  through as Vue makes them (ADR-0118). `defineOptions({ inheritAttrs: false })` turns it off,
  and `defineExpose({ … })` comes last, once every function it names is declared.
- the props' rest, `{...rest}`, is `v-bind="$attrs"` bound last on its element, so it merges as a
  root's fallthrough does. On an element other than the root, it binds `restAttrs($attrs)` and
  the root `scopeAttrs($attrs)`, so the styled parents' `data-uf-*` attributes stay on the root
  (ADR-0063). In that case, the props type declares the element's attributes behind
  `/* @vue-ignore */`, since vue-tsc infers them only from a root or a bare `$attrs`.
- the props' rest on a child component (ADR-0136) is `v-bind="restAttrs($attrs)"` on the child,
  without `class`, `style` and the scope attributes, and the root binds those,
  `v-bind="rootAttrs($attrs)"`. A ref on the component holds the child's element, so the component
  exposes it, `defineExpose({ ufElement: computed(() => controlBaseComponent.value?.$el ?? null) })`,
  and so does each root component above it. A parent reads `ufElement` there in place of `$el`.
- a ref on a child that exposes nothing holds its root element: the child's instance is a
  separate template ref, `useTemplateRef<{ $el: HTMLButtonElement }>("saveComponent")`, and the
  source's ref a `computed` of its `$el`.

Models, context and `<component is>` (ADR-0054) are Vue's own as well:

- `defineModel` as written, with the other macros. An unbound model without a default gets
  `{ default: undefined }` and `T | undefined`, or Vue would cast an absent boolean model to
  `false` (ADR-0034).
- a control's `v-model` with its modifiers (`v-model.trim`), and a component's `v-model:value`. A
  range input takes `.number`, since Vue's `vModelText` casts only a number input's value, and the
  contract casts both. A bound `<textarea>` also takes a local directive, `v-text-caret`. It sets
  its text again once it's mounted, so a hydrated field's caret is after its text, as a client
  render leaves it (ADR-0095).
- the module's injection keys in a plain `<script lang="ts">` block of its main component's
  output (the default export's), typed with Vue's `InjectionKey` (and `Ref`). Another component
  imports them from that file. `provide` and `inject` as written. The template reads an injected
  ref without its `.value`, as it reads the setup's own refs.
- `<component :is="…">`, a candidate named like a Vue built-in under its alias.

## The toolchain

For tests and tooling (the target's main entry never loads it):

- **`@unframework.dev/target-vue/toolchain`**: `@vitejs/plugin-vue` for Vite, given the disk as
  `script.fs`. Without it, compileScript resolves no imported props type (ADR-0067). Static
  asset URLs stay plain strings, as on every other target. The checks:
  - L3 runs `@vue/compiler-sfc` the way plugin-vue does, for the DOM and for SSR, and reports
    every error and warning with its position. It refuses `NODE_ENV=production`, which silences
    them. `compileScript` reads the files it was given, so `defineProps<X>()` resolves an `X`
    imported from a `.ts` module or another `.vue` file of the tree (ADR-0067). A `.ts` module,
    a shared one (ADR-0070) or a composable's (ADR-0069), goes through Vite's TypeScript
    transform instead.
  - L4 runs TypeScript 7.1's `tsc --runExternalCode` from the toolchain directory, once over
    every file (ADR-0174). That directory installs it as `@typescript/native`, with
    `@vue/content-mapper`, which its tsconfig names under `contentMappers`. The mapper always
    checks templates strictly, and lets a component take its root's attributes and listeners
    (ADR-0118). `tests/toolchains/vue/tsconfig.json` allows `data-*` and the few HTML attributes
    Vue's element types lack. `test/vue-tsc-agrees.test.ts` holds vue-tsc to the same answers.
  - L5 (ADR-0042) runs oxlint's shared baseline over the script block and ESLint with
    eslint-plugin-vue over the whole file, with typescript-eslint's `no-unused-vars`, which
    oxlint doesn't run on a `.vue` file. No rule is off for M2. A `.ts` module is oxlint's
    alone.
- **`…/toolchain/client`**: mounts with `createApp`, through a render function that passes the
  props from a shallow reactive object. That function passes the test's listeners beside them as
  Vue's listener props (`onChange` for an event `change`), only for the events the component
  declares, so a rerender never removes them. `rerender` replaces the props whole: an absent key
  is deleted, so the prop takes its default again. `nextTick` settles: watchers and post-flush
  effects have run.
- **`…/toolchain/hydrate`** (L12, ADR-0095): hydrates with `createSSRApp`, its root rendering the
  component as the mount adapter's does, and reports Vue's `Hydration` warnings as mismatches.
  `renderForHydration` renders the same root, so `useId` makes the same ids on both sides.
- **`…/toolchain/server`**: renders with `createSSRApp` and `vue/server-renderer`. Vue runs an
  immediate watcher's first callback during the server's setup, and nothing else of the effects.

Its own tests pin the shapes (`test/emit.test.ts`, `test/lint-probes.ts` against L3, L4 and L5),
the server's setup (`test/setup.test.ts`), and the behavior of the emitted components in
Chromium (`test/behaviour.browser.test.ts`: reads after writes, watch timing, previous values
and cleanup, lifecycle, template refs, ids, listeners and their options, emits). Its composable
test compiles the composable and module cases, in `tests/integration/cases/composables/` and
`cases/modules/`, and runs L3 to L5 on their outputs (`test/composable.test.ts`).
`test/modules.test.ts` pins a composable's module, its call and a module's values.
