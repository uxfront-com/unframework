# The Solid 2 target

What to watch for when you change `packages/target-solid2`, the Solid 2 target. The root `AGENTS.md`
holds the rules every target follows (Targets and the IR).

## Watch for

These are the hard cells (plan §6). Each one has, or will have, its own `semantics/*` cases.

`solid@2` (ADR-0102), a fork of the Solid target in `target-solid2`, opt-in, with Solid 2 installed
only in `tests/toolchains/solid2`, from which every solid2 layer resolves it. As Solid but for what
Solid 2 changed: a read sees a write only once Solid flushes, so state is the shared `createState`,
whose read returns the last write, inline where watchers need their flush requested, a derived value
is a function, and the watchers' scheduler is queued at the write and calls `flush()` between pre
and post watchers; hooks run from `onSettled`, with a block body; defaults are `merge` getters,
since `merge` takes `undefined` for a value; contexts default to `null` and are their own providers;
an async setup is an async `createMemo` under `<Loading>`, hydrated with the server's values;
`class` takes an array, a boolean ARIA or enumerated attribute goes through `enumeratedValue`,
listeners with options are added from the `ref`, and a `ref` that creates a computation is a factory
in a `ref` array, since Solid 2 refuses one inside the callback. What falls through splits with
`omit`, which also leaves the scope attributes out of a props' rest spread on another element, by
rule, and a ref on a child that exposes nothing goes through `clearedRef`, since the child's spread
hands it the element from a `ref` callback, where Solid 2 refuses `onCleanup`. Watch the hydration
keys: a primitive the client creates and the server doesn't (`createReaction`) shifts them, so it
lives in a detached root.

A `v-model` is its element's first listener of its event, in one event prop with the element's one
plain listener, or from the `ref` before any others (ADR-0146). Solid 2 applies the spread before the
`ref`, so on the element that takes what falls through, the `ref` also calls the consumer's listener
of a native event it adds bubble listeners of, `modelText`'s included, last (ADR-0149).

Solid 2 writes a bound `value` again whenever another attribute of its element changes, over what
the user is typing, and warns `UNCOMMITTED_INPUT_OVERWRITTEN` (ADR-0148). So a `modelText` field's
first value is written once: `/* @static */`, or only on the server where the element prints a
spread, with `modelText` showing it in the browser. A range input keeps the bound form, since a
static value is written before a bound `max`, and prints it after a bound `min`, `max` or `step`
(ADR-0170). `modelEvent` in `src/listeners.ts` decides which plain fields use `modelText`: those of
a date, time, `email` or `url` type, and those whose model may be written back.

Solid 2 warns the same way when a listener writes a control's model back before the flush (ADR-0169).
`writtenBack` in `src/write-backs.ts` finds the controls where that can happen: those on a
`defineModel`, and those with a listener on them or around them that may write the model. A checkbox
or a radio then writes `checked` once and `modelChecked` shows the model, and a `<select>` marks its
options once and `selectOptions` chooses.

## Change what Solid 2 emits

1. Edit `packages/target-solid2/src`.
2. Run the target's own tests: `emit` and render-parity, which render through the real framework.
3. Run `pnpm test:update`, and read the diff of `__output__/solid2/`.
4. Run that target's `toolchain:`, `ssr:` and `browser:` projects.
