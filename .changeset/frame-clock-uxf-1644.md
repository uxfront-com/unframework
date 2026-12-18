---
"@unframework.dev/testing": minor
---

Run a browser page's animation frames on a clock the harness drives. A settle waited two real 16 ms frames, so pages spent most of their time waiting. Now the setup replaces the page's `requestAnimationFrame` and `cancelAnimationFrame`, and a settle runs every queued callback in a task of its own at once, after laying the page out. Between settles, the browser's next real frame runs them. A wheel input, a screenshot and a page that holds a `ResizeObserver` or an `IntersectionObserver` still wait real frames. `UF_FRAMES=real` keeps the browser's frames everywhere: `resolveHarnessMode` reads it and returns it as `frames`, `createHarnessRun` passes it to the `ufHarness` context, and the new `FrameMode` type names its two values.
