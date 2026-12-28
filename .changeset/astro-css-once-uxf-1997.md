---
"@unframework.dev/codegen": minor
"@unframework.dev/target-astro": patch
"@unframework.dev/visual": patch
---

Load a styling engine's stylesheet once in `unframework preview build`, for all of a project's Astro renders. Before, the build loaded the sheet again for every example and component that imports it, so an engine like Styleframe built its whole CSS hundreds of times in a large project. Now a render uses the sheet that's already loaded, and the engine builds it again only when its plugin invalidates it. The dev preview and the tests still load the sheet on each render, so they see your edits. `ToolchainContext`, which `@unframework.dev/codegen` exports, takes an optional `immutable`, `false` by default, that says a project's files don't change while its toolchain runs.
