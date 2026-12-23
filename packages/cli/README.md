# @unframework.dev/cli

The `unframework` command line (plan §8.3, ADR-0076). The `@uxfront/unframework` package's bin runs it, so a
project runs it as `unframework <command>`, from the directory that holds its
`unframework.config.ts`. A project with no config takes the defaults.

| Exit code | Meaning                                                                                                                                 |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 0         | Success, warnings and notes included, but for what `strict` makes an error.                                                             |
| 1         | Error diagnostics, in a source, because no source was found, or from a packager.                                                        |
| 2         | A usage error, `init`'s refusal, a config that won't load or is invalid, a project `--package` can't ship, or a failure writing a file. |

`main(argv, io?, extra?)` runs a command line, `argv` without Node and the script, and gives the
exit code. It never throws. `io` holds the working directory and where text goes, and defaults to the
process's.

`extra` adds commands by name, each a `Command` with `usage`, `summary` and a `load()` that resolves
to `{ run }`, listed after the built-in ones in the usage text. A package above this one adds its
commands that way, since `LAYERS` keeps this package from importing it (ADR-0086): the umbrella's
bin adds `test`, run by `@unframework.dev/testing`, and `visual` and `preview`, run by
`@unframework.dev/visual` (ADR-0087, ADR-0088). An extra command may not take a built-in one's
name, and taking one exits 2.

## `build`

```sh
unframework build [--package] [--config <file>] [--type-oracle syntactic|tsgo]
```

`build` compiles each `srcDir/**/*.uf.{tsx,ts}` that Node's `glob` finds through the project graph, in
sorted order. It skips `node_modules`, `outDir` and every `*.example.uf.tsx`. `unframework visual`
renders those, and nothing packages them (ADR-0087).

`glob` doesn't enter a symlinked or a dot directory, or one it can't read. Then `build` cleans each
`outDir/<target>` of the config's `targets` and writes it:

- **The outputs,** in the directories their sources have under `srcDir`. Each file equals what
  `compile()` gives, byte for byte, but for the comment below.
- **The copy of each shared `.ts` module** a source reaches, unchanged, with no map.
- **Each shared helper module** a target emits (ADR-0121), once, in `_unframework/` at the root of
  the tree, where every output imports it from. Its sidecar map names the module itself, since no
  source holds its text.
- **A source map** for a JS or TS output that has one: `<file>.map` beside it, and a trailing
  `//# sourceMappingURL=<file>.map` comment. The sidecar names the source relative to where the file
  was written. Any other output, like a `.vue` file or a scoped sheet, gets neither, since the comment is written
  for JavaScript and TypeScript. Neither does a file that came without a map.
- **A barrel,** `index.ts`. It exports each exported component and composable under its name. A
  default export takes its component's name.

`--config` loads that file, relative to the working directory, in place of the config `loadConfig`
finds. The config's `imports` maps a child to a package (ADR-0145): each output imports a child that
one of its globs matches from the package, and the trees leave that child's outputs out.

`--type-oracle` overrides the config's `typeOracle`. `tsgo` loads `@unframework.dev/type-oracle-tsgo`
only then. With `strict` in the config, a portability warning (`UF4xxx`) counts as an error.

A successful build prints only its warnings and notes, on standard error. A build with an error diagnostic from a compile or from what `--package` checks first, or with a
config it refuses, cleans and writes nothing, so the last good build stays in place. A failure while
writing does exit 2 with the build half written. A packager that fails (UF7009) has the trees written,
and keeps the last good package.

`build` and `check` also report what no single compile can see:

- **UF7007:** `srcDir` holds no source.
- **UF1104:** two modules would write one file, without case and extension as an output imports
  it, or a target's barrel would export one name from two files. A module that would write the
  barrel's own `index.ts` counts too, and so does a shared module that would write a helper
  module's place in `_unframework/`. Two compiles that give one helper module two texts are UF9001.
- **UF7002** at `/outDir`: cleaning an `outDir/<target>` would delete the project, a source, or a file
  a source read.
- **UF7002** at `/srcDir`: a source imports a child the search didn't find, or a shared module above
  `srcDir`. No tree can hold it beside the source, so the import would break or the copy would leave
  `outDir/<target>`. A child that `imports` maps to a package is no problem.

## Packaging

`build --package` also writes a publishable package to `<outDir>/package/` (plan §8.4, ADR-0077). It
replaces any earlier package once every packager has passed, so a failure keeps the last good one. A
`build` without the flag leaves that directory alone. Point `pnpm pack` or `npm publish` at it.

Its `package.json` takes `name`, `version` and `license` from the project's own, sets `"type": "module"`,
and adds:

- **`exports`:** one subpath per packaged target (`./react`, `./vue`, …), whose entry is that target's
  barrel, then `./source/*`, reaching the `.uf.tsx` sources and the files under `srcDir` they read,
  and `./package.json`. The shared helper modules in each target's `_unframework/` ship as
  the outputs import them, and no entry exports them (ADR-0121).
- **`peerDependencies`:** each packaged target's framework, every one optional in
  `peerDependenciesMeta`, so a React app installs no Vue.

A project with no `package.json`, or one with no `name` or `version`, exits 2 and writes nothing. So
does a source that reads a file above `srcDir`, like a sheet, since `./source/*` couldn't hold it.

`package.targets` limits which targets are packaged, and defaults to `targets`. Every target in
`targets` still gets its tree.

Each target's packager resolves from `package.resolveFrom`: one path or a path per target, with the
project's root as the default. It's never a dependency of the CLI. Each target ships like this:

