# @unframework.dev/unplugin

The Unframework bundler plugin (plan §8.2). An import of a `.uf.tsx` file compiles it to one
framework's source with `compile()` from `@unframework.dev/compiler`. The source sits under a
module id that the framework's own Vite plugin claims, and that plugin finishes the job.

```ts
// vite.config.ts
import unframework from "@unframework.dev/unplugin/vite";
import vue from "@vitejs/plugin-vue";

export default {
	plugins: [unframework({ target: "vue" }), vue()],
};
```

```ts
import Hello from "./Hello.uf.tsx"; // a Vue component
```

`unframework(options)` returns two plugins, `[pre, post]`. Put them before the framework's
plugins.

On Vite you can leave `target` out, and the framework's plugin in your configuration decides it:

```ts
export default {
	plugins: [unframework(), vue()],
};
```

See [Target detection](#target-detection) for what it looks for.

## Bundlers

There's one entry per bundler unplugin offers, each with the same options: `./bun`, `./esbuild`,
`./farm`, `./rolldown`, `./rollup`, `./rsbuild`, `./rspack`, `./unloader`, `./vite` and `./webpack`.
`unframeworkUnplugin`, from the `.` entry, holds them all.

We test only Vite end to end. We trust the rest to work through unplugin's generic hooks
(ADR-0075), so a test only creates a plugin from each entry. Keep in mind that a module id still
needs a plugin of that bundler's to claim it, like a Vue plugin for `.vue`. We recommend Vite until
the other bundlers have been tried.

Only Vite detects a target, from its configuration's plugins, so every other entry throws without a
`target`.

`resolveId`, `load`, the watch edges and the guard are generic hooks. `watchChange` hands an edit
to the project's `update` as soon as the bundler reports it. unplugin maps no such hook onto
esbuild or Bun, so there the next load's comparison finds the edit. Only what Vite alone has sits
under `vite:`:

- **Its config**, for the root, target detection and UF7010 (`configResolved`).
- **Its dependency scan**, which sets `scan`. That's why `vite:` has a `resolveId` that replaces
  the generic one and calls the same function.
- **Its kind of build**, for whether to compare each file once (`buildStart` and `buildEnd`).
- **Its environments**, which keep the guard's verdicts apart. That's why `vite:` has its own
  `load` and `transform`, in the same way. Any other bundler has one set of verdicts.
- **The `api`**, which reads the compiled sources.

The project's root is Vite's `root`, webpack's or Rspack's `compiler.context`, esbuild's
`absWorkingDir`, or else `process.cwd()`. That last one is what Rsbuild, Rolldown, Rollup and the
others get.

Where a bundler's hook context has `this.resolve`, like on Rollup, Rolldown and Vite, the bundler
resolves a specifier, so aliases and [a package's sources](#packages-that-ship-sources) work.
Without it, as on esbuild and webpack, a specifier must be a path: `./Hello.uf`, `./Hello.uf.js`
and `./Hello.uf.jsx` find `Hello.uf.tsx` or `Hello.uf.ts` beside the importer. A package's
specifier and an alias are left to the bundler, and a `.uf.tsx` file they resolve to fails in
`load` on a target whose ids have a suffix.

Any styling engine works through the virtual modules its own Vite plugin registers (plan §4.4,
ADR-0064). An import whose specifier starts with a `passThrough` prefix (`virtual:` by default)
reaches every output as written, and this plugin never resolves it: the engine's plugin does.

Add that plugin beside this one. Both run `enforce: "pre"` and neither claims the other's ids, so
their order doesn't matter. Styleframe, the engine the corpus tests with, is an example. We list
its plugin first, as its installation guide does:

```ts
import styleframe from "styleframe/plugin/vite";

export default {
	plugins: [styleframe(), unframework({ target: "vue" }), vue()],
};
```

```tsx
import { button } from "virtual:styleframe";

import "virtual:styleframe.css";
```

Styleframe's scanner reads utility classes in a `.tsx` file's `className` only. For utilities
written in a `.uf.tsx` file's `class`, give it an extractor that reads `class` too, as the
integration harness does (`sourceUtilities` in `tests/integration/harness/styleframe.ts`).

## Options

| Option            | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `target`          | A built-in target's name (`"react"`, `"vue"`, `"svelte"`, `"solid"`, `"angular"`, `"qwik"`, `"astro"`), `"solid@2"`, or a third-party `Target`. Optional on Vite, which detects a built-in target. Required on every other bundler.                                                                                                                                                                                                                                          |
| `extension`       | What module ids append to the `.uf.tsx` path. Built-in targets have one; a third-party target must set it.                                                                                                                                                                                                                                                                                                                                                                   |
| `onCompile`       | Called each time a module loads, with `{ id, file, target, files, diagnostics }`. Returning a string (or a promise of one) fails that module with it: the integration harness's golden guard.                                                                                                                                                                                                                                                                                |
| `transformSource` | Called with a `.uf.tsx` or `.uf.ts` file's absolute path, with forward slashes, and its text, each time the plugin reads it, on the first load and on a hot update alike. The string it returns (or a promise of one) is what compiles, and `undefined` compiles the file as written. A hook that throws fails that load, with an error that names the file and the hook's message. `unframework preview` binds its controls to an example's components this way (ADR-0113). |
| `plugins`         | Compiler plugins, passed to `compile()` (the harness's canaries).                                                                                                                                                                                                                                                                                                                                                                                                            |
| `format`          | Formats the output with oxfmt. Defaults to `true`, so a module's code equals the golden file byte for byte.                                                                                                                                                                                                                                                                                                                                                                  |
| `helperRoot`      | Gives the directory, absolute, whose `_unframework/` holds the shared helper modules of a `.uf.tsx` or `.uf.ts` file's outputs (ADR-0121), given the file's absolute path with forward slashes: its own directory or one above it, inside its graph. Defaults to the graph's root, the project's or the package's, so every module of a graph imports one module of each helper. The integration harness gives each case's directory, where its golden files keep theirs.    |
| `passThrough`     | The specifier prefixes whose imports pass through to every output as written, passed to `compile()`. Defaults to `["virtual:"]`; a list replaces it, as `["virtual:", "styled-system/"]` adds an engine that generates files. A prefix that is empty, relative or absolute fails when the plugin is created.                                                                                                                                                                 |

## The dev server's allow list

On a Vite dev server, a `.uf.tsx` file outside `server.fs.allow` gets the same 403 as any other
file there. That holds whichever id a request names it by: the file itself, its module id, a
component id or its scoped sheet's id, with any query.

The plugin reads and compiles the file in `load`, and Vite's own check never runs there. So `load`
asks Vite's `isFileLoadingAllowed` first. That honors `server.fs.strict` and `server.fs.deny` as
Vite does, and with `strict` off nothing is refused.

A file that a served module imports still loads, even from outside the allow list, since Vite
records the id it was imported by as safe and `load` accepts that id as well as the file. So a
child component next to your project, or a package's shipped sources from a linked directory, load
as soon as something you serve imports them.

Only the client environment is checked, since a server environment's loads come from your own
server code. Vite lets that code read any file. A build is never checked. A `.uf.ts` module of
composables isn't covered yet.

## Target detection

With `target` left out, Vite's `configResolved` reads the plugin names in your configuration. A
name matches as this table writes it, so `vite:vue-jsx` and `vite-plugin-qwik-post` name no
framework:

| Target  | Plugin name                     | Plugin                          |
| ------- | ------------------------------- | ------------------------------- |
| Vue     | `vite:vue`                      | `@vitejs/plugin-vue`            |
| Svelte  | `vite-plugin-svelte`            | `@sveltejs/vite-plugin-svelte`  |
| React   | `vite:react-*`                  | `@vitejs/plugin-react`          |
| Solid   | `solid`                         | `vite-plugin-solid`             |
| Solid 2 | `solid`, with `solid-js` 2      | `@solidjs/vite-plugin`          |
| Qwik    | `vite-plugin-qwik`              | `qwikVite` from Qwik            |
| Astro   | `astro:*`                       | Astro's own plugins             |
| Angular | `@analogjs/vite-plugin-angular` | `@analogjs/vite-plugin-angular` |

No match fails the start of a dev server or a build with UF7005. Plugins of two frameworks fail it
with UF7006, which names them. Keep in mind that an Astro app that also adds a framework's plugin
holds both, so pass `target` there.

Until the target is known, the hooks' filters match every target's suffix, or only `extension`
when you set it. Once it's known, the hooks leave the other targets' module ids alone. A
third-party target is never detected.

On Vue, whichever way the target was chosen, plugin-vue's `template.compilerOptions.whitespace` of
`"preserve"` reports the warning UF7010 at the start, since outputs assume `"condense"`
(ADR-0026).

On Vue, the plugin also fills plugin-vue's `script.fs` with Node's file system when the app left it
unset, through plugin-vue's `api.options` (ADR-0082). Vue's `compileScript` reads a props type
imported from another module through it, or through TypeScript's `sys`, which TypeScript 7 doesn't
export. An app's own `script.fs` stays, and the fill reaches the app's own `.vue` files too.

## Module ids

A module id is the absolute path of the `.uf.tsx` file plus the target's suffix (`ID_SUFFIXES`):

| Target             | Module id                  | Claimed by                                |
| ------------------ | -------------------------- | ----------------------------------------- |
| React, Solid, Qwik | `/abs/Hello.uf.tsx`        | the JSX transform, which claims `.tsx`    |
| Vue                | `/abs/Hello.uf.tsx.vue`    | plugin-vue                                |
| Svelte             | `/abs/Hello.uf.tsx.svelte` | vite-plugin-svelte                        |
| Astro              | `/abs/Hello.uf.tsx.astro`  | Astro's plugin                            |
| Angular            | `/abs/Hello.uf.tsx.ts`     | `ngtscVirtual` (Analog only claims `.ts`) |

- The code comes from `load`, never `transform`: nothing exists on disk at a module id, and every
  framework plugin compiles the code it is given. Ids never start with `\0`, which the framework
  plugins skip.
- `load` returns `{ code, map }` from `compile({ sourceMap: true })` (ADR-0074), and that map traces
  to the `.uf.tsx` line on every target. What it becomes after the framework's plugin differs. React
  and Solid still reach the `.uf.tsx` in dev and in a build. Vue does in dev, and a Vue build traces
  to the `.vue` id.

  On Vite, in dev, three targets take a step from `src/chain.ts` so that a thrown error reaches its
  line. Svelte's compile doesn't merge the load map, and a Qwik segment's map goes on through its
  module's. Astro's load map has a segment at column 0 of each line, where its compiler traces from
  (ADR-0074, ADR-0078). L14 covers these in dev only.

  An output with no map loads as `{ code }`. A scoped sheet's load is `{ code }` too, since its map
  has no segments.

- A shared helper module (ADR-0121) loads under its own id,
  `<helper root>/_unframework/<target>/<file>`, and no file holds that id. Once a compile has
  emitted the module, `resolveId` gives that id for a relative import of
  `<helper root>/_unframework/<file>` from one of the plugin's modules, a Qwik segment split off
  one, or another helper module. It does the same for the id or that path coming back.

  The target's name in the id keeps two plugins for different targets apart in one server, such as
  React and Solid islands in one Astro app. Without it, they would share a module where both emit a
  helper of one name, like `cx.ts`. `load` gives the compile's text and its map. The map names the
  module.

  Every module of a graph imports one id of each helper, so a bundle holds it once per target. A
  project file at `<helper root>/_unframework/<file>` stays the project's. The plugin never serves
  the helper in its place, and the module that would import the helper fails with UF1104, as the
  CLI reports the same layout.

- An id loads the target's output file with the id's extension (`Hello.vue`, `hello.ts`, and
  `Hello.tsx` for a `.uf.tsx` id). A file with several components emits one such file each, and
  `.tsx` and `.ts` files are joined into one module. In the join, an import of a file of the join
  is left out, and an import an earlier file already made is written once. Any other name two files
  declare or export is an error.

  The joined module's map goes through each file's own to its source, and a file with no map stays
  unmapped in it. A shared `.ts` module's copy (ADR-0070) is no component's file, so no join holds
  it: the output imports the module itself.

  On a markup target, the module id loads the file's main component (its default export, or its
  only exported component). Each other component loads under a component id,
  `<abs>/X.uf.tsx.<output file>` (`/src/Card.uf.tsx.CardIcon.vue`, ADR-0053). That id ends in the
  extension the framework's plugin claims.

- That error stops two components that share a type declared in their own file. Each output
  declares the types its props reach, so `joinModules` reports the type as "declared by A.tsx and
  B.tsx" (ADR-0034). Two outputs that print the same inline helper clash the same way.

  A helper shared in `_unframework/`, such as React's `cx`, doesn't. Every component of a source
  imports it alike, so the join writes the import once (ADR-0121).

  Two imports from one module whose sets differ but share a name clash too (Angular's `Component`
  beside `Component` and `input`, Solid's `Show` beside `Show` and `For`, or `{ CardProps }` beside
  `{ CardProps, Tone }` from a shared `.ts` module). Only an identical import is written once, and
  a name two imports bring in is declared twice. Give each such component its own `.uf.tsx` file.

- A script module keeps the `.uf.tsx` file's exports. A `.vue`, `.svelte` or `.astro` module has
  only a default export, so markup targets refuse a main component exported by name
  (`export function Hello`). Otherwise they'd load a module where `import { Hello }` finds nothing.
- `moduleId`, `parseModuleId`, `componentId`, `parseComponentId` and `idSuffix` build and take
  these ids apart.
- **The project** (ADR-0071). Every file compiles through one project graph (`createProject`, from
  `@unframework.dev/compiler`) at the project's root. Every module the plugin loads shares it.

  Before a load, the plugin takes each file the module reaches through the project's edges, and
  each file of a package it read types from. It compares each one with what the project holds of
  it. It hands the changed ones to the project's `update` under every name it knows them by:
  relative to the root, and `pkg:<name>` for a file of a package any module reached. Here `<name>`
  is the name in the file's nearest `package.json` that has one.

  The project compiles again only the modules whose inputs changed, those loaded for other ids
  included, and stops where a shape is unchanged. A first compile may reach a file the project still
  holds as it was for another module, so the plugin checks again after it. So a compile is reused
  while its file and every file it reached hold what they held, with or without the bundler's
  watcher.

  A one-off Vite build, `vite build` with no `build.watch`, compares each file once (ADR-0181). So
  it may miss an edit made while it runs, by you or by a plugin that rewrites a source file. The
  next build sees it. A dev server, Vitest, a watch build and every other bundler compare on each
  request.

  Where the bundler has `watchChange`, it hands a changed file over before the next load. The
  outputs a load sees hold the copies of the shared `.ts` modules the file reaches (ADR-0070), as
  `compile()`'s do, so the golden guard judges them.

- **Children** (ADR-0053). The project resolves a file's imports, so a parent lowers its children
  by their APIs. An output imports a child's output by its file (`./Field.vue`).

  When such a relative import comes from one of the plugin's modules, or from a segment Qwik's
  optimizer splits off one (`Form.uf.tsx_Form_component_<hash>.js`), the plugin looks it up in the
  importer's compile. It resolves to the child's module id. On a markup target where the child
  isn't its file's main component, it resolves to the child's component id.

- **Types** (ADR-0067). The project reads types through one syntactic type oracle created at the
  project's root (`createSyntacticOracle`, from `@unframework.dev/compiler`). A props type may come
  from another file or a package, and a child's API from its types' shapes. The oracle follows the
  source's imports, so it may read a TypeScript file outside the root.

- **Composables** (ADR-0069). A `.uf.ts` file loads under its absolute path plus the suffix the
  framework's plugin claims for a TypeScript module (`COMPOSABLE_ID_SUFFIXES`):

  | Target                   | Module id of `useToggle.uf.ts`   | Claimed by                                                    |
  | ------------------------ | -------------------------------- | ------------------------------------------------------------- |
  | React, Vue, Solid, Astro | `/abs/useToggle.uf.ts`           | Vite's own TypeScript transform                               |
  | Qwik                     | `/abs/useToggle.uf.ts`           | Qwik's optimizer                                              |
  | Svelte                   | `/abs/useToggle.uf.ts.svelte.ts` | vite-plugin-svelte, which compiles runes in `.svelte.ts` only |
  | Angular                  | `/abs/useToggle.uf.ts.ts`        | `ngtscVirtual`                                                |

  A third-party target's composables load under the `.uf.ts` id. The id loads every composable
  the target's `emitComposable` emitted for the file, joined into one module. The plugin looks up
  an output's relative import of a composable's output (`./useToggle`, `./useToggle.svelte.ts`,
  `./use-toggle`) in the importer's compile, as it does a child's, and it resolves to the module's
  id.

  A third-party target without `emitComposable` fails the module with UF1002.
  `composableIdSuffix`, `composableId` and `parseComposableId` build and take these ids apart.

How `resolveId` answers:

- **An import of a `.uf.tsx` file** resolves through the bundler (so aliases work on Vite and
  Rollup's family, see [Bundlers](#bundlers)), then gets the suffix. What decides is the file the
  specifier resolves to. So the forms TypeScript accepts for it compile like `./Hello.uf.tsx`:
  `./Hello.uf` (`moduleResolution: "bundler"`) and `./Hello.uf.js` or `./Hello.uf.jsx`
  (`"nodenext"`).

  An import of a `.uf.ts` file, or a `./X.uf` that resolves to one, gets the composables' suffix.
  A query stays on the id (`./Hello.uf.tsx?container` loads `/abs/Hello.uf.tsx.astro?container`).
  Vite's `?raw`, `?url`, `?worker` and `?sharedworker` are the exception, since they mean the
  authored file.

- **A module id coming back** maps to the absolute id with its query: an absolute id from a plugin,
  a root-relative URL from the browser (`/cases/hello/Hello.uf.tsx.vue`), or a path relative to
  its importer (`./Hello.uf.tsx.vue`). Ids keep Vite's forward slashes on every platform.

- **The dependency scan** (`scan: true`, set by Vite's optimizer and missing from its public type)
  gets `\0uf-scan:<abs>` (`SCAN_ID_PREFIX`). The scanner reads every id it gets from disk with its
  own loaders.

  So a module id would fail the whole scan, and the authored file would expose its compile-time
  imports as dependencies. The scanner externalizes ids that contain `\0`. Each target's toolchain
  lists the runtime imports of its compiled output in `optimizeDeps.include` instead.

- **A scoped sheet** (ADR-0063), `./Hello.uf.tsx.css`, is what every target's output imports for a
  component with a stylesheet. From one of the plugin's modules or a segment Qwik's optimizer splits
  off one (`?inline`), it resolves to `/abs/Hello.uf.tsx.css` with its query, and so does its id
  coming back. It's checked before an output's import of another output.

  It's no component's output, so `owners` never names it. The id ends in `.css`, without a `\0`, so
  Vite's CSS pipeline handles it. From any other importer, the plugin leaves it to Vite, and Vite
  finds no such file.

- **The watch edges** (ADR-0071). The pre plugin's `transform` calls
  `this.addWatchFile(<abs>.uf.tsx)` for every id but one that is the file itself.

  Vite resolves that file with the module as its importer, and the plugin answers with the real
  file. So the module graph holds the file as an import of the module. Editing it invalidates the
  module and reruns `vitest --watch`. (In `load`, Vite would drop the file when a cold request's
  module isn't in its graph yet.)

  The `transform` adds an edge to every file the project says the output depends on, directly or
  through another module: each child's `.uf.tsx`, each composable's `.uf.ts`, each shared `.ts`
  module, each stylesheet and each file a type was read from, a linked workspace package's
  included. So an edit to `Field.uf.tsx` invalidates `Form`'s module, and an edit to the `.ts` file
  that declares a props type invalidates every module that reads the type, through a composable
  too. A module of composables gets the same edges.

  Following another module's edges may add one the output doesn't read, such as a grandchild's. An
  edit to it transforms the module again, and the project compiles nothing.

  A package's files in `node_modules` get none, since Vite's watcher ignores them. Neither does a
  file that doesn't exist yet, since Vite's import analysis fails an import it can't resolve. The
  next load still compares both, but for a file a one-off build has already compared.

- **Hot updates** (ADR-0075). On Vite, `hotUpdate` routes a changed, created or deleted file through
  the project, in each environment. It answers with every module of each file the project compiled
  again: its main module, its other components, its module of composables, its Qwik segments and
  its scoped sheet, plugin-vue's style queries included.

  An edit of a stylesheet updates the sheet and the markup together, since the scope id hashes the
  sheet's text (ADR-0063). When the project compiled nothing, the plugin's modules and the nodes
  only its watch edges put in the graph leave Vite's list, so nothing is sent. A module the plugin
  doesn't own keeps Vite's handling, and a framework's own HMR does the rest: React, Vue, Svelte and
  Solid send an update, and Astro does a full reload with the new content.

  Qwik's own plugin reloads the page, or sends its `qwik:hmr` update, from the `ssr` environment
  only, so it does that for a server-rendered app. A client-rendered app's `ssr` environment holds
  none of the change's modules. So for that app, the plugin invalidates its modules and sends the
  full reload from the client environment, whatever Qwik's hot-update setting. That way a
  stylesheet edit never meets the sheet Qwik's `useStyles$` added first.

`load` answers a scoped sheet's id with the sheet this target's compile emitted, whatever its query.
The request plugin-vue makes for `<style src>` (`?vue&type=style&index=0&src=true&lang.css`) and
Qwik's `?inline` give the same text. The plugin serves that request before plugin-vue reads the
disk.

The author's `Hello.css` is never loaded: no output imports it. A file that imports no stylesheet
has no sheet, and its sheet id fails.

The query alone decides how `load` answers any other query, never what the process resolved
before. A parameter named after the id's extension (`?vue&type=style&index=0&lang.css`,
`?svelte&type=style&lang.css`, `?astro&type=script…`) is the framework plugin's request for a part
of the module, and `load` leaves it to that plugin. `load` leaves Vite's file queries to Vite. Any
other query (`?container`) loads the component, even on a cold server.

A bare specifier that maps to a `.uf.tsx` never reaches `resolveId` on a bundler whose context can't
resolve one. On Vite, this plugin also leaves a specifier that hides the extension to the plugin
that resolves it. It never sees a file that a plugin before this one answers for.

On React, Solid and Qwik the resolved id is the module id, so it compiles anyway. On the other
targets the authored file would load as plain TSX, so `load` fails it with the fix: import it with
a specifier that ends in `.uf.tsx`. A `.uf.ts` file mapped that way loads as its composables where
its id is the file. It fails the same way on Svelte and Angular, whose ids have a suffix.

## Packages that ship sources

A package can ship its `.uf.tsx` and `.uf.ts` files for its consumers to compile, through
`exports`:

```json
{
	"name": "@acme/ui",
	"exports": { "./source/*": "./src/*", "./button": "./src/Button.uf.tsx" }
}
```

```ts
import Same from "@acme/ui/button";
import Button from "@acme/ui/source/Button.uf.tsx";
```

Both imports load one module, on Vite and Rollup's family. What decides is the file a bare specifier
resolves to, so an entry that hides the extension works, and so does a `#` subpath import. A bare
specifier that resolves to anything else stays the bundler's. A shipped source differs from a local
one in these ways:

- **The dependency optimizer never sees the file.** `this.resolve` would register a `.uf.ts` file
  of `node_modules` with Vite's optimizer, and the optimizer bundles it as plain TypeScript. It
  would do the same with a `.uf.tsx` file in a project that adds `.tsx` to
  `optimizeDeps.extensions`. So on Vite, the plugin first asks its own resolver about a bare
  specifier. That resolver only finds the file (ADR-0075).

  A specifier that names a source and that resolver doesn't place in `node_modules` goes on through
  `this.resolve`, so another plugin's answer works. A plugin isn't asked about a specifier that
  hides the extension. The dependency scan gets the `\0uf-scan:` id, as it does for a local file.
  You don't need `optimizeDeps.exclude`.

- **SSR keeps the file in its module graph.** The plugin answers before Vite decides what to
  externalize, and Vite never externalizes a `.tsx` or `.ts` file, so you don't need
  `ssr.noExternal`.
- **The package has its own project graph,** with the package's root as its root (ADR-0071). So a
  diagnostic names a file the same way wherever the package is installed. A file in `node_modules`
  finds its root by its path, and a linked workspace package outside the project's root by its
  nearest named `package.json`. A compile error names the file relative to the package, and then
  says where the package is.
- **Watching stops at `node_modules`,** as for a package's types. The next load still compares the
  files, once each in a one-off build. A linked package's files get the usual watch edges.

Keep in mind that the host file does the importing. A `.uf.tsx` file imports another component by a
relative path, so importing a package's component from one reports UF1202.

## Diagnostics and the guard

- Warnings and info diagnostics go to `this.warn`, with their code frame, and fail no module.
- Errors fail the module through `this.error`, with `formatDiagnostics` (uncolored): every error's
  `UF` code, message and code frame. On esbuild, `this.error` only records the message, and esbuild
  drops it. So `load` throws the same message there.
- UF7005 and UF7006 fail the start of a dev server or a build, and UF7010 is a warning (see
  [Target detection](#target-detection)).
- When `onCompile` returns a message, `load` still returns the compiled code, so the framework's
  plugin compiles it. Then the post plugin replaces the module's final code with
  `throw new Error(message); export default undefined;` (plus the module's named exports). Its
  importers still link, and the message reaches the test report.

Throwing from `load` would reach the browser as an HTTP 500, and Vitest would only report "Failed
to fetch dynamically imported module". A check that throws, or returns an empty message, fails the
module too.

- Verdicts are kept per Vite environment. One plugin instance serves a server's client and ssr
  environments, and both load the same id concurrently. Each environment's post plugin reads the
  verdict on its own load. A bundler with no environments has one set of verdicts.

## The `api`

On Vite, the pre plugin, named `unframework`, exposes `api.getCompiled(id)`: the code of the last
load of a module id that finished, in any environment, or `undefined` when the id hasn't loaded or
that load failed. A load in progress never clears it.

For a shared helper module, it takes the module's id, `<helper root>/_unframework/<target>/<file>`,
or the path its outputs import, `<helper root>/_unframework/<file>`. It gives the module's text, as
`load` serves it, once a compile has emitted it. It gives `undefined` where a project file sits at
that path (ADR-0121). Angular's `ngtscVirtual` reads the virtual sources of child components and
helper modules with it:

```ts
const api = config.plugins.find((plugin) => plugin.name === "unframework")?.api;
api.getCompiled("/abs/Child.uf.tsx.ts");
api.getCompiled("/abs/_unframework/ScopeAttributes.ts");
api.getCompiled("/abs/_unframework/angular/ScopeAttributes.ts");
```

It exposes `api.getSheet(file)` too. That gives the scoped sheet this target's last finished load
of the `.uf.tsx` file emitted, after the plugins' `output` hooks. It gives `undefined` when no load
finished or the file imports no stylesheet (ADR-0063). Vite never loads an Angular component's
sheet: ngtsc reads its `styleUrl`, so `ngtscVirtual` hands it the sheet from here.

The project caches each file's compile, so every id of a file shares one compile until the file,
or a file it reached, changes.

## Astro

An Astro project adds the integration, and not the Vite plugin. A page can then import a `.uf.tsx`
component like any `.astro` one. It's the `./astro` entry, and it takes the plugin's options except
`target`, which it sets to `"astro"`:

```ts
// astro.config.mjs
import unframework from "@unframework.dev/unplugin/astro";
import { defineConfig } from "astro/config";

export default defineConfig({
	integrations: [unframework()],
});
```

```astro
---
import Hello from "../components/Hello.uf.tsx";
---

<Hello />
```

`astro dev` and `astro build` both render the component, with its children and its stylesheet. The
output is static, as `@unframework.dev/target-astro` describes. The integration uses two of Astro's
hooks:

- **`astro:config:setup`** adds the plugin. It also takes `.uf.tsx` files out of the dependency
  scan's entries: Astro's entries match every `.tsx` file under `src`, and the scan would read one
  as plain JSX. Without React's JSX runtime installed, the scan would fail with an error, and Vite
  would lose the dependencies it would have found. It would pre-bundle those only as requests reach
  them.
- **`astro:config:done`** reads the final `compressHTML`, after every integration's setup. Anything
  but `"jsx"`, Astro's default, logs the warning UF7010, since a component can then render
  different whitespace from the other targets, and no file can pin the option (ADR-0026). The build
  carries on.
