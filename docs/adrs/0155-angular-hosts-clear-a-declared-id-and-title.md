# ADR-0155: An Angular host clears an `id` and a `title` its component declares

- **Status:** Accepted
- **Date:** 2026-12-17
- **Plan:** §6 (Angular), §9 M3; P4, P6; ADR-0010, ADR-0056, ADR-0118, ADR-0130; amends ADR-0056
  (what the host clears) and ADR-0118 (a hand-written consumer's attribute on the host)

## Context

Angular sets the input that a plain attribute names, and keeps the attribute on the host too. So a
hand-written consumer's `<uf-panel id="filters" title="Filters">` gave the page two elements with
the `id` `filters`, the host first. A button's `popovertarget="filters"` found the host, which is no
popover, and opened nothing. The host's `title` applies to everything inside the component. The
consumer had to bind both, `[id]="'filters'"`, and nothing said so when it didn't.

The compiler's own output binds every prop (ADR-0056), so only a hand-written consumer sees this.

## Decision

A component's host clears `id`, `title` or both, where the component has a public input of that
name, as it clears `class`: `"[attr.id]": "null"`. Angular runs that binding in its first render,
after it has set the input, on the server and in the browser.

- **The inputs that count,** by their public name: a prop; a model, by its own name even where its
  binding has another (`{ alias: "title" }`); and a prop or a model passed on to the root component,
  boxed ones included (ADR-0130).
- **Every host counts,** one with a static `style` too.
- **A component with no such input keeps the attribute on its host,** since clearing it would lose
  the value. The consumer passes `[ufAttributes]="{ id: 'save' }"`, as ADR-0118 says.
- **Every other plain attribute** stays on the host, as before.

```ts
host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'", "[attr.id]": "null" },
```

## Consequences

**Positive:**

- A plain `id` or `title` works on a component that declares it, also in the server's markup before
  any script runs.

**Negative:**

- A selector that finds the host by either, like `uf-panel[title]`, stops matching.
- A consumer's `[attr.id]` on such a host is cleared at first, and comes back when its value changes.
  It never reached the input.
- Whether a plain `id` works depends on what the component declares, so the docs say both.

**Open:**

- Other plain attributes, like `role`, `aria-*`, `lang`, `dir` and `inert`, also stay on the host.

## Alternatives considered

- **Clear `id` and `title` on every host.** It loses one the component doesn't declare (P2).
- **Move the host's attributes onto the root.** ADR-0118 rejected it.
- **Declare `id` and `title` inputs on every component that takes fallthrough.** It would carry an
  undeclared one to the root, and it adds two inputs to every such component's API.
