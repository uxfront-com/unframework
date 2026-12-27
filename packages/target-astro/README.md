# @unframework.dev/target-astro

The Astro 7 target of the Unframework compiler: static `.astro` components with no client
runtime. Astro renders a component once, on the server. That means the output is the component's
initial render: what the server render reaches of the setup, and the markup. It emits one `.astro` file
per component (ADR-0034, ADR-0046):

- **A frontmatter** at the very top when it declares anything (`src/frontmatter.ts`):
  - the source's `import type` names the server render reads, and those an injection key's value
    type names, by name (ADR-0067): from a `.ts` module or a package as written,
    `import type { BadgeProps } from "./types";`, and from a child's output,
    `import Field, { type FieldProps } from "./Field.astro";`. Astro declares its own `Props`, so
    an imported `Props` is imported as `OwnProps`,
    `import type { Props as OwnProps } from "./types";`. Every type the output prints names it so.
    No name of Astro's own takes a type import's name.
  - the type declarations the props and the kept setup reach (`liveTypes`), copied as written,
    and every one the source exports (exported then). The output of the module's main component
    also writes the module's other type exports, among the copied types in source order
    (ADR-0068). They're an exported type no component reaches and a re-export
    (`export type { Tone } from "./types";`).
  - `Props`, the type Astro types `Astro.props` and the component's callers by:
    `type Props = BadgeProps;` for a named props type, `interface Props { … }` holding an inline
    object type's members, `type Props = Base & { n: number } & { … }` for a type an interface
    can't extend, nothing more when the props type is named `Props` already. A generic `Props` is
    renamed `OwnProps`, since `Props` can't alias itself: `type Props<T> = OwnProps<T>;`, or
    `interface Props<T> extends OwnProps<T> { … }` with members beside it. A source that exports
    its `Props` gets Astro's exported too.

    A generic component's `Props` declares the type parameters its members name, and those their
    bounds name, as the source writes them, `interface Props<T> extends ListProps<T>`, and Astro
    infers `T` from a consumer's props (ADR-0068). One no member names is left out: nothing could
    infer it. Astro declares them on the component's render function alone, so a parameter the kept
    setup names is declared at the top of the frontmatter as its constraint, `type T = Item;`, or
    `unknown`.

  - the props the server render reads (the markup and the kept setup), destructured in the
    source's order with their defaults: `const { label, tone = "info" } = Astro.props;`. Astro
    prints no list keys, so a prop only a key reads is left out. So is a prop only client code
    reads, and the statement when nothing reads a prop.

    `Props` is exported (`export type Props = CardProps;`) when the frontmatter doesn't name
    `Astro` (no props read and no `useId` helper), as Astro's docs allow. Nothing in the file
    reads it then. astro-eslint-parser counts Astro's own read of `Props` only in a file that
    names `Astro`, so L5's unused-variable rule would report it. Callers are typed by it either
    way. It holds no event props: no listener runs on Astro.

  - the object form keeps its object, `const props = Astro.props;`, so its references stay as
    written. An object named `Astro` or `Fragment` is declared as `props` and read as `props.x`.
    The compiled component already declares those names.
  - the setup the server render reaches (`src/setup.ts`), in source order, through
    `liveBindings(component, { client: false, includeKeys: false })`:
    - a `ref` is a constant of its initial value, cast to the `ref`'s type:
      `const count = 0 as number;`, `const status = "idle" as Status;`,
      `const picked = undefined as Item | undefined;` for `ref<Item>()`, and
      `(flag ? 1 : 2) as number` for a conditional of literals, which `ref` widens. A `const`
      needs the cast, since it keeps a literal's own type and narrows a union to its initial
      member (TS2367 in the markup's comparisons). Any other value without a type argument is
      copied as it is (`const quantity = initial;`).
    - a `computed` is a constant of its value: `const total = quantity * price;`, cast like a
      `ref` for a type argument or a literal. A block getter is a local function called once,
      `function getTier(): Tier {…}` and `const tier = getTier();`.
    - `const`s and the local functions the server render calls are copied as written.
    - a top-level `if (isDev) { … }` is `if (import.meta.env.DEV) { … }`, copied in source order,
      and the props it reads are declared (ADR-0117).
    - `useId()` calls the inline helper `uniqueId` (the `use-id` cell), a counter on
      `Astro.locals`, which lives for one request. Ids are `uf-id-1`, `uf-id-2`… across the page,
      and every request starts again.
    - template refs, watchers, `watchEffect`, lifecycle hooks, setup `let`s, `defineEmits` and
      every function, state and type only they or a listener reach are left out: they never run.
      A setup binding named `Astro` is declared under a claimed name (`Astro_1`). The analyzer
      rejects copied code with a line that's only `---` (UF1002). That line would end the
      frontmatter for the linter and the formatter.
- **The markup**, printed by the Astro markup dialect (`@unframework.dev/codegen`'s `astroDialect`,
  owned with this target), whose expressions are printed as written:
  - `{expr}` interpolations, and `name={expr}` bindings
  - conditionals as ternary chains ending in `null`, never `&&`, which renders a falsy left side
    (`0`). A branch of several nodes is a fragment.
  - lists as `{source.map((item, index) => (…))}` without `key`, since Astro would render it as
    an attribute. A parameter the body doesn't read is left out.
  - `class:list={[…]}` for a class with any binding in it, a spread's `class` key included, and
    a static `class` otherwise, and a style object with camel-case keys and quoted custom
    properties for a style with a binding, a static `style` otherwise
  - a spread written out as one attribute per declared key, read through `?.` when the object
    may be absent
  - a bound `multiple` as `multiple={c ? "" : undefined}`, since Astro's renderer doesn't read it
    as a boolean
  - `autocorrect` on any element but a form control as an object spread,
    `{...{ autocorrect: "off" }}`, since Astro's JSX types declare it on form controls only. That
    spread renders the same and passes the type check (`src/markup.ts`, pinned against Astro's
    own types by `test/attributes.test.ts`).
  - text with `{`, `}`, `<` and `>` as references, and text holding a line break or a tab, or at
    the root's outer edges with whitespace or starting with `---`, as a string expression
  - a state's or a computed's `count.value` as the constant `count`. Listeners and `ref={…}`
    print nothing (the dialect is inert), and a list's index only a handler reads is left out.

- **Composition** (ADR-0053, ADR-0054), in Astro's shape (`src/composition.ts` copies the render
  tree with what the printer can't write where the source does):
  - a child is a default import of its file, `import Field from "./Field.astro";`, a named or a
    non-exported one included (one file per component), and the component itself is
    `Astro.self`. Its props are attributes, `label="Name"` or `tone={tone}`, and its listeners
    are dropped (`component-event`, inert).
  - a slot is `<slot />` or `<slot name="title" />`, its fallback as the `<slot>`'s content, and
    a named slot's presence is `Astro.slots.has("title")`. A consumer fills the default slot with
    its children and a named one with `<Fragment slot="title">`.
  - a scoped slot is a render prop named as the slot (the `scoped-slot` cell, emulated): `Props`
    declares `item?: (props: { item: string }) => unknown`, the child calls `{item?.({ item })}`,
    or `{item ? item({ item }) : fallback}`, and tests its presence as the prop. A consumer
    passes `item={({ item }) => <b>{item}</b>}`. A slot named with a reserved word is read
    under `<slot>Slot` (`default: defaultSlot`). One named `class` or `style` is passed as
    `classSlot` or `styleSlot`, since those are the fallthrough's props.
  - a forwarded slot is `<slot name="title" slot="title" />`, a forwarded scoped slot
    `item={item}`. Astro's compiler gives a child every slot its content names, whatever an
    expression around it gives. So a component that forwards slots renders the child in one
    branch per set of those slots present, largest first, in a list's callback and around
    `<component is>` too. The child sees no slot where the component got none, and shows its
    fallback.
  - a model is a prop with its default (`const { value = 0 } = Astro.props;`), and it renders
    its value. A component's `v-model:value={text.value}` passes `value={text}`. A control's
    `v-model` renders its initial state: `value` on a text-like `<input>`, `checked` on a checkbox
    (`includes` for an array) or a radio (`===`), `selected` on each option of a `<select>`, and a
    `<textarea>`'s text. Nothing writes it (`two-way-binding`, inert).
  - a component whose root is one element, one `<component is>` over tags (ADR-0119), or one
    component, takes a consumer's `class` and `style` unless `inheritAttrs` is off. Its `Props`
    declares `class?: string` and `style?: Record<string, string | number | undefined>`, and the
    root merges them, `class:list={["field", className]}` and
    `style={{ padding: "2px", ...style }}`. Astro passes a component's `class:list` as `class`,
    and a consumer passes a style as an object.
  - the other attributes a consumer passes that the component doesn't declare fall through as
    the rest of its props (ADR-0118, `src/fallthrough.ts`). `Props` extends the root element's
    `HTMLAttributes<"button">` from `astro/types`, the names it declares omitted. The frontmatter
    reads `const { title, class: className, style, type, ...attrs } = Astro.props;`, and the
    root spreads `{...attrs}`.

    Astro writes every attribute it's given, a spread's included, and the browser keeps the
    first of two. So the root reads each of its own attributes from the props whenever the
    consumer passes the key, even `undefined`, which removes it as on Vue:
    `type={"type" in Astro.props ? type : "button"}`.

    The consumer's wins. Every declared name is
    destructured, `_name` where nothing reads it, so none falls through. A listener that falls
    through is dropped (`interactivity`, inert).

  - with `inheritAttrs` off, the props' rest, `{...rest}`, is the same `attrs` on its element, which
    merges the consumer's `class` and `style` and reads its own attributes first, as a root does. On
    an element other than the root it spreads `withoutScope(attrs)`, and the root keeps the styled
    parents' scope attributes, `{...scopeAttributes(Astro.props)}` (ADR-0063).
  - the props' rest on a child component (ADR-0136) is `{...withoutScope(attrs)}` on the child, and
    the root merges the consumer's `class` and `style`, which `attrs` doesn't hold.
  - a provider wraps its markup in `<ContextScope entries={[["uf.theme", theme]]}>`, a shared
    component that renders it inside a scope of Node's `AsyncLocalStorage` (ADR-0143). `inject`
    reads the scope it renders in, cast to the key's value type:
    `const theme = injectContext("uf.theme") as ThemeKey | undefined;`. A key goes by its
    description. The output of the key's main component exports its value type under the key's
    name (`export type ThemeKey = Theme;`), and an injecting component imports it. The key itself,
    `defineExpose` and component refs are dropped.
  - `<component is>` is a constant, `const Tag = big ? "h2" : "p";`, written as a tag: in the
    frontmatter, or, inside a list, a branch or a fill, where its bindings and guards hold, in a
    function the markup calls at once (`{(() => { const Tag = …; return <Tag>…</Tag>; })()}`).
    Each candidate names a render prop apart from its own props. So where two candidates name
    one apart, the tag renders as each candidate in turn, with its own name:
    `{Tag === List ? <List styleSlot2={…} /> : <Grid styleSlot={…} />}`.

  A component whose frontmatter would declare nothing is its markup alone. Astro's
  `compressHTML` must stay `"jsx"`, its default (the M6 unplugin checks it).

- **Styles** (ADR-0063): a component with a stylesheet imports the sheet `compile()` scoped in
  its frontmatter, `import "./Card.uf.tsx.css";`, after its children's imports, and every element
  of its markup carries `data-uf-<id>=""`. Its root spreads the `data-uf-*` props of the styled
  parents that render it. Where its root takes what falls through, they come with the rest of its
  props (`{...attrs}`). Otherwise a shared helper picks them out of `Astro.props`,
  `{...scopeAttributes(Astro.props)}` (`child-root-scope`, emulated), on each node Vue's
  fallthrough reaches. Content filled into a child whose sheet uses `:slotted()`, a scoped
  fill's render prop included, carries the child's `-s`.

- **Shared modules** (ADR-0070, `src/modules.ts`): a value the server render reads of a `.ts`
  module is imported as the source imports it, `import { formatPrice } from "./format";`, from
  the copy `compile()` emits beside the outputs. The module's constants it reaches, and those
  they read, are declared as written in the frontmatter, after `Props` and before the props it
  reads: `const START = LIMITS.min + 2;`. A value only client code reads is left out.

  The frontmatter is one scope with the setup. So a constant the component reaches only through
  another, and whose name a top-level name of the component takes, is declared under a claimed
  name (`STEP_1`). The constants and copied types that read it read it so.

- **Composables** (ADR-0069, `src/composable.ts`): a `.uf.ts` module's composable is a separate
  static module, `useToggle.ts`. It keeps the source's function, its type parameters and its
  value and getter parameters as written, and its setup as a component's: each ref's initial
  value, each derived value, its constants and the functions a render may call. It returns those,
  `return { on, label, describe };`.

  Client code is dropped: its watchers, effects and hooks, its setup `let`s, the functions that
  write, emit, call `nextTick` or await, or read what does, and its callbacks. Only client code
  calls those callbacks, so the parameter list leaves them out. A parameter only dropped code
  reads is still taken, as `_delay`, so every caller passes the same arguments.

  A caller imports it from that module, `import { useToggle } from "./useToggle";`, and
  destructures the members its server render reads, under the names it reads them by. It passes
  its value arguments as its setup reads them (a ref's `.value` as the constant) and its getters
  as arrows: `const { on: pressed } = useToggle(true, () => price);`. A call whose members only
  client code reads is left out, with its import.

The capabilities (`src/index.ts`): `interactivity`, `event-capture`, `event-once`,
`event-passive`, `event-semantics` and `next-tick` are unsupported (UF4001, for information).
Components render on the server only, and each render is a new instance. That means handlers,
template refs, watchers and hooks never run, and state keeps its initial value. The compiler reports only
`interactivity`, once per module.

Composition's `component-event`, `two-way-binding`, `model-array`, `model-modifiers` and `expose`,
and a composable's `composable-effect-order` (ADR-0069), refine `interactivity` and are
unsupported in the same way. `context` and `reactive-context` are emulated (`ContextScope`): a
provided ref gives the value it renders with. The server runtime needs `AsyncLocalStorage` from
`node:async_hooks`. Node, Deno, Bun and Vercel's Edge runtime have it, and Cloudflare Workers
have it by default from compatibility date 2026-08-04, and with the `nodejs_compat` flag before
it. A provider's content doesn't stream, and a `server:defer` child gets the fallback. `use-id` is emulated
(`uniqueId`), and so are `scoped-slot` (a render prop named as the slot), `child-root-scope`
(`scopeAttributes`) and `style-binding` (`styleObject`, for a style bound to a value that a merge
spreads, ADR-0065).

`scopeAttributes`, `styleObject` and context's `context.ts` and `ContextScope.astro` are separate
modules in the tree's `_unframework/` (ADR-0121). They go through `EmitContext.helper`, and
`src/shared.ts` prints them.

The frontmatter imports them without `.ts`, `import { scopeAttributes } from
"./_unframework/scopeAttributes"`. `uniqueId` reads `Astro.locals`, and `withoutScope` is the
fallthrough's, so both stay inline. So does every helper of a context without `helper`, but
context's: `ContextScope` is a component, so `emit` puts both of its modules beside the output.

`directive` is unsupported (UF4001, info, ADR-0099): a static page runs no hook. The element
renders without its directive. A `.uf.ts` module's directive has no file.

`transition` is unsupported (UF4001, info, ADR-0100): a static page runs no transition. The child prints in its place, settled, with no class.

`async-setup` is native (ADR-0101): an await is a top-level `await` in the frontmatter, and the
Container API waits for it. An await whose value no server code reads is a separate statement.

`teleport` is unsupported (UF4001, info, ADR-0098): a static page has no client to mount the content. The output prints nothing for it.

`keyed-identity` is unsupported (UF4001, for information): a list renders once on the server, and
nothing reorders it. No list reports it, since no IR kind requires it (ADR-0096). Every other
capability is native.

Its toolchain, for tests and tooling (the target's main entry never loads it):

- **`@unframework.dev/target-astro/toolchain`**: for `ssr` projects, Astro's own Vite pipeline
  (`getViteConfig`, with the dev toolbar off), so virtual `.uf.tsx.astro` ids compile as real
  `.astro` files. For `browser` projects, no Astro plugins (in the browser they replace components
  with stubs that throw): a compiled component becomes a plain reference. The `ufAstroRender`
  browser command renders it in Node, through a dedicated server built from the same pipeline.
  It returns the HTML, the component's styles and what the render logged.

  The Container API leaves out the sheets a frontmatter imports. So the command puts each sheet
  the component and its children import, as the browser project serves it, in a `<style>` before
  the HTML, a child's first (ADR-0063). The render server adds the project's own plugins
  (`ToolchainContext.plugins`), so a styling engine's plugin resolves its `virtual:` modules,
  and the engine's stylesheet goes before the markup too (ADR-0064). The server loads that sheet
  again on each render, so it sees an edit. When the host says the project's files don't change
  (`ToolchainContext.immutable`, as a static preview does), it loads the sheet once, and again only
  after a plugin invalidates it. A sheet that a plugin resolves to a file, with no `load` of its own,
  goes before the markup there too, where otherwise it fails the render.

  A module of composables a component imports (`/abs/useToggle.uf.ts`, ADR-0069) is served as
  the browser project compiles it, read again on each render. In a Vitest browser project, the
  render server starts when Vitest configures the project, before any test runs, so no test waits
  for the start. Another host, like the preview, starts it on the first render. The toolchain
  names that command as `renderCommandName`, and `close()` stops its render servers.

  The mount adapter (`/toolchain/client`) renders through `MountOptions.renderCommand` when a
  host outside Vitest passes one, and through Vitest's command otherwise. The preview passes one,
  and runs the command behind its own endpoint (ADR-0088). The checks:
  - L3 runs `@astrojs/compiler-rs` with Astro's options and reports every diagnostic. It refuses
    a compiler version other than the one `astro` uses. L3 also runs Vite's TypeScript transform
    over a `.ts` module, a shared one (ADR-0070) or a composable's (ADR-0069).
  - L4 runs TypeScript 7's `tsc` from the toolchain directory, once over every file. The directory
    has to install `@typescript/native` (`npm:typescript@7.1.2`) and `@astrojs/ts-content-mapper`,
    and its `tsconfig.json` has to name the mapper under `contentMappers` (ADR-0173). An error in a
    file that an output imports is reported too, under that file.
  - L5 (ADR-0042) runs oxlint's shared baseline over the frontmatter and ESLint with
    eslint-plugin-astro over the whole file. A `.ts` module is oxlint's alone. A component other
    than a file's main one has a component id (`X.uf.tsx.Icon.astro`, ADR-0053). The browser
    project's reference and the render server take it as they take a main id.

- **`…/toolchain/client`**: inserts the server HTML into the container and moves the
  component's styles to `<head>`. Nothing is hydrated, so there's nothing to settle. Props travel
  as JSON. It takes no listeners (`on`): nothing emits. `rerender` is a new server render with
  the new props: its HTML replaces the old, and it returns the render's log.
- **`…/toolchain/server`**: renders with the Container API (`experimental_AstroContainer`).

The emit tests lower real sources with the analyzer's own source (`test/source.ts`). The
package's `turbo.json` hashes the analyzer into this package's tests. `test/setup.test.ts` pins
M2's shapes (`M2_SHAPES` in `test/lint-probes.ts`, which `test/lint.test.ts` lints), renders them
through the Container API (two instances on a page for `useId`), and runs them through L3, L4 and
L5.
