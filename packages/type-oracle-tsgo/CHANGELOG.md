# @unframework.dev/type-oracle-tsgo

## 0.3.2

### Patch Changes

- Updated dependencies [dbd6d3e]
  - @unframework.dev/type-oracle@0.3.1

## 0.3.1

### Patch Changes

- 836c8c6: Run `createTsgoOracle` on the stable TypeScript `7.1.2`. The package used to depend on the prerelease `7.1.0-beta`, so every install of `@uxfront/unframework` brought a beta with it. It gives the same shapes as before.

## 0.3.0

### Minor Changes

- c729446: Show each prop's real default in the preview's controls. `unframework preview` used to give every optional prop a "Default" choice. Now a control starts at the prop's default from the destructured props: selected in a choice, and the placeholder of a text or number field. A prop with no default it can read offers "Unset", and a control at its default sends nothing. A `@group <Name>` tag in a prop's doc comment files its control under that group. `ApiMember` gains an optional prop's `default` and its `group`, `ShapeMember` gains the member's doc comment as `doc`, and `PropControl` gains `default` and `group`, with `controlKit().controlFields` to lay the fields out by group.

### Patch Changes

- Updated dependencies [c729446]
  - @unframework.dev/type-oracle@0.3.0

## 0.2.1

### Patch Changes

- Updated dependencies [666284a]
- Updated dependencies [6c8556b]
  - @unframework.dev/type-oracle@0.2.1

## 0.2.0

### Minor Changes

- de1d9d0: Check a directive's value against its type under the tsgo type oracle. TypeScript doesn't type a dashed JSX attribute, so `v-focus-trap={1}` type-checks where `vFocusTrap` takes `boolean`. With `typeOracle: "tsgo"`, the compiler now types each value where it is written, narrowed by its branch, and reports one of another type as UF6007, `directive-value-type`.

  The value takes the directive's type as its context, as in an assignment, so a template literal or a generic call is typed as the directive needs. The default syntactic oracle checks no value.

  `TypeOracle` gains an optional `checkDirectiveValues` query, which the tsgo adapter answers in one call per module from the source the caller compiles. `createTsgoOracle` takes two new options: `include`, the files its checker's project holds, and `readFile`, how its syntactic layer reads a file.

### Patch Changes

- Updated dependencies [de1d9d0]
  - @unframework.dev/type-oracle@0.2.0

## 0.1.2

### Patch Changes

- 561e45f: Point the `homepage` link npm shows for each package at https://unframework.dev, the site and its docs, in place of the package's README on GitHub.
- Updated dependencies [561e45f]
  - @unframework.dev/type-oracle@0.1.1

## 0.1.1

### Patch Changes

- 6b7c023: Run `createTsgoOracle` on TypeScript `7.1.0-beta`, through its `typescript/sync` API, since `typescript/unstable/sync` is gone in 7.1. It gives the same shapes as on 7.0.2, and its `typescript` dependency is now `7.1.0-beta`, until 7.1.0 is published.

## 0.1.0

### Minor Changes

- f47bb2d: First release. Unframework compiles one `.uf.tsx` component into native React, Vue, Svelte, Solid, Angular, Qwik and Astro components.

### Patch Changes

- Updated dependencies [f47bb2d]
  - @unframework.dev/type-oracle@0.1.0
