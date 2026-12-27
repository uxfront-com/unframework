# The Vue target

What to watch for when you change `packages/target-vue`, the Vue target. The root `AGENTS.md`
holds the rules every target follows (Targets and the IR).

## Watch for

These are the hard cells (plan §6). Each one has, or will have, its own `semantics/*` cases.

The reference target: its output writes every shared expectation, but those of a case that names its
own (ADR-0057). The setup is copied as written, with `watchEffect` as `watchPostEffect` and template
refs keyed by their binding's name. State not known to be a primitive is a `shallowRef`, watched
through a getter. It renders single-selection list boxes differently, so `listbox` is unsupported.
Every optional prop without a default gets `= undefined`, or Vue casts an absent boolean to `false`
(ADR-0034). A model's array or object default is a function that returns it, the only form Vue's
types take.

Composition: a recursive component names itself with `defineOptions({ name })` and writes its own
tag, and a child named like a Vue built-in (`BaseTransition`, `Component`, `KeepAlive`, `Suspense`,
`Teleport`, `Transition`, `TransitionGroup`) is imported, written and named as `<X>Component`.
`defineSlots` types each slot's return `unknown`, fallthrough is Vue's own `$attrs`, the props' rest
is `v-bind="$attrs"` on its element (`restAttrs($attrs)` there and `scopeAttrs($attrs)` on the root
where it is not the root, its attributes typed behind `/* @vue-ignore */`), a ref on a child that
exposes nothing is a `computed` of the child instance's `$el`, or `toRef(() => …)` where the child's
root is a `<component is>`, whose `$el` changes with its tag (ADR-0122), L4's content
mapper types a consumer's `id` or `@click` from the root, as vue-tsc's `fallthroughAttributes` does
(ADR-0118, ADR-0174), a range input's `v-model` takes `.number`, a bound `<textarea>` takes a local directive,
`vTextCaret`, that puts its caret after its text once mounted (ADR-0095), and an injection key is a
`Symbol` in a `<script lang="ts">` block beside `<script setup>`.

Attributes Vue's types lack: `popover`, `popovertarget` and `popovertargetaction` are one object
binding (`VUE_UNTYPED_ATTRIBUTES` in `packages/codegen/src/markup/vue.ts`, ADR-0147), `v-bind.attr`
beside another one, so `v-bind="$attrs"` stays as written. After a Vue bump,
`test/untyped-attributes.test.ts` fails for each name Vue now declares: take it out of the table.

Styles: `<style src="./Card.uf.tsx.css">`, without `scoped`, which plugin-vue loads through the
unplugin. A `style` bound to a value is `:style` and a class collection `:class`, both Vue's own,
and a vendor-prefixed key keeps its kebab case.

## Change what Vue emits

1. Edit `packages/target-vue/src`.
2. Run the target's own tests: `emit` and render-parity, which render through the real framework.
3. Run `pnpm test:update`, and read the diff of `__output__/vue/`.
4. Run that target's `toolchain:`, `ssr:` and `browser:` projects.
