---
"@unframework.dev/target-angular": minor
"@unframework.dev/target-qwik": minor
"@unframework.dev/ir": minor
"@unframework.dev/analyzer": minor
"@unframework.dev/target-react": minor
"@unframework.dev/target-solid": minor
"@unframework.dev/target-solid2": minor
"@unframework.dev/codegen": minor
---

Support testing and forwarding the default slot on Angular and Qwik, so `slots.default ? … : null` compiles and behaves the same on all seven targets. A default slot a component tests or forwards is now `tested` in the IR, and it's a template on Angular, `<ng-template uf<Component>Default>` read as `this.defaultTemplate()`, and the render prop `default$` on Qwik. Hand-written Angular and Qwik consumers of such a component pass the slot that way, since children passed as they are render nothing. The `default-slot-presence` cells are native, and their UF4001 errors are gone. Whether the default slot is filled is now read from what the consumer wrote: no children, only whitespace, `{null}`, `{undefined}`, `<></>` or a `default` member that returns one of these leaves it empty, and anything else fills it. Two compiled outputs change with that rule. On React, Solid and Solid2, a fill that renders nothing at run time, like a conditional, another slot's outlet or, on Solid and Solid2, a child component that renders nothing or an empty list, passed to a component that tests its default slot, now shows the filled branch. On Vue, React, Svelte, Solid and Solid2, `<X> </X>` no longer passes `" "` to any child. Astro now forwards the default slot into a child's named slot. `@unframework.dev/codegen` adds the `filledChildren` hook to `JsxDialect` and exports `jsxChildrenArray`.
