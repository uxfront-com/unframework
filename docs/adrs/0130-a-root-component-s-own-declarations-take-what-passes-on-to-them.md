# ADR-0130: A root component's own declarations take what passes on to them

- **Status:** Accepted
- **Date:** 2026-12-01
- **Plan:** §4.3 (Composition), §5.6, §6 (fallthrough attributes), §9 M3; P2, P3, P4, P6, P7;
  ADR-0015, ADR-0047, ADR-0056, ADR-0072, ADR-0118, ADR-0122, ADR-0126; amends ADR-0118 (D1's
  root declarations, D5's API, and the `fallthrough` cells of Svelte, Angular, Astro, React, Solid
  and Qwik) and plan §5.6 (layer 1's targeted index signatures)

## Context

ADR-0118 lets what a consumer passes a component fall through to its root, and where the root is
another component, to that component, which places it by the same rule. But a name that root
component declares itself, a prop, a model or an event, was UF1002 ("not yet"). Vue and React
give such a name to the declaration: `onClick` on `Primary`, whose root `Base` emits `click`,
reaches `Base`'s event with its payload. The other targets typed what falls through as the root
element's attributes, so they treated `onClick` as a DOM click and a prop like `value` with the
element's type.

A design system wraps its own components all the time: a `PrimaryButton` whose root is `Button`
should take `Button`'s `tone`, `v-model:pressed` and `click` without declaring each again.

## Decision

- **Names pass on (D1).** In a component that keeps `inheritAttrs` and whose root is one
  component, the root component's props, models and events pass on to it, its own and what it
  passes on in turn, through a chain of root components. They join the component's API after its
  own, so a parent checks and lowers them as declared: UF3035, UF3036, UF3039, the did-you-mean
  suggestions and each target's lowering of a prop, a `v-model` and a listener all apply. A name
  the component declares itself, as a prop, a model, an event, a slot or an exposed function, is
  its own and passes on to nothing.
- **What the component sets itself (D3).** A prop or an event the component also sets on its root
  component passes on too, by ADR-0118's rule for attributes and listeners, which Vue follows for
  declarations. The consumer's prop wins wherever the consumer passes it, `undefined` included,
  and both listeners run, the component's own first. A prop the root component requires and the
  component sets is optional to the component's consumer.
- **What stays UF1002.** A model the component binds on its root component itself: the
  consumer's binding and the component's would be two owners of one value, which drift apart.
  And every name of a root component with type parameters: no target can give the consumer the
  type it means for the parameter, only its constraint. Each has a message of its own.
- **The API and the IR (D5).** `ComponentApi.forwards` holds what passes on, as the root
  component's API writes it, and `rootDeclarations` now holds only what stays UF1002, each with
  `through` and its `reason`. The lowering copies `forwards` onto `UfComponent.forwards`, out of
  `UfComponent.props`, so the targets that destructure their props keep the names in the rest
  that carries them on. A model's `default` joins `ApiMember`, which a component that passes the
  model on copies. No new capability and no new diagnostic code.
- **Layer 1 (plan §5.6).** Stock tsgo types a component by its signature and can't see its root,
  so a prop that passes on would be a false error in an author's editor. A stock component's
  attributes take any other name too (`UndeclaredAttributes`, `[attribute: string]: unknown`,
  intersected with the rest), so a name the component or an element types keeps its type. The
  compiler reports a name nothing takes (UF3035, with "Did you mean…?") and a literal outside a
  passed-on prop's union (UF3039). The content mapper (layer 3, ADR-0072) is where a passed-on
  prop gets its exact type in the editor.

Each target's cell:

| Target  | Names it passes on                                                                                                                                         | A prop it also sets                                                          | An event it also sets                                    |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------- |
| Vue     | `$attrs` carries them                                                                                                                                      | Native                                                                       | Native                                                   |
| React   | The rest carries them, typed `ComponentPropsWithRef<typeof Base>`                                                                                          | Left in the rest, spread after it                                            | Taken out of the rest, called after the own              |
| Solid   | The rest carries them, typed `ComponentProps<typeof Base>`                                                                                                 | A key test, `"tone" in props ? props.tone : …`, and `??` for a required prop | Split out, called after the own                          |
| Solid 2 | As Solid                                                                                                                                                   | Left in the rest: `merge` keeps an `undefined`                               | As Solid                                                 |
| Qwik    | The rest carries them, typed `PropsOf<typeof Base>`                                                                                                        | Left in the rest, spread after it                                            | Taken out of the rest, called after the own in one `$`   |
| Svelte  | The rest, typed `ComponentProps<typeof Base>`, and a model as `$bindable` with `Base`'s default, bound on `Base`                                           | Left in the rest, spread after it                                            | Taken out of the rest, called after the own              |
| Angular | An input, a model and an output each, typed through `Base`'s class (`ReturnType<Base["tone"]>`, `Parameters<Base["ufClick"]["emit"]>[0]`), bound on `Base` | A box, `{ value }`, absent until the consumer binds one                      | One template listener, `pressed.emit(); ufClick.emit(…)` |
| Astro   | The rest, `Props` typed `ComponentProps<typeof Base>`                                                                                                      | Left in the rest: Astro passes a component one props object                  | Dropped (UF4001, info), as any listener                  |

On Angular, an input can't tell no binding from one bound to `undefined`. So an input the
component sets on its root component itself reads `input<{ value: T } | undefined, T>(undefined,
{ transform: (value) => ({ value }) })`: its public type stays the root component's, and the
root takes the own value while the box is absent. A template can't leave a binding out, though,
so in a chain whose middle component sets the prop itself (`Wrap` renders `Accent`, which sets
`tone`), the outer component binds no `[tone]`, which would end the middle component's own value.
The analyser marks such a prop `held` on the API: the component sets it on its root itself, or
its root component holds it. Each component with a held prop boxes it, and declares a reserved
record input, `ufPassed`, which carries each box by name from the component above, so "not
bound" crosses any number of components: a component reads its own box, else the record's, and
one that only passes the prop on binds `[ufPassed]="{ tone: tone }"` on its root. `ufPassed`
joins `ufAttributes`, `ufListeners` and `ufElement` among the names UF2003 reserves, on every
component, so a name is reserved or not by its own source alone. A name passed on that clashes
with one of the component's own Angular names is UF2003, at the root component's tag, and is
declared once.

```tsx
// Base.uf.tsx: a prop, a model and an event of its own.
export default function Base({ text, tone = "plain" }: { text: string; tone?: Tone }) {
  const emit = defineEmits<{ click: [count: number] }>();
  const value = defineModel<string>("value", { default: "idle" });
  // …
}

// Primary.uf.tsx: its root is Base.
export default function Primary({ text }: { text: string }) {
  return <Base text={text} />;
}

// A parent: each name reaches Base's declaration, with Base's types.
<Primary text="Go" tone="loud" v-model:value={state.value} onClick={(count) => …} />;
```

## Consequences

**Positive:**

- A component can wrap another and take its API without declaring it again, on every target.
- A parent's checks see the names, so a misspelt `tnoe` gets "Did you mean `tone`?", and a
  wrong type fails each target's type-checker.

**Negative:**

- Angular's output grows by an input, a model or an output for each name passed on, and a box for
  each the component sets itself. A hand-written Angular consumer that passed `[ufListeners]="{
  click: … }"` still gets a DOM listener, and a `(ufClick)` binding now gets the root component's
  payload.
- On Solid, a prop the root component requires and the component sets reads `props.tone ?? …`,
  so a consumer's explicit `undefined` falls back to the own value there, where Vue passes the
  `undefined` on. No consumer may pass `undefined` for a required prop, as its type says.
- Stock tsgo no longer flags a misspelt prop on a component (`intial`), a listener in Svelte's
  casing (`onchange`), or a prop an `Omit` leaves out: the three probes move from `caught` to the
  blind spots, which pin the compiler's UF3035 for each. Until the content mapper lands, an
  author sees these as the compiler reports them, not as they type.
- Every `ir*.json` with a model's `default` or a component that passes names on changes, and so
  does the output of a component whose root component declares a name it doesn't.

## Alternatives considered

- **Keep UF1002 for a name the component sets itself.** Simpler, but a consumer's `tone="plain"`
  on a component that sets `tone` was a surprise, where the same attribute falls through by
  ADR-0118's rule. Declarations now follow that rule too.
- **Pass a generic root component's names on at its constraint.** It compiles, but gives the
  consumer `unknown` where it means its own type, so code type-checks against the wrong types.
- **Make the outer component generic too.** That writes type parameters the source never
  declared, which is a language change of its own.
- **Layer 1: keep the targeted index signatures.** Correct code would show a false error in every
  author's editor until the content mapper lands, which plan §5.6 rules out first.
- **Angular: a sentinel default for "not bound".** It needs a cast to keep the public type, where
  the box needs none.
- **Angular: a box in the input's write type (`Passed<T>`).** One input per name, but every
  hand-written consumer sees a helper class in the input's type.
- **Angular: `this.tone() ?? own`, with a declared difference.** The least code, but a consumer's
  explicit `undefined` would no longer win there, which undoes D3 on one target.
