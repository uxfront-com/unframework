# ADR-0155: React writes a bound field before the listeners around it

- **Status:** Accepted
- **Date:** 2026-12-17
- **Plan:** §4.3 (Events, Two-way binding), §6, §9 M2 and M3; G2, P1, P2, P4, P6, P7; ADR-0047,
  ADR-0054, ADR-0121, ADR-0149, ADR-0150, ADR-0153; amends ADR-0054 (where React writes a text
  field's `v-model`), ADR-0149 (its React rows) and ADR-0150 (how a React field shows a `ref` that
  the component's own code writes)

## Context

ADR-0149 settled the order on the field itself: the write, its own listeners, then its consumer's. A
listener on an element around the field, like a form's, comes after those in the DOM. On React it ran
before the write in three places, so it read the old value, and the write then replaced what it had
corrected:

- **A text field, with an `onInput` around it.** React dispatches every `onInput` before any
  `onChange`, and only a root field wrote in `onInput`.
- **A `lazy` field with no `change` listener of its own.** It wrote as it lost focus. The browser
  fires `change` before `blur`.
- **A `<select>`, with a `change` listener around it.** That listener is native (ADR-0047), and React
  runs the select's `onChange` later, at the app's root.

A modified or number field had a second cause. `useModelText` changes its text when a render brings a
new value, and a model that goes `""`, `5`, `""` in one event brings none. ADR-0150 repaired that at
the end of the field's own handler, before a listener around the field runs.

## Decision

On React, a `v-model` is written before every bubble listener of its event: the field's own, its
consumer's, then those of the elements around it, from the inside out.

| The control                  | It writes                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------ |
| A text field, a `<textarea>` | In `onInput`                                                                   |
| A number or range input      | In `onInput`, through `useModelText`                                           |
| A `lazy` field               | In its native `change` listener, through `useModelDraft`, first                |
| A `<select>`                 | In `onChange`, as before, and the element around it hears it in its own too    |
| A checkbox, a radio          | In `onChange`, as before. React fires it on `click`, before the DOM's `change` |

- **`onInput` for every text field**, not only for a root. A listener in a parent component or in
  hand-written React reads the new value too.
- **One rule for `lazy`.** `useModelText` loses its `lazy` option and its write on `blur`. Enter
  commits every lazy field, as on Vue.
- **The element around a select adapts, and the select doesn't.** An element that listens to `change`
  hears a `<select>` in React's own dispatch and everything else natively. A shared helper,
  `fromSelect`, tells the two apart. It applies to a bubble `change` listener on any element but an
  `<input>`, a `<textarea>` or a `<select>`. A select's own `onChange` is then never made native.
- **On a root that listens this way,** a React consumer's `onChange` comes out of the props' rest and
  runs last, as any prop the root listens to does (ADR-0118).
- **`useModelText` takes `owned: true`** where the model is the component's own `ref` and its code
  writes it. The hook then counts the field's write as the value it last showed, so the next render
  differs from it, and the hook shows the model. It's never passed for a `defineModel`: a parent may
  apply a change late, and the hook would wipe what the person typed. That field keeps ADR-0150's
  function at the end of its handler.

```tsx
const [formListeners] = useState(
	() => (element: Element | null) =>
		listen(element, "change", (event) => {
			if (!fromSelect(event)) formChange(event);
		}),
);

<form
	ref={formListeners}
	onChange={(event) => {
		if (fromSelect(event)) formChange(event);
	}}
>
```

## Consequences

**Positive:**

- A form or a fieldset can read and correct any field in it, in the same component or around a child
  component, with Vue's result (`models/listener-around`, `models/write-back-ancestor`).
- React commits a lazy field at one time, when Vue does. A watcher's correction shows after Enter
  too.

**Negative:**

- The output says `onInput` where most React code says `onChange`.
- A React test that fires a lone `change` event on a text field, as Testing Library's
  `fireEvent.change` does, no longer writes the model. It needs `input`. One that fires a lone `blur`
  on a lazy field needs `change`.
- Each lazy field gains a `ref`.
- A lazy field on a `defineModel` shows the old value after it commits, until a React parent that
  applies the change late does so. `useModelText` kept the typed text there. A plain text field
  already does this, as any controlled React input does.
- An element that listens to `change` gains an `onChange`, whether or not a select is inside it.
- A `<select>` that React didn't render, like one from `innerHTML` or another library, no longer
  reaches a `change` listener around it. React gives no public way to tell it apart. The semantics
  page names it.
- A modified or number field on a `defineModel` keeps the typed text where a listener around it, or
  around the component, writes the old value back. The listener and the model are right. The
  semantics page names it.

## Alternatives considered

- **`onInput` only for a field with an `onInput` around it in the same component.** A field inside a
  child component, as in a form library, would still be late.
- **Keep the lazy write on `blur`.** It comes after every `change` listener. ADR-0149 kept it to
  spare those fields a `ref` and a new commit time. The new time is Vue's.
- **Write a select on its native `change`.** Every bound `<select>` would lose `value` with
  `onChange` for a `ref` and a draft (G2). A consumer's `onChange` on a component whose root is the
  select would still run after a listener around it.
- **Write a select in `onInput`.** It fires before `change`, but a listener of `input` would read the
  new value, where Vue's reads the old one.
- **Hear text in the surrounding element's `onChange`, as a select.** A hand-written parent's
  `onInput`, and one passed to a wrapper component, would still run first.
- **`flushSync()` after each write.** It breaks a parent that applies a model's change late, and
  renders once more per key.
