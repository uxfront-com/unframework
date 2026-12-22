# The umbrella

`@uxfront/unframework`: the authoring stubs, the JSX types and the `unframework` bin.

```sh
pnpm --filter @uxfront/unframework vendor:jsx    # re-vendor the JSX types after a bump of @vue/runtime-dom
pnpm --filter @uxfront/unframework probes        # the JSX type probes (they also run in its tests)
```

Never hand-edit `src/vendor/`: `vendor:jsx` writes it.

## Write a repair guide

A repair guide tells an agent how to repair one `UF` code, from a file installed with the package,
so it needs no web request (ADR-0171). Its source is `guides/<code>.md`, and the build puts the
catalog's title and description above it and writes `dist/guides/<code>.md`. `test/guides.test.ts`
checks every guide, and fails a code with none:

```sh
pnpm --filter @uxfront/unframework exec vitest run test/guides.test.ts
```

Start from the model guide closest to your code:

| Guide                        | Its shape                                         |
| ---------------------------- | ------------------------------------------------- |
| [`UF3014`](guides/UF3014.md) | One source file, and a step for each cause        |
| [`UF5005`](guides/UF5005.md) | An example of several files                       |
| [`UF6007`](guides/UF6007.md) | A confirming command with an option               |
| [`UF4002`](guides/UF4002.md) | A note on correct code, where no change is needed |
| [`UF7005`](guides/UF7005.md) | A configuration, confirmed by the app's own build |
| [`UF9001`](guides/UF9001.md) | A compiler bug, which the agent reports           |

A guide holds these headings, in this order:

1. `## Repair`: numbered steps that name the exact edit, and nothing the catalog's description
   already says. Where no change is needed, the first sentence says so.
2. `## Example`, with `### Reported` and `### Repaired`: the failing source and its repaired
   version. The reported version has to report the code, and the repaired one has to report no error
   and no warning. A code with no example has its reason in the test's `NO_EXAMPLE` list instead.
3. `## Confirm`: one `sh` block with one command, then what the output says once the code is
   repaired. The test runs this command on both versions of the example.

Three rules cover the code blocks:

- **Label each block of an example with its file**, like ` ```tsx [Intro.uf.tsx] `. The path starts
  at `src/`, and `unframework.config.ts` sits at the project's root. An example confirmed with
  `unframework visual` is named `<Name>.example.uf.tsx`.
- **Put `<!-- prettier-ignore -->` on the line before each block**, so oxfmt doesn't rewrite the
  failing code. The build removes these lines.
- **Write `npx --no unframework`, never a bare `npx unframework`.** The `unframework` package on npm
  is another project's, and `--no` stops `npx` from downloading it.
