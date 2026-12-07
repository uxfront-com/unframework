# ADR-0136: The props' rest spreads on one child component

- **Status:** Accepted
- **Date:** 2026-12-07
- **Plan:** §4.3 (Composition), §5.6, §6 (fallthrough attributes), §9 M3; P2, P3, P4, P6, P7;
  ADR-0054, ADR-0063, ADR-0118, ADR-0122, ADR-0126, ADR-0130; amends ADR-0118 (D1, D3 and D4 for
  a rest spread on a component, D5's API and the `fallthrough` and `expose` cells)

## Context

ADR-0118 D3 lets a component with `defineOptions({ inheritAttrs: false })` spread its props' rest
on one element, `<input {...rest} />`, outside any list and any slot's fill. A spread on a
component was UF2001, and so was a spread inside a fill.

A design system builds its styled form controls from headless parts. Inkline's styled `ISwitch`
renders a headless `ISwitchBase`, whose root is the `<label>`, and puts the headless
`ISwitchControlBase`, whose root is the `<input>`, in its default slot. The Open Components rule
`switch/control-attributes` (Must) puts a consumer's attributes, listeners and ref on the
`<input>`, and its `class` and `style` on the root.

With the rest limited to an element, the only way there is to render the `<input>` in the styled
component again. That repeats the headless control's behavior in every styled form control:
Checkbox, Radio Group, Input, Textarea and Field have the same need.

## Decision

- **Where the rest goes (D1).** With `inheritAttrs: false`, `{...rest}` goes whole on one element
  or one component, the **rest target**. A second spread, a spread in a list, a spread on
  `<component is>` and a rest without `inheritAttrs: false` stay UF2001.
- **Fills (D2).** A rest may sit in a slot's fill where its child renders that slot once at most,
  and so does every fill around it. That holds where the child's API is read, it has an `ApiSlot`
  for the slot, and the slot isn't `repeated` (ADR-0126). A fill of a `repeated` slot, of a slot the child
  doesn't declare, and of a child whose API can't be read stay UF2001, which names the slot or
  the child. The rule holds for an element and a component alike, so
  `<Shell><input {...rest} /></Shell>` compiles too.
- **A component target (D3).** The component takes what the rest holds as if a consumer passed
  it, and places it on its own fallthrough element by ADR-0118's rules:
  - The root keeps the consumer's `class` and `style`, merged as ADR-0054 merges them, and the
    rest carries neither. The root keeps the scope attributes too (ADR-0063). So the root is one
    element or one component, other than the rest target (UF2001).
  - A `ref` on the component, where it exposes nothing, holds the rest target's `refTag` element,
    through the target's chain of root components. Where the target exposes functions, a ref is
    UF3046, as for an exposing root (ADR-0118 D4). A `ref` of the component's own on the rest
    target is UF1002: the rest carries the consumer's there.
  - A name the target declares, a prop, a model or an event, that the component doesn't declare
    is UF1002 at the consumer, as ADR-0118 D1 first ruled for root components.
  - A target with no fallthrough element of its own is UF2001 at the spread, which says why: a
    fragment or other root, a `<component is>` root, or `inheritAttrs: false` and no rest.
- **The element form doesn't change (D4).** `<input {...rest} />` keeps `class` and `style` in the
  rest and the ref on the root, so no output that compiled before changes.
- **The API and the IR (D5).** A component takes a `Rest` attribute, whose capability is
  `fallthrough`, so a target whose cell is unsupported reports its UF4xxx with no new code.
  `ComponentApi.fallthroughTag`, `fallthroughOwn` and `refTag` are the target's own, which
  `fillRootComponents` reads once every API is known. `ComponentApi.restRef` marks a component, or
  a chain of root components above it, whose ref holds the rest target's element, so Vue's parent
  reads it from what the component exposes instead of its `$el`. `ApiRootDeclaration.reason` takes
  `rest`. No new capability and no new diagnostic code.

Each target's cell:

| Target  | The rest on the component                                                                         | `class` and `style`                      | The ref                                                                     |
| ------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------- |
| React   | The props' rest, `{...restAttributes(attributes)}`, typed `ComponentPropsWithRef<typeof Control>` | Destructured and merged into the root    | Stays in the rest, React 19's `ref` prop                                    |
| Vue     | `v-bind="restAttrs($attrs)"`, `$attrs` without `class`, `style` and `data-uf-*`                   | `v-bind="rootAttrs($attrs)"` on the root | The component exposes `ufElement`, its child's `$el`, and a parent reads it |
| Svelte  | `{...restAttributes(rest)}`                                                                       | Destructured and merged into the root    | `bind:ref` on the child                                                     |
| Angular | `[ufAttributes]` and `[ufListeners]` bound on the child                                           | Bound on the root, as ADR-0054           | `ufElement` reads the child's `ufElement` through a `viewChild`             |
| Solid   | `splitProps` out of the rest, `{...restAttributes(rest)}` (Solid 2: `omit`)                       | Split out and merged into the root       | Stays in the rest                                                           |
| Qwik    | `{...restAttributes(attributes)}`                                                                 | Destructured and merged into the root    | Stays in the rest, a signal the child's root takes                          |
| Astro   | `{...withoutScope(attrs)}`                                                                        | Destructured and merged into the root    | Inert: Astro has no `interactivity` (UF4001, info)                          |

```tsx
// Toggle.uf.tsx
export default function Toggle({ size, label, ...rest }: { size: "sm" | "lg"; label: string }) {
	defineOptions({ inheritAttrs: false });
	return (
		<ShellBase class={`toggle toggle-${size}`}>
			<ControlBase class="toggle-field" {...rest} />
			<span>{label}</span>
		</ShellBase>
	);
}

// A parent: the `id` and the ref land on ControlBase's <input>, the class on ShellBase's <label>.
<Toggle ref={toggle} size="sm" label="Toggle" id="toggle" class="wide" />;
```

## Consequences

**Positive:**

- A styled form control can compose its headless control and still give the control a consumer's
  attributes, listeners and ref, which `switch/control-attributes` requires.
- A parent's checks see the target's element, so a misspelled attribute or an event that is no DOM
  event is still reported.

**Negative:**

- Vue's output grows by a template ref and a `defineExpose` in each component whose ref holds a
  child's element, and in each root component above it. A hand-written Vue consumer reads
  `ufElement` there instead of `$el`.
- Astro drops the consumer's listeners and ref, as it drops every fallthrough listener and ref
  (ADR-0118 D2, D4).

**Open:**

- A name the rest target declares doesn't pass on to it (UF1002). Passing it on as ADR-0130 does
  for a root component needs Angular's boxes and `ufPassed` for a component that isn't the root.
- A ref in the element form still holds the root (D4). Making it follow the rest would change
  outputs that compile today.

## Alternatives considered

- **Let the author place `class` and `style` on the root.** Reading `rest.class` is UF2001
  (ADR-0118 D3), and `class` can't be destructured from the props, so the source has no way to.
  The root keeps them by rule.
- **Render the `<input>` in the styled component.** It repeats the headless control's behavior,
  read-only, the `Enter` key and React's change, in every styled form control, and Inkline's rules
  forbid working around the compiler.
- **A component-only exception for fills.** One rule for an element and a component reads better,
  and the element lowering doesn't change, only where it may sit.
