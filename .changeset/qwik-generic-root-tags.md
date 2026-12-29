---
"@unframework.dev/target-qwik": patch
---

Type what falls through a generic root component on Qwik by every tag that component may render. Before, a component whose root is a generic component with a `<component is={ordered ? "ol" : "ul"}>` root took the attributes and the `ref` of an `<ol>` alone, so its output failed the type check with `TS2322` where it passes them on, and a Qwik app that type-checks as it builds couldn't build. Now its props type takes what both tags take, `Omit<PropsOf<"ol"> & PropsOf<"ul">, …>`, and its `ref` a signal of either element, for an imported root component, one in the same file and a chain of them.
