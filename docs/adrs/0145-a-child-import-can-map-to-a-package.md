# ADR-0145: A child import can map to a package

- **Status:** Accepted
- **Date:** 2026-12-14
- **Plan:** §4.3, §8.1, §8.3, P2, P5, P8; ADR-0053, ADR-0054, ADR-0067, ADR-0076; amends ADR-0053
  and ADR-0076

## Context

A component imports a child by a relative path that ends in `.uf.tsx`, and each output imports the
child's output at that path (ADR-0053). So an output only works beside its children's outputs.

A design system can ship its base components as a package and copy its styled components into an
app as code. The copied styled Button imports `../headless/IButtonBase.vue`, which resolves to a
file the app doesn't have. The base lives in `@inkline/vue`, and the copy needs to import it from
there. Rewriting the import after the build would edit the compiler's output, and copying the base
too would give the app two copies of every base component.

The same project also needs the relative output, for the package itself. So one project builds
twice, once with each kind of import.

## Decision

- **`imports` in `unframework.config.ts`:** an object of package specifiers by glob. Each glob is
  relative to `srcDir` and ends in `.uf.tsx`, and `{target}` in a specifier becomes the target's
  id: `{ "headless/*.uf.tsx": "@inkline/{target}" }`. The first glob that matches a module maps
  it. `resolveConfig` reports UF7002 for a glob that doesn't end in `.uf.tsx` or starts with `./`
  or `/`, and for a specifier that's empty or a path.
- **`compile()` takes `childPackage(file, target)`.** For each `.uf.tsx` import, it gives the
  package's specifier, or `undefined` for the output files. `compile()` sets the answer on the
  import as `ModuleImport.package`, for each target, after the `ir` hooks. The analysis and the
  `ir` hooks never see it.
- **The output imports everything of the module by its own name from the package:** each
  component, a default import included, each injection key, each type and Angular's slot
  directives. The child's API still comes from its source, through the resolver.
- **`unframework build --config <file>`** loads another config file, so one project builds both
  outputs. A second config can spread the first.
- **The build leaves the mapped modules out.** Their outputs, and their lines in the barrel, aren't
  written, since the package ships them. A child outside `srcDir` that a glob maps is no error.
- **Only `build` and `check` read it.** `unframework test`, `visual` and `preview` import every
  child from its file, so the harness runs the components it built.

```ts
// unframework.registry.config.ts
import base from "./unframework.config.ts";

export default {
	...base,
	outDir: "registry",
	imports: { "headless/*.uf.tsx": "@inkline/{target}" },
};
```

`import IButtonBase from "../headless/IButtonBase.uf.tsx"` becomes
`import { IButtonBase } from "@inkline/vue"` in the Vue output.

## Consequences

**Positive:**

- A copied component imports its base from the package that ships it, with no edit to the output.
- One source tree gives both outputs, and the compiler still checks each use of a child against
  its API.

**Negative:**

- The package has to export every name the outputs import. The barrel exports each component by
  its name, and the package adds its keys, its types and Angular's slot directives.
- The mapped output isn't tested in the corpus, whose cases have no config. The CLI's tests and the
  compiler's cover it.
- `ModuleImport.package` is the one IR field that differs between targets.

## Alternatives considered

- **Rewrite the imports after the build.** It edits the compiler's output in another tool, which
  then has to know each target's import form.
- **A re-export file at the child's path.** Svelte refuses a module whose default export is a
  re-export (`module_illegal_default_export`).
- **Map `.uf.ts` modules too.** Each target prints a composable's or a directive's import in its own
  form, and nothing asks for it yet. A glob must end in `.uf.tsx`, so none is ignored in silence.
