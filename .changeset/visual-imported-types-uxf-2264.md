---
"@unframework.dev/visual": patch
---

Stop `unframework visual` from listing `UF3035` for props a component does declare. When an example failed for any reason, and a component it renders takes its props type from another file, the report put those false errors before the real one, and the terminal could cut the real one off. Now `checkExamples` reads the types a component imports, so the report gives only the errors the example has, and a misspelled prop is still `UF3035`. A project may now see `UF7011` for an example that declares props, where the false errors hid it: remove the props from the example, and pass the values to the components it renders.
