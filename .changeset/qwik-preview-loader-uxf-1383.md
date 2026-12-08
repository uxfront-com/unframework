---
"@unframework.dev/target-qwik": patch
---

Keep Qwik's event loader in a built Qwik preview, so an example's handlers run. `@qwik.dev/core` leaves its loader off its `sideEffects` list, so a production build dropped the toolchain's import of it: a click changed nothing, and a form whose `onSubmit` calls `preventDefault()` submitted natively and reloaded the frame. The toolchain's Vite configuration now marks the loader as having side effects. The dev server and `unframework test` already kept it.
