# ADR-0157: Context reaches content passed through a wrapper on Angular

- **Status:** Accepted
- **Date:** 2026-12-18
- **Plan:** §4.3 (Composition), §5 (the API), §6 (Angular); P1, P4, P6; ADR-0054; amends ADR-0056
  (the default slot on Angular), ADR-0126 and ADR-0144 (adds `wrapped` beside `repeated` and
  `tested`)

## Context

A wrapper renders a provider and passes its own default slot into it:
`<Provider>{{ default: () => slots.default?.() }}</Provider>`. A consumer passed to the wrapper
reads the provider's value on six targets. On Angular it read the `inject` fallback, with no
diagnostic.

Angular resolves a node's dependencies from where it was written, not from where it renders. The
wrapper's `<ng-content>` projects nodes its consumer wrote outside the provider, so they never see
the provider's `providers`. Nothing changes where `<ng-content>`'s content resolves.

A template is different. `NgTemplateOutlet` takes `ngTemplateOutletInjector`, and `'outlet'`
creates the view with the injector of the outlet itself. A node in that view resolves from the
outlet when its own declaration chain gives nothing. Without it, a named slot a wrapper forwards
into a provider reads the fallback too.

## Decision

**D1. The outlet's injector.** Every outlet of a template a consumer passed, a named, scoped,
`repeated`, `tested` or forwarded slot's, renders with `[ngTemplateOutletInjector]="'outlet'"`.
Content then reads context from where it renders, the nearest provider first, as on Vue. The
component that declares a template is an ancestor of the one that renders it, so the outlet's chain
holds the declaration's, and a key no ancestor provides still gives the fallback. The component's
own hoisted templates (ADR-0124, ADR-0125) are declared in the view that renders them and keep the
default injector.

**D2. `provides` and `wrapped`.** The analyzer sets `ComponentApi.provides` where a component's
setup calls `provide`. It sets `wrapped` on a slot the component renders inside a fill of a child
that `provides`, or of a child's slot that is itself `wrapped`, at any depth, beside `repeated`,
`inFill` and `tested`, in the API and on the declaration. Every fill counts, named or default: a
named fill renders inside the provider too.

**D3. A `wrapped` default slot is a template on Angular,** `ng-template[uf<Component>Default]`, as
a `repeated` or `tested` one is. Its outlet renders under the provider with D1's injector. Other
targets read neither flag, so their output doesn't change.

The corpus case `context/through-wrapper` pins each form: a default fill, a forward, an element
around the slot, a forwarded named slot, a wrapper of a wrapper, and a provider of the same key
around a wrapper, which the wrapper's own provider shadows.

## Consequences

**Positive:**

- Content passed through a wrapper of a provider reads the same value on all seven targets, in the
  browser and in the server's markup.
- A named slot forwarded into a provider reads its context on Angular too.

**Negative:**

- A `wrapped` default slot is part of the component's Angular API. A hand-written Angular consumer
  passes `<ng-template uf<Component>Default>`, and children passed as they are render nothing.
  Inkline's styled Dropdown Menu and radio group pay this. A component that stops calling
  `provide`, or stops rendering its slot inside a provider, turns its slot back into
  `<ng-content>`.
- A lookup in a consumer's template, like a transition region's, now finds the rendering side
  first.

## Alternatives considered

- **Every default slot passed into a child is a template.** Easier to predict, but every wrapper's
  Angular API changes, so hand-written consumers of almost every component wrap their content.
- **`tested` for the wrapper's form.** It also changes Qwik's `default$` and the fill marks React
  and Solid print, so six targets' output would change (P4).
- **The wrapper re-provides its child's keys on its host.** It needs every key known across files,
  and it reads the inner provider before Angular creates it.
- **A diagnostic.** Angular can support the form, so failing the build gives up a working component.
