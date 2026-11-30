---
"@unframework.dev/target-angular": patch
---

Report a binding in a `<component is>` case that Angular binds nothing in. A case whose element holds `{{` in a static attribute, like `<component is={href ? "a" : "button"} href={href} title="a {{ b }}">`, is printed in Angular's `ngNonBindable` region (ADR-0037).

A binding on that element or inside it used to fail the Angular target with an internal error (UF9001). It is now UF1002 at the binding. The other targets compile it as before.
