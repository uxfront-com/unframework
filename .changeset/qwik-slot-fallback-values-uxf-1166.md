---
"@unframework.dev/target-qwik": patch
---

Keep the page responsive on Qwik when a conditional hides a default slot's fallback that reads a value. A fallback like `{user ? <b>{slots.default?.() ?? user.name}</b> : null}` used to freeze the tab once `user` changed, through a loop in Qwik's render scheduler, and now takes the values it reads as parameters, `<Slot>{((user) => user.name)(user)}</Slot>`, so it holds no signal.
