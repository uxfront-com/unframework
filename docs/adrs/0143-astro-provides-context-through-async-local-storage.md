# ADR-0143: Astro provides context through `AsyncLocalStorage`

- **Status:** Accepted
- **Date:** 2026-12-09
- **Plan:** §4.2 (Context), §6, §5.7; P2, P4, P7; ADR-0033, ADR-0054, ADR-0055, ADR-0101, ADR-0121;
  amends ADR-0054 (Astro's `provide` and `inject`), ADR-0055 (Astro's `context` and
  `reactive-context` cells) and ADR-0121 (a helper module that imports more than its framework)

## Context

On Astro, `inject` gives only its fallback (ADR-0054, plan §6's "fallback only"), and ADR-0055's
table declares `context` and `reactive-context` as UF4001 warnings. So a family that composes a
parent and its children, like `<RadioGroup><Radio /></RadioGroup>`, can't share the group's state
with its radios on Astro, and a design system that holds every example to all seven targets can't
ship it.

Astro renders each component on the server, with no tree of instances. A child's frontmatter runs
when the child renders, which happens inside its parent's `Astro.slots.render` or its parent's
markup. Astro 7 also renders siblings concurrently once one of them awaits. So a value pushed on a
stack, kept in a module or put on `Astro.locals` reaches a sibling's children too: a spike on Astro
7.4.13 rendered a child outside every provider with a sibling provider's value.

Node's `AsyncLocalStorage` follows the render's async work. A provider that renders its content
inside `run` gives its value to everything that renders in that call, and to nothing else. Two
spikes and a production build (`astro build`, two pages in one process) read the right value in
every position: a default slot, a named slot, the provider's own child, a nested provider, the
sibling after it and the fallback outside. Astro itself uses it to collect prerender metadata. It
isn't Astro's framework, though, and ADR-0121 says a helper module imports only its framework.

## Decision

- **A provider wraps its markup in `ContextScope`.** It's a shared component in `_unframework/`
  (ADR-0121), and it takes every value the provider provides, in source order:
  `<ContextScope entries={[["uf.locale", locale]]}>…</ContextScope>`. It renders its content into a
  string inside `provideContext`, and writes it with `<Fragment set:html>`. The provider's own
  children, its slots and its render props all render in that scope. It adds no element.
- **An injector reads the scope it renders in:**
  `const locale = injectContext("uf.locale", "en") as LocaleKey;`. Its frontmatter runs inside its
  ancestors' scopes, so a component that injects and provides one key reads its parent's value.
- **A key goes by its `Symbol`'s description**, as Qwik's context id does (ADR-0054). The output
  needs no key value, and the key's type export stays as it is. Two keys of one description share
  their value, as on Qwik.
- **`_unframework/context.ts` imports `AsyncLocalStorage` from `node:async_hooks`.** It's the one
  exception to ADR-0121's "imports only its framework": a module built into the server runtime,
  for a primitive Astro doesn't have, where nothing without it renders the right value. It calls
  only `run` and `getStore`, the part every runtime that has it supports (WinterTC's common
  subset), and never `enterWith` or `disable`.
- **One store for the process.** It sits on `globalThis` under
  `Symbol.for("unframework.astro-context@1")`, versioned as the hook queue is (ADR-0121), so two
  output trees in one app, like a design system's package and the app's own components, share it.
  That's module state wider than a file, which R2 keeps inline. Here it has to be wide: a provider
  in one tree gives its value to an injector in the other.
- **The cells.** `context` is `emulated: ContextScope` on Astro. `reactive-context` is
  `emulated: ContextScope` too: a provided ref gives the value it renders with, as a ref's state is
  its initial value on Astro, and every write to it needs `interactivity`, which Astro already
  reports. ADR-0055 keeps `reactive-context` out of `BEHAVIOURAL_CAPABILITIES`, and that stands.
- **What's left is declared** in the `context` cell's note: the server runtime needs
  `AsyncLocalStorage`, a provider's content doesn't stream, and a `server:defer` child renders in a
  request of its own, so it gets the fallback.
- **Without `compile()`'s shared modules**, `emit` puts the two helper modules beside the output,
  under `_unframework/`. `ContextScope` is a component, and a `.astro` file can't declare one inline.

```tsx
export const LocaleKey: InjectionKey<string> = Symbol("uf.locale");

export default function LocaleProvider({ locale }: { locale: string }) {
	const slots = defineSlots<{ default?(): Element }>();
	provide(LocaleKey, locale);
	return <div lang={locale}>{slots.default?.()}</div>;
}
```

```astro
<ContextScope entries={[["uf.locale", locale]]}>
  <div lang={"lang" in Astro.props ? lang : locale} class:list={[className]} style={style} {...attrs}>
    <slot />
  </div>
</ContextScope>
```

## Consequences

**Positive:**

- A composed family renders on Astro as it does on the other six targets, so a radio reads its
  group's `name` and checked value.
- The corpus's context cases render on Astro and are held to the reference, and Astro's two
  `context` warnings leave every `diagnostics.json`.

**Negative:**

- An Astro site that uses context needs `AsyncLocalStorage` on its server. Node, Deno, Bun and
  Vercel's Edge runtime have it. Cloudflare Workers have it by default from compatibility date
  2026-08-04, and with the `nodejs_compat` flag before it. Without it, the static import fails
  when the server bundle builds or loads, before any page renders.
- A provider's content renders into a string before it's written, so nothing streams from inside a
  provider.
- An injector whose module Astro marks for head propagation (one that imports `astro:content`) runs
  its frontmatter early, outside its provider, and gets the fallback. Unframework's output never
  imports it.

**Open:**

- No run here covers `workerd`, Deno or Bun: their support rests on their docs. When TC39's
  `AsyncContext` ships in the runtimes, the helper's one import changes to it.

## Alternatives considered

- **A stack, `Astro.locals` or a module variable.** Astro 7 renders siblings concurrently, so a
  sibling's children read the wrong value with no diagnostic (P2, ADR-0033). A lock can't help: an
  injector can't tell whether it's inside the lock holder's slot or beside it.
- **Hidden props from the call site.** They reach only markup the compiler writes, and a design
  system's users write their own pages.
- **The store without a static import**, installed by an integration or loaded lazily, as Astro's
  core does for optional metadata. Context isn't optional: without a store, a radio would render
  without its group's `name`, and nothing would say so.
- **Fallback only (ADR-0054).** It keeps every rule whole, and no composed family reaches Astro.
