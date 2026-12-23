# The site

unframework.dev: the homepage, the docs in `content/docs`, the changelog and the
diagnostics' repair guides in `content/guides`. `README.md` beside this
file holds its commands, the deploy, the changelog format, the SEO check and the Lighthouse budget.

```sh
pnpm --filter web build                       # prerenders every page into apps/web/dist, fails on a broken link
pnpm build && pnpm --filter web lighthouse    # the homepage's Lighthouse run, after a homepage change
```

`pnpm --filter web dev` and `preview` never exit, so keep them out of scripts and checks.

## Docs pages

A feature is done when it also has its docs page (plan §9), in `apps/web/content/docs`. Every
example there is copied verbatim from a corpus case's source and its reviewed golden outputs, so
when `pnpm test:update` changes an output a page quotes, update the page too. Put
`<!-- prettier-ignore -->` before each copied block: oxfmt formats a fenced block's code, which
would change its whitespace.

## Write a repair guide

A repair guide tells an agent how to repair one `UF` code, from a short markdown file it
reads on this site (ADR-0173). Its source is `content/guides/<code>.md`. `modules/guides.ts` puts
the catalog's title and description above it and publishes it at `/guides/<code>.md`.
`tests/repo/test/guides.test.ts` checks every guide, and fails a code with none:

```sh
pnpm --filter @unframework.dev/repo-tests exec vitest run test/guides.test.ts
```

Start from the model guide closest to your code:

| Guide                                | Its shape                                         |
| ------------------------------------ | ------------------------------------------------- |
| [`UF3014`](content/guides/UF3014.md) | One source file, and a step for each cause        |
| [`UF5005`](content/guides/UF5005.md) | An example of several files                       |
| [`UF6007`](content/guides/UF6007.md) | A confirming command with an option               |
| [`UF4002`](content/guides/UF4002.md) | A note on correct code, where no change is needed |
| [`UF7005`](content/guides/UF7005.md) | A configuration, confirmed by the app's own build |
| [`UF9001`](content/guides/UF9001.md) | A compiler bug, which the agent reports           |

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
