# @unframework.dev/compiler

The Unframework compiler (plan §5.1):

```ts
import { compile } from "@unframework.dev/compiler";

const result = await compile(source, {
	filename: "src/Hello.uf.tsx",
	targets: ["react", "vue", "svelte", "solid", "angular", "qwik", "astro"],
});
result.outputs.vue; // [{ path: "Hello.vue", contents: "<template>…</template>\n" }]
result.diagnostics; // sorted, with stable UF codes
```

`compile()` runs the passes in order: parse (oxc), analyze and lower into IR, the `ir` plugin hook,
the capability check for each target, each target's `emit`, the `output` plugin hook, and
formatting (oxfmt). It's a pure function of the source and the options. It throws only for invalid
options (an unknown target name, two targets with one name). Every other problem is a diagnostic,
including a plugin or a target that throws, or returns or reports something malformed.

Hooks and targets receive the IR frozen, and a target's missing capability cell counts as
unsupported. Two output files whose paths differ only in case are reported, since they collide on
macOS and Windows.

The `resolve` option gives each imported `.uf.tsx` module's public API (ADR-0053). The analyzer
lowers a parent's components by that API. `createFileResolver({ root, readFile, typeOracle })`
reads the file and analyzes its declarations (never its children's). It reads their types through
the type oracle over the same root (ADR-0067), and caches that by its contents and its shapes.

Without `typeOracle`, the file resolver reads a child's types from the child's module alone. An
import it can't resolve is UF1202, and a resolver that throws is UF9001.

The resolver's `stylesheet` reads each stylesheet the source imports (ADR-0063).
`createFileResolver` also reads a child's sheets for the scope id its API carries, and caches by
their text too. A sheet it can't read is UF5005.

The resolver's `module` reads each shared `.ts` module the source imports or re-exports from, a
type re-export alone included (ADR-0070). A specifier without an extension names its `.ts`.

`createFileResolver` follows its relative imports through every `.ts` module they reach, each
once. It notes the first framework or `@uxfront/unframework` import (UF1204) and the first relative
import it can't read (UF1202). A value import of a module it can't read, or without a resolver, is
UF1202.

Each output tree beside a component's files holds a copy of every module the source reaches,
unchanged, at its path relative to the source. Neither the hooks nor formatting see it, and `owners`
leaves it out.

A copy named like a component's output file, without the extensions (an output imports
`./CardIcon`, and `./card-icon` on Angular), is UF1104 at the import that reaches it. That holds
for the module's own components and every child it imports, and it withholds the module from every
target.

After the `ir` hooks, `compile()` runs the codegen scoper once per sheet of the module the targets
emit from. A selector it rejects (UF5004, in the sheet's file) withholds the module from every
target, as an analyzer error does.

On every target, a styled component's files end with its scoped sheet, `<source>.css`
(`Button.uf.tsx.css`). That's its sheets, scoped and joined in import order. The `output` hooks see
it, and formatting keeps it as printed.

`CompileResult.owners` names the component each output file is written for, by target, and the
unplugin loads files by it. The sheet is no component's module, and `owners` leaves it out.

**Shared helper modules** (ADR-0121). A target puts each helper it emits for a missing primitive
through `EmitContext.helper`, into one module per helper: `_unframework/<file>` at the root of the
output tree. Each output imports it by a relative path.

`helperRoot` names that root, in the frame of `filename`: the source's directory or one above it.
It's the source's directory by default, so one compile's outputs are a complete tree. Any other
directory throws.

The modules follow the components and the copies, sorted and formatted, and each maps onto itself
under `sourceMap`. `owners` leaves them out, and `CompileResult.helpers` lists their paths by
target.

A module's text depends only on the target and the helper, so every compile that emits it writes
the same file. A caller that writes a tree writes each once, and it must write them beside the
components. A target that gives one module two texts is UF9001, and a shared module whose copy
would take a helper module's place is UF1104.

The `typeOracle` option is the type oracle (plan §5.5, ADR-0067). Before it analyzes, `compile()`
asks it for the shape of each type the analyzer reads (`shapeQueries`). The analyzer lowers props
from those shapes, so a props type may come from another file or a package. Its queries name files
relative to its root, as `filename` is.

Without it, `compile()` uses an in-process syntactic oracle over the one source. That oracle reads
no file, so an imported type is UF6001. An oracle that throws is UF9001.

`createSyntacticOracle({ root, readFile })` is the type oracle's syntactic adapter. It's re-exported
so a caller builds a file-backed one without another dependency, and the caller disposes of its
oracle. The oracle reads the source's file too, so it must hold the text `compile()` is given. A
caller that compiles an unsaved edit updates its oracle first.

`CompileResult.dependencies` lists what the compile read or looked for through the oracle: files
relative to its root, and packages as `pkg:<name>`, a package that isn't installed included, sorted
(ADR-0071). It also lists each shared `.ts` module the resolver read, and each `.uf.ts` module whose
composables the source imports, one that's missing included, named as `filename` is.

An oracle that answers `checkDirectiveValues`, as the tsgo adapter does, is asked once per module
that applies a directive with a value (`directiveValueQueries`). A value it says is of another type
than the directive takes is UF6007 (ADR-0109). The files its answer read join
`CompileResult.dependencies`, and the project graph keeps the answer in the module's key.

**Source maps** (ADR-0074). With `sourceMap: true`, each output file has a `map`, in version 3. Its
`sources` name the source relative to the file, and its `sourcesContent` holds it.

`compile()` anchors each file after the `output` hooks, from its own component's code, and carries
the map through formatting. The hooks never see a map, and a `map` a hook or a target returns is
dropped.

A copy of a shared `.ts` module gets an identity map, whose source is the copy itself. A scoped
sheet's map has no segments, since its text isn't this source's. Most of what the targets copy from
the source is mapped token by token, and each mapped token reads the same in both files. A run of
punctuation alone, a short run the output holds in several places and a target's own code stay
unmapped, so a frame there resolves to the nearest segment on its line, if there's one.

A map that can't follow formatting is UF9002, and the file comes without one. It means the
formatter broke, or a target or a plugin printed what oxfmt rewrites, like `title="don&apos;t"`. A
diff whose trace passes 256 MB is the warning UF9003, and the file comes without one too. A large
table of numbers that oxfmt rewrites makes a trace like that.

A file that doesn't parse stays as printed, with the map of what was printed. `format: false` keeps
the anchored map as it is. Maps don't change the files' text, and they never enter the golden files.

**The project graph** (ADR-0071). `createProject({ root, readFile, targets, typeOracle })` takes
the files `createFileResolver` does, and the options each compile takes except `filename` and
`resolve`. Its `compile(file)` compiles a module, named relative to `root`, through its own resolver
and the caller's oracle, and keeps the result. Its `helperRoot` is one directory for every module,
or a function that gives each module's from its file.

The result keeps its helper modules. The result leaves out the copies of shared `.ts` modules. Each
copy is its module's own node, and `copy(file)` gives it.

`copies(file)` gives a compiled module's copies at their paths relative to it, each with its
module's current text. With the result's outputs, they're what `compile()` emits (the unplugin's
golden guard reads them). The one exception is a copy named like a component's output: `compile()`
leaves that one out with UF1104.

