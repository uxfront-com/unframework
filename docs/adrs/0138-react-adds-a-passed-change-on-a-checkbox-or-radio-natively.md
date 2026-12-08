# ADR-0138: React adds a passed `change` on a checkbox or a radio natively

- **Status:** Accepted
- **Date:** 2026-12-08
- **Plan:** §4.3 (Composition), §6 (fallthrough attributes, event semantics); P2, P4, P6, P7;
  ADR-0047, ADR-0053, ADR-0060, ADR-0118, ADR-0122, ADR-0136; amends ADR-0118 (the React listener
  rule for what falls through)

## Context

ADR-0118 passes a listener a parent puts on a component as the child's React prop. Where that prop
wouldn't keep the DOM's semantics on the element it lands on, the parent reports UF1002. So
`onChange` on a component whose fallthrough element is a checkbox or a radio was UF1002, and
Inkline's `ICheckbox` couldn't take a consumer's `change` in a `.uf.tsx` parent.

We checked React 19.2 in Chrome with native `click`, `input` and `change` listeners beside React's
`onChange`, on a checkbox and a radio, with and without an `onClick` that calls `preventDefault()`:

```
checkbox           native click / react onChange checked=true / native input / native change
checkbox, prevented native click / react onClick (prevents) / react onChange checked=true
radio              native click / react onChange checked=true / native input / native change
radio, prevented   native click / react onClick (prevents) / react onChange checked=true
```

React's `onChange` runs during the click, before `input`, and still runs on a prevented click,
where the DOM fires no `input` and no `change`. That's what `changeCommits()` in
`packages/target-react/src/events.ts` already says. So letting the prop through would make UF1002's
guarantee false.

## Decision

- **The parent listens natively (D1).** A `change` listener a parent passes a component, undeclared, goes native on React in one case. The element it falls through to is an `<input>` whose static `type` is `checkbox` or `radio`, and a `ref` on the component holds that element. The `type` the parent passes wins, since the rest spreads last (ADR-0118), and otherwise
  the element's own decides. A bound `type` and a `<component is>` root stay UF1002.
- **Through the child's `ref` (D2).** The parent prints no `onChange` prop. It passes the component
  a `ref` callback that adds the listener with `listen`, the `event-semantics` helper, declared once
  as an element's native listeners are (ADR-0047). A `ref` the parent puts on the same component is
  set by that callback, so the component takes one `ref`. Where the component is the parent's root,
  or the one its props' rest is spread on (ADR-0136), the callback joins the consumer's `ref`
  through `mergeRefs`, as a root's own `ref` does. Otherwise the consumer's `ref` in the rest,
  spread after the callback, would replace it. The child's output and its React props don't change.
- **Where a ref holds the element (D3).** `ComponentApi` gets `refFallthrough?: true`: a `ref` on
  the component holds the element its consumer's undeclared attributes and listeners land on. The analyzer sets it for a root element that takes them and for a rest spread on the root element. A root component or a rest spread on a component (ADR-0136) passes it on, where the component exposes nothing. A rest spread on an inner element and a component that exposes leave
  it out. The React target reads the same rule from the render of one of the module's own
  components.
- **A callback in place beside the child's own `change` stays UF1002 (D4).** Where the listener
  reads a list's row or a narrowed value, its callback is written in place, a new one each render.
  If the element has a `change` listener of its own, a render that listener causes replaces the
  callback mid-event, and the DOM runs neither the old listener nor the new one. That case is
  UF1002 with its own message.
- **Every other passed listener keeps ADR-0118's rule:** `change` on a text field, `select`,
  `focusin`, `focusout` and `beforeinput` stay UF1002.

```tsx
// Settings.uf.tsx
<Toggle label="Notify" onChange={(event) => change("notify", event)} />
```

```tsx
// React
const [toggleListeners] = useState(
	() => (element: Element | null) => listen(element, "change", (event) => change("notify", event)),
);

<Toggle label="Notify" ref={toggleListeners} />;
```

## Consequences

**Positive:**

- A consumer's `change` on a checkbox or a radio component runs as the DOM's on React: after
  `input`, once per toggle, after the component's own listener, and not on a prevented click.
- It needs no new capability and no new diagnostic. `event-semantics` is already emulated by
  `listen`.
- Hand-written React consumers of a built package keep passing `onChange` as React's prop.

**Negative:**

- The parent adds a `ref` to a component it gave none. A component that exposes, or whose rest
  lands on another element than its ref, can't take the listener, and stays UF1002.
- A list row's listener beside the child's own `change` stays UF1002 (D4).
- `@unframework.dev/ir` gets one optional field, so every `ComponentApi` with it set changes in the
  corpus's `ir.json` goldens.

**Open:**

- On Qwik, a consumer's listener that follows the component's own listener of the same event runs
  after an ancestor's listener of it, since Qwik awaits each handler of an element in turn. The
  `fallthrough/change-listeners` case keeps the components that listen to `change` themselves
  outside its form for that reason. A Qwik fix is its own issue.

## Alternatives considered

- **The child adds the listener.** The child would take `onChange` out of its rest and type it as a
  handler of the DOM's `Event`. That changes every such component's React props from React's `ChangeEventHandler` (against G2). It breaks hand-written React consumers that pass React's `onChange`, and changes the golden output of every child with a checkbox or a radio root.
- **Keep React's `onChange` and declare the difference (P4).** The listener would run before
  `input` and on a prevented click. Consumers would work around it on one target only.
- **Derive the ref's element from `refTag` and `fallthroughTag`.** Two matching tags don't show one
  element. A component whose root component's root is an `<input>`, with its rest spread on an
  `<input>` in that component's fill, has both tags on two elements.
- **Put the passed element on the parent's element paths.** ADR-0047 moves a synthetic listener of
  an event that an element on its path listens to natively. No element around a component has a
  synthetic `change`, since `changeCommits()` makes a `<form>`'s native already, so the paths are
  left as they are.
