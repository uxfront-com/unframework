---
"@unframework.dev/compiler": minor
"@unframework.dev/cli": minor
"@unframework.dev/codegen": minor
"@unframework.dev/ir": minor
"@unframework.dev/target-vue": patch
"@unframework.dev/target-svelte": patch
"@unframework.dev/target-astro": patch
"@uxfront/unframework": minor
---

Import a child component from a package in place of its output files. The config's new `imports` field maps a glob of `.uf.tsx` files, relative to `srcDir`, to a package specifier, in which `{target}` becomes the target's id, like `{ "headless/*.uf.tsx": "@inkline/{target}" }`. Every target imports the child's components, keys and types from the package by their own names, a default import included, and Angular imports the child's slot directives from it too. The compiler still reads the child's API from its source, and the build leaves the mapped modules' outputs out of the tree and the barrel. `unframework build --config <file>` loads another config file, so one project can build both outputs. `compile()` takes the mapping as `childPackage`, and `ModuleImport` has a new `package` field.