Its `update(files)` tells the oracle which files changed, and reads again the copies among them.
Then it checks every compiled module that reaches a changed file, directly or not, along the
graph's reverse edges.

It compiles a module again only where a hash of its source and of every answer it was given
changed. Those answers are its children's APIs and the shapes they were read with, its stylesheets,
the files of its shared modules with the first import they can't read, its cycles and its own
types' shapes. So an edit that leaves a shape alone stops there.

A module's edges are every file those answers read, each missing `.ts` file a shared module imports
included. An update renews them even when the key holds. It returns the modules it compiled and the
copies that were added, changed or went.

`dependencies(file)` lists what a module read. A caller that changes a file without `update` gets
the last result.

A project's compiles call `readFile` once for each file and analyze each child once, until the next
`update` (ADR-0179). So after an edit, call `update` before you compile another module that reads
the file. A read that throws is tried again.

A `resolve()` or a `resolve.cycle()` has no `update` to rely on. It calls `readFile` once for each
file while one is in flight, and again in the next one. `createFileResolver` is a project's
`resolve`. Pass it `immutable: true` where the files don't change while you use it, as in a one-off
build, and it reads each file once for good.

**Cycles.** The resolver's `cycle` gives the files of the cycle of component edges an import
closes, from the importer back to it. A component edge is a value import of a component from
another `.uf.tsx` module. `compile()` asks it for each of the source's own component edges and
reports UF1205 at the import that closes a cycle.

