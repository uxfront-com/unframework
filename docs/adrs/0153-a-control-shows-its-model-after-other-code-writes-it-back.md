# ADR-0153: A control shows its model after other code writes it back

- **Status:** Accepted
- **Date:** 2026-12-17
- **Plan:** §4.3 (Events, Two-way binding), §6, §9 M2 and M3; G2, P1, P2, P4, P6, P7; ADR-0054,
  ADR-0121, ADR-0146, ADR-0150, ADR-0152; amends ADR-0054 (what a bound control, and a component's
  `v-model:<name>`, show on Angular and Qwik) and ADR-0150 (its helper on Angular, and the limit
  it left)

## Context

ADR-0150 shows a text field its model again after the field's own listener wrote it back. Other code
writes a model back too: a watcher, a listener on an element around the control, a component's
consumer, the own listener of a checkbox, a radio or a `<select>`. One render covers the control's
write and that one. Angular and Qwik compare the bound value with the one they set last, never with
the control, so they set nothing and the control keeps what the person entered.

A component's `v-model:<name>` fails the same way. The parent passes the child the value it passed
last, so the child never hears that its model was written back.

## Decision

On Angular and Qwik, a control shows its model again after any write that the compiler can see.

**Which models.** `writeBacks(component)` in codegen returns the `v-model`s whose state the
component's code can write again before the next render. Every writer counts, but for a DOM listener
whose event starts a new action: `click`, `dblclick`, `auxclick`, `contextmenu`, `keydown`,
`keypress`, `beforeinput`, `paste`, `copy`, `cut`, `drop`, `wheel`, and the mouse, pointer, touch and
drag events. Those come after the last render, or before the control writes. They count in three
places:

- **`click` and `dblclick`, for a lazy field.** Enter commits it and clicks the form's submit button
  in one task.
- **`click` and `dblclick` on, around or inside a checkbox, a radio or a `<select>`.** An open list
  fires `click` right after `change`.
- **Any event on or around a component with a `v-model:<name>`,** since the component may write its
  model on that event.

A function that the code passes on uncalled, as `addEventListener` takes one, may run at any time, so
what it writes counts too.

**Angular.** The listener that writes the model ends with `showModel`, a member that the shared
`injectShowModel` returns. It waits for `afterNextRender`, then sets the control where it differs
from the model. A field the person has typed in since is left alone. A component's `v-model:<name>`
ends with `showChildModel`, from `injectShowChildModel`, which hands the child's own model the
parent's value again. Both replace ADR-0150's `showModelText`.

**Qwik.** The handler remembers the control in a signal before it writes. A task that tracks the
model then calls the shared `showModel`, also where the model ends as it began. The parent can't
reach a child's control, so for a `v-model:<name>` the shared `passModel` passes the child what it
wrote for one render, and then the model.

```html
(input)="this.note.set(noteField.value); this.showModel(noteField, this.note)"
```

```tsx
const noteControl = useSignal<HTMLInputElement>();
useTask$(({ track }) => {
	showModel(noteControl.value, track(note));
});
```

## Consequences

**Positive:**

- A model can be corrected from a watcher, a listener anywhere or a consumer, and the control shows
  it (`models/write-back-*`, and the shapes of codegen's `test/write-back-shapes.ts`).
- A writer that no one thought of counts by default.
- A component whose code writes no model back is as it was.

**Negative:**

- A component gets the code where the compiler can't tell when a write runs, as from a component's
  own event or an exposed function. It does nothing where it isn't needed.
- On Qwik, the parent of such a `v-model:<name>` renders once more after each edit.
- A button's `onClick` doesn't count for a text field. Where a script calls the button's `click()`
  during the field's event, the field keeps the typed text.
- React and Vue keep what the person entered in a few places of their own, which the semantics page
  names.

## Alternatives considered

- **A list of the writers that count.** It misses every writer it doesn't name.
- **Every write, with no exception.** Each form with a Reset button would get the code (G2).
- **An Angular directive or effect on every field.** It puts an attribute and an import on fields
  that never need them (G2).
- **`detectChanges()` between the two writes on Angular.** A watcher runs inside it, so it fixes only
  listeners.
- **Waiting for `nextTick()` in Qwik's handler.** A listener's or a watcher's code may load later.
- **A `ref` on each control on Qwik.** In a list, one `v-model` prints many controls.
