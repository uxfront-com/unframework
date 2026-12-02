# The site

unframework.dev: the homepage, the docs in `content/docs` and the changelog. `README.md` beside this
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
