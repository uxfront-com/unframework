# ADR-0190: The repo checks its own types with tsrs, and outputs with TypeScript 7

- **Status:** Accepted
- **Date:** 2026-12-31
- **Plan:** §5.5, §7.2 (L4), Appendix C; G2, R8; ADR-0022, ADR-0042, ADR-0107

## Context

Until now one compiler, TypeScript 7 (tsgo), did two jobs. It checked the repository's own sources,
in `check-types` and through `oxlint-tsgolint` in the type-aware lint. It also checked what the
compiler emits, in the test toolchains, and answered the tsgo oracle's questions.

[`tsrs`](https://github.com/oxc-project/tsrs) is the Rust port of TypeScript 7. Version 7.1.0 ports
TypeScript 7.1.2, the version pinned here. Its fast preset adapts the checker count to the machine
and adds caches, and its documentation says that a type error can then differ in known edge cases.
Oxlint 1.92.0 and later runs its type-aware rules on `tsrs-lint` when `tsrs` is installed.

The two jobs need different things. The first needs a quick, correct answer for whoever works here.
The second needs the answer a user's own compiler gives (G2).

## Decision

- **The repository's own type check runs `tsrs --fast`.** Every `check-types` script names the flag,
  so a local run and CI use the same mode, with no environment variable. The package template writes
  the same script.
- **The repository's type-aware lint runs on `tsrs-lint`.** `tsrs` is a root dev dependency and
  `oxlint-tsgolint` is gone, so Oxlint has one backend to find.
- **What stands for a user stays on TypeScript 7 itself.** That is the test toolchains (L4),
  `typecheckWithTsgo`, the e2e apps, and what `unframework init` and the docs show.
- **The tsgo oracle stays on `typescript/sync`** (ADR-0107). It is a published package with an exact
  TypeScript pin.
- **`typescript` stays in the root,** at the version `tsrs` ports. The oracle and the toolchains need
  it. The two move together.
- **`typescript/no-meaningless-void-operator` is off for the target fixtures and the toolchains'
  consumers.** `tsrs-lint` has the rule's newer form, which reports `void` on anything but a call.
  `void count;` marks an argument as used there on purpose. The rule stays on everywhere else.

## Consequences

**Positive:**

- The type check and the lint give the same verdict on this repository as before, and take less time.
- What the tests say about an output is still what a user's compiler says.

**Negative:**

- The repository's sources and its outputs are checked by two implementations, which can disagree. A
  package's types could pass here and fail for a user on `tsc`.
- A TypeScript update waits for the `tsrs` release that ports it.

## Alternatives considered

- **`tsrs` for the outputs too.** A target would then pass on a compiler its users don't run (G2).
- **`tsrs` for `check-types` alone, with `oxlint-tsgolint` kept.** Oxlint picks `tsrs-lint` once
  `tsrs` is installed, so the other package would sit unused.
- **`TSRS_FAST=1` in place of the flag.** It has to be set on every machine and in every job, and a
  run without it checks in another mode without saying so (P2).
- **`tsrs` in its default mode.** It follows TypeScript's own checker settings more closely, and is
  slower.
- **Rewriting the consumers' `void count;` lines.** They are hand-written users of the outputs, and
  the older rule reported nothing there, so turning the rule off loses no check.
