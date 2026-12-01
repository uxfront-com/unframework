---
"@uxfront/unframework": minor
"@unframework.dev/ir": minor
"@unframework.dev/analyzer": minor
"@unframework.dev/codegen": minor
"@unframework.dev/target-qwik": minor
---

Render a default slot on Qwik in each place where a component renders it: in each row of a list, in two places at once like a header and a footer, in both branches of a `<Transition>` while one leaves, and inside a fill its child renders. Qwik's `<Slot />` projects a parent's content once, so it used to show the fill in one of those places only, and inside a child's fill it showed the child's content instead.

The analyser now marks a slot the component renders inside a named or scoped fill of a child `inFill`, on `SlotDeclaration` and on `ApiSlot`, beside `repeated`, so a parent in another file reads it too. On Qwik, a `repeated` or `inFill` default slot is the render prop `default$`, as a scoped default slot is, and a parent fills it with `default$={() => …}`. A `<component is>` whose candidates take the default fill differently is one tag per candidate, each with only the fill it takes.

Codegen's JSX dialect takes an optional `defaultFillAsProp` hook, which the Qwik dialect sets. ADR-0128 records it. The other six targets' outputs don't change.

A hand-written Qwik consumer of a component whose default slot is `repeated` or `inFill` now passes its content as `default$`, since children passed as they are render nothing. A component that renders its default slot once, outside any fill a child renders, keeps `<Slot />`.
