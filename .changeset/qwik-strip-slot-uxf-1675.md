---
"@unframework.dev/target-qwik": minor
"@uxfront/unframework": minor
---

Stop passing a Qwik slot under a prop name that an app's Qwik build strips. Before, a parent filled a slot named `action` as `action$={() => …}`, and Qwik's Vite plugin turned that fill into a no-op in the app's client build, so it rendered nothing and its call threw `Code(Q14)`. Now the slot's prop is `actionSlot$`, in the component's `<Name>Slots` interface and in every fill. A slot whose own name starts with a stripped name, like `route`, `server` or `client`, is `slot<Slot>$`, like `slotRoute$`, and two slots that would share one prop are UF1002. Every other slot keeps `<slot>$`. **Breaking:** a Qwik consumer that passed `action$` to a compiled component passes `actionSlot$`.
