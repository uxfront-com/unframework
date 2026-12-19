---
"@unframework.dev/target-vue": patch
"@uxfront/unframework": patch
---

Stop a Vue component from throwing when an inline handler on a child component reads a client global, as in `<Saver onSave={() => setTimeout(() => record("saved"), 0)} />`. The Vue output used to write that handler into the template, where Vue reads `setTimeout` from the component and throws `TypeError: _ctx.setTimeout is not a function`, so the timer never started. Now the handler moves to a script function the template names (`@save="onSave"`), with its parameter typed from the child's `defineEmits`, as a handler on an element already did. The same holds for a native listener passed to a component, like `onClick`. A handler the template can run stays in the template as before.
