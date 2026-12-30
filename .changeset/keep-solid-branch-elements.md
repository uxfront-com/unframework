---
"@unframework.dev/target-solid": patch
"@unframework.dev/target-solid2": patch
---

Keep a Solid branch's elements when a condition inside it only tests the value the branch narrowed. A branch like `{entry.kind === "gap" ? <span>…</span> : <PageButton page={entry.page} active={entry.page === current ? "true" : "false"} />}` compiled to a keyed `<Match>`, which Solid builds again for every new `entry` object, so a control people pressed lost its focus when its parent passed the list again. It did so for such a condition in an element's attribute, class or text, and since `@unframework.dev/target-solid` 0.7.6 in a component's props too. Now the branch is keyed only where an operand of a condition inside it reads a value that condition tests, as in `user.nick ? user.nick.trim() : "none"`, which TypeScript has to narrow. Every other branch reads the latest value through its accessor, `narrowed().entry.page === props.current`, and keeps its elements, their focus and their state. It changes no exported name.
