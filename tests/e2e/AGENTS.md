# The e2e apps

Eight apps, one per target, install packed tarballs of the packages and of a sample design system
(`design-system/`), outside the repository, and Playwright drives them. `pnpm test:full` runs these
commands in its `e2e` step.

```sh
pnpm --filter @unframework.dev/e2e prepare-apps    # pack the packages, install the eight e2e apps outside the repo
pnpm --filter @unframework.dev/e2e e2e             # their Playwright smoke and HMR specs; -- --project 'vue:*' for one app
pnpm --filter @unframework.dev/e2e design-system   # the sample design system's tests and visual suite
```

Never hand-edit `design-system/test/**/__expected__/`: write it with
`pnpm -C tests/e2e/design-system exec unframework test --update`.

## TypeScript 6

Two exceptions to the root's TypeScript rule sit outside the workspace. The Angular e2e app
(`tests/e2e/apps/angular`) declares TypeScript 6 with `@angular/cli` and `@angular/compiler-cli`, as
an Angular CLI app must (ADR-0079). The sample design system's copy declares it with Angular's
compiler stack, as the testing docs tell a project to (ADR-0089). Each is installed only into its
working copy outside the repository, so TypeScript 6 still reaches no workspace package.