- **Angular:** ng-packagr builds the Angular Package Format, partially compiled, so a consumer's
  linker finishes it. `./angular` takes its `exports["."]` with the paths prefixed again.

  The entry point also exports the barrel's slot directives. A consumer imports them to fill a named
  slot. `@angular/common` is an optional peer beside `@angular/core`.

- **Astro:** the emitted sources. Astro's compiler builds them in the consumer's app. It needs no
  packager.
- **Qwik:** a Vite library build with `qwikVite()` writes one `index.qwik.mjs`, with each sheet inlined,
  under a `qwik` export condition, and `tsc` writes the `.d.ts`. `vite`, `@qwik.dev/core` and
  `typescript` must all resolve.
- **React:** tsdown builds JS and `.d.ts`, one module to a file, with each sheet beside its importer.
- **Solid:** the same through tsdown. A `solid` export condition points at preserved JSX. A
  consumer's Solid compiler reads it. Babel with `babel-preset-solid` compiles the plain JS for the DOM,
  so both must resolve beside tsdown.
- **Solid 2 (`solid@2`):** the same, under `./solid2`, with Solid 2's native `@solidjs/compiler`
  for the plain JS. It must resolve beside tsdown. A package with both Solid targets takes
  `solid-js` `^1.9.0 || ^2.0.0` as its peer.
- **Svelte:** `@sveltejs/package` keeps the components as Svelte, turns each `.ts` module into JS and
  writes the `.d.ts`, with `types` and `svelte` export conditions. `typescript` must resolve beside it.
- **Vue:** a Vite library build through `@vitejs/plugin-vue` compiles the SFCs to JS, one module to a
  file, with each sheet beside its importer, and `vue-tsc` writes the `.d.ts` (ADR-0082). The package
  holds no `.vue` file. `vite`, `@vitejs/plugin-vue` and `vue-tsc` must all resolve, and the components
  compile with the `vue` that resolves from `outDir`.

A declaration's inferred types come from `@angular/core`, `@qwik.dev/core`, `@types/react`, `solid-js`,
`svelte` or `vue`, so each must resolve from where the package is built, the real path of `outDir`.
Packaged outputs ship with no source maps.

`build --package` also reports:

- **UF7008:** a packager, Solid's Babel, or the `typescript` that Svelte's and Qwik's declarations need
  isn't installed, or the framework's types don't resolve from `outDir`.
  Nothing is cleaned or written.
- **UF7009:** a packager failed, and its message holds the packager's own error. The targets' trees
  are written by then. Every packager writes declarations without type-checking, so it's usually a
  syntax error, or a type a declaration can't name.
- **UF7002** at `/outDir`: cleaning `outDir/package` would delete the project, a source, or a file a
  source read.

## `check`

```sh
unframework check [--format pretty|json|sarif] [--type-oracle syntactic|tsgo]
```

`check` runs what `build` runs and writes no file, so it fails wherever `build`'s compile would. It
prints the diagnostics on standard output, a config's included, in the format asked for. A usage
error isn't a diagnostic, so it goes to standard error as plain text. The formats:

- `pretty`, the default: `formatDiagnostics`' code frames, and nothing when there are none.
  Each ends with the link to the code's page, and the link to that page as markdown for agents.
- `json`: `toJsonDiagnostics`' array, with the same two as `url` and `guide`.
- `sarif`: `toSarif`'s log, version 2.1.0.

## `explain`

```sh
unframework explain UF1002
```

`explain` prints a code's catalog entry, with its name, severity, title and description, and its
`docsUrl()`. An unknown code exits 2.

## `init`

```sh
unframework init [--force]
```

`init` starts a project in the working directory, and names each file it writes:

- **`unframework.config.ts`,** which names all seven targets, `src` and `dist`.
- **`src/Button.uf.tsx` and `src/Button.css`,** an example component and its stylesheet.
- **`tsconfig.uf.json`,** the scoped config from ADR-0080, for `tsc --noEmit -p tsconfig.uf.json`.
  `init` adds no dependency, so add `typescript` to the project to run this.
- **`AGENTS.md`,** which points agents at unframework.dev, names the commands that check and build,
  and tells an agent to read a diagnostic's repair guide before it edits the source.

It refuses to overwrite anything without `--force`: it exits 2, names every file in the way, says
what `--force` would do with each and writes nothing. A `unframework.config.mts`, `.js` or `.mjs`
counts as in the way, since the `.ts` file would replace it without a word.

With `--force`, `init` overwrites its own five files and leaves every other file alone. So such a
config stays on disk, the new `.ts` file wins and `init` says so on standard error. A symlink is
replaced, not written through. A directory where one of the five files should go exits 2 either way,
and so does a file named `src`.

`init` doesn't edit your own `tsconfig.json`. If you have one, add `**/*.uf.tsx` and `**/*.uf.ts` to
its `exclude`, so your framework's JSX types don't check these files (ADR-0080).

`check` exits 0 on the example, and prints UF4002 as an info for Angular and for Qwik, as it does for
any stylesheet.

The exception is a project whose `package.json` sets `"type": "commonjs"`. `npm init -y` writes it.
The example's config is an ES module, so there `check` and `build` exit 2 with UF7001.

Set `"type": "module"`, or rename the file `unframework.config.mts`. A `package.json` with no `type`
works, with a warning from Node.

`init` writes no test yet. ADR-0076 left the test file out while `@unframework.dev/testing` was
private, and `init` hasn't caught up with its release.