UF1205 withholds the module from every target, as an analyzer error does. An injection key, a type
or a shared module imported back closes no cycle (UF2033's context pattern), and a component that
imports itself is UF1203's.

**Directives** (ADR-0099). A `.uf.ts` module may export directives beside its composables, and
its API lists them by name. `compile()` emits each exported directive with its target's
`emitDirective`, as it emits a composable, and reports UF1002 for a target without one.

**Composables** (ADR-0069). The resolver gives a `.uf.ts` module's API too: its `composables`,
each with its parameters' kinds and its members' kinds and flags. A caller's `Use` item is lowered
by them, so a caller's output never depends on a composable's body.

`compile()` also takes a `.uf.ts` source. Its IR holds the module's composables and no component.
Each target emits each composable with its `emitComposable`, formatted as a component's files are,
with `owners` naming the composable. The `output` hooks see none of it.

Every built-in target has `emitComposable`. It's optional for a third-party target. One without it
reports UF1002 at the composable, for that target, and emits nothing for it.

A capability that refines one the target can't support (a listener's options and semantics, and
`nextTick`, refine `interactivity`: codegen's `CAPABILITY_PREREQUISITES`) isn't reported again, so
Astro reports one inert listener once.

An `ir` hook's module must be valid IR (its schema and `checkInvariants`), and keep the analyzed
file and every span inside the source. It must hold only the expressions, setup code, functions
(their parameters, types, defaults, bodies, event controls and flags), type annotations, declared
events, type declarations and stylesheets with their scope id the analyzer produced for that
source.

Each of them stays whole (span, code and every reference with all its fields: a write stays a write,
a call a call). A plugin may move, copy or drop analyzed code, never write its own, since every
target copies that code into its output and the IR can't parse it (ADR-0032).

Each function stays in a place of its context and role, and each piece of code in a place of its
context and kind (statements or an expression). The analyzer judges client code by looser rules than
a getter or an initial value (ADR-0045), so a local function moved into a `computed` is refused. A
module that breaks any of this is UF8001, and the hook's result is dropped.

## Configuration

`loadConfig` and `resolveConfig` read a project's `unframework.config.ts` (plan §8.1, ADR-0076). The
bundler plugin doesn't call them: it takes explicit options.

```ts
import { loadConfig, resolveConfig } from "@unframework.dev/compiler";

async function readConfig(root: string) {
	const loaded = await loadConfig(root);
	// A file that failed to load leaves nothing to check.
	if (loaded.diagnostics.length > 0) return { config: undefined, diagnostics: loaded.diagnostics };
	return resolveConfig(loaded.raw, loaded);
}
```

`loadConfig(root, file?)` imports `file`, relative to `root`, or the first of
`unframework.config.ts`, `.mts`, `.js` and `.mjs` it finds in `root`. Node's type stripping loads a
TypeScript config, so a loader isn't needed. A project with no config file gets `raw: {}` and no
diagnostic, so it takes the defaults.

A file it can't import, or one with no default export, is UF7001. `loadConfig` reports it in its own
`diagnostics` and leaves `raw` as `undefined`, so read those first. `resolveConfig` would only say
that `undefined` isn't an object.

A `.ts` or `.js` file with no ES module syntax left once its types are stripped loads as CommonJS
unless its package sets `"type": "module"`. Node gives such a file an empty `default` only when it
exports nothing, and that counts as no default export. So does an explicit `module.exports = {}`,
since it reads the same. A CommonJS file that does export something keeps what it exports.

`resolveConfig(raw, origin?)` checks the config and applies the defaults. It's asynchronous, since a
Standard Schema may be. `origin` is what `loadConfig` returned: relative paths resolve against its
`directory`, and diagnostics name its `file`. Each one has a default: the working directory,
and `unframework.config.ts`.

| Field                 | Default     | Checked                                                                                              |
| --------------------- | ----------- | ---------------------------------------------------------------------------------------------------- |
| `targets`             | all seven   | a list of at least one built-in selector, none repeated (`solid@2` is `solid2`)                      |
| `srcDir`              | `src`       | a path that isn't empty, made absolute                                                               |
| `outDir`              | `dist`      | a path that isn't empty, made absolute                                                               |
| `targetOptions`       | `{}`        | each key a built-in name, each value through its target's schema                                     |
| `typeOracle`          | `syntactic` | `syntactic` or `tsgo`                                                                                |
| `strict`              | `false`     | a boolean                                                                                            |
| `package.targets`     | left out    | as `targets`, and each name also in `targets`                                                        |
| `package.resolveFrom` | left out    | a path, or a path per built-in name, each made absolute                                              |
| `preview.references`  | left out    | an object by name, each value a URL or a path, made absolute (`previewReferences`, ADR-0180)         |
| `preview.shells`      | left out    | a list of origins whose pages may send props, each exact or with a leading `*.` (ADR-0180, ADR-0183) |
| `preview.concurrency` | left out    | a whole number from 1 (ADR-0182)                                                                     |
| `vite`                | left out    | a function, kept as it is (ADR-0104)                                                                 |
| `liveFonts`           | `[]`        | a list of font family names that aren't empty (ADR-0105)                                             |

A field of the wrong shape, or one the config doesn't have, is UF7002. A name that isn't a built-in
target is UF7003, with a did-you-mean where one is close. Options a target's schema rejects are
UF7004, and options a schema returns replace the ones written.

A target without a schema takes no options, so any key under it is UF7004 too. No built-in target
declares a schema yet, so `react: { compiler: true }` reports "`react` declares no options" until
React declares that option.

`vite` and `liveFonts` are for `unframework test`, `visual` and `preview`, which
`@unframework.dev/testing` and `@unframework.dev/visual` read. `compile()`, `build` and `check`
ignore them.

`preview` is for `unframework preview build`, whose `--reference` takes its rules from
`previewReferences(values, directory)` too.

`DEFAULT_PASS_THROUGH`, the analyzer's default prefixes, is exported for the harness. The harness
declares the modules under them for Angular's compile.

Each message gives the field's JSON pointer, and `config` is `undefined` when there's any
diagnostic. A known field set to `undefined` counts as left out.
