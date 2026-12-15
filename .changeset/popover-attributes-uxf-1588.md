---
"@uxfront/unframework": minor
"@unframework.dev/ir": minor
"@unframework.dev/analyzer": minor
"@unframework.dev/codegen": minor
"@unframework.dev/target-vue": minor
"@unframework.dev/diagnostics": minor
---

Accept `popover`, `popovertarget` and `popovertargetaction` in a template, static or bound, on an element or on a component that passes them to its root. Each one was UF1002 on every target, since Vue's element types don't declare them, so a component could only set them from script once mounted. Now the server's markup holds them, and a button opens its popover before any script loads. `jsx-runtime` types them: `popover` takes `"auto"` or `"manual"` on every HTML element, and `popovertarget` and `popovertargetaction` go on a `<button>` or an `<input>`. They leave `UNDECLARED_ATTRIBUTES`. The Vue target writes them as an object, `v-bind="{ popover: 'auto' }"`, so its output type-checks with Vue's types as published. A Vue template of your own that writes `popovertarget` on a compiled component still fails vue-tsc under `strictTemplates`, until Vue declares it.
