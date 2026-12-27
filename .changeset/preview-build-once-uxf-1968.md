---
"@unframework.dev/compiler": minor
"@unframework.dev/type-oracle": patch
"@unframework.dev/unplugin": patch
"@unframework.dev/visual": patch
---

Build a large project's static preview several times faster. Before, `unframework preview build` compiled each example again every time it read it, and analyzed the same child components again for every module that used them, so each component you added made the others slower to build. Now each example is rewritten once and each child is analyzed once. The site it writes stays the same. `createProject` now keeps what it read of a file until you call `update` with that file. `createFileResolver` takes a new option, `immutable`, for files that don't change while you use the resolver. With it, each file is read once. `unframework preview` now stops with the system's error on an example file it may not read. Before, it listed the example with no controls. The syntactic type oracle also tries a file again after a read that failed.
