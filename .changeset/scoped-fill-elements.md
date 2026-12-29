---
"@unframework.dev/target-solid": patch
"@unframework.dev/target-solid2": patch
---

Keep the elements of a scoped slot's fill on Solid when the child passes that call new props. Before, renaming one item of a list ran its fill again and replaced its elements, so a field in it lost its focus, text and caret, and a directive ran `unmounted` and `mounted`. Now the outputs pass a scoped slot's props as getters, and a compiled fill reads them through one parameter, `slotProps`, so its elements stay and a directive runs `updated`, as on the other targets. The slot's type stays the same, and a fill you write by hand keeps working: read `slotProps.item` in place of destructuring to keep its elements too. A condition on a negated slot, `{!slots.title ? null : <h2>…</h2>}`, also prints the slot's prop now, where the output named an undeclared `slots`.
