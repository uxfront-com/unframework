---
"@unframework.dev/target-qwik": patch
---

Keep the attributes, `class`, `style` and ref a consumer passes to a component whose root is a child it forwards its default slot into, as in `<Leaf class="tag">{slots.default?.()}</Leaf>`. The Qwik output used to drop them from both of the branches it prints for a filled and an empty forward, with no warning; now both branches take them, as the other targets already do.
