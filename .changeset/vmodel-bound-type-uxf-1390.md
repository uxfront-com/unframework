---
"@unframework.dev/analyzer": minor
"@unframework.dev/diagnostics": patch
---

Bind `v-model` on an `<input>` whose bound `type` is typed as a union of text types, like `<input type={type} v-model={value.value} />` with `type: "password" | "text"`. Every target binds the value as text, so switching the type keeps the element, its value and the focus. A bound `type` that may be a checkbox, a radio, a number or any string stays UF3042, whose message now names the type that fails. A `value` beside a bound text-like `type` gets UF1002's advice to bind it with `v-model`.
