// Astro's shared helper modules (ADR-0121): each helper of an emulated capability is one module in
// the output tree's `_unframework/` directory, and each component that uses it imports it in its
// frontmatter by a relative path. Each helper's text depends only on the helper (R1). `uniqueId`
// stays inline, since it reads `Astro.locals` (R3), and so does the fallthrough helper
// `withoutScope`, which the plan of UXF-982 decides on. Context (ADR-0143) is the one helper that
// imports more than its framework: Node's `AsyncLocalStorage`, which follows the render's async
// work, where a value on `Astro.locals` or in a module would reach a provider's siblings, which
// Astro renders concurrently.
import type { EmitContext } from "@unframework.dev/codegen";

import { scopeAttributesHelper, styleObjectHelper } from "./frontmatter.ts";

/** A helper Astro shares, by the name its module exports. */
export type SharedHelper = "scopeAttributes" | "styleObject" | "injectContext" | "ContextScope";

/** Context's module (ADR-0143): `provideContext` runs a render in a scope, `injectContext` reads it. */
const CONTEXT = "context.ts";

/**
 * Context's module (ADR-0143). Every copy shares one store, kept on `globalThis` under a registered
 * symbol whose name carries its version, as the hook queue is, so two output trees in one app (a
 * package's and the app's own) read one scope. It calls only `run` and `getStore`, the part of
 * `AsyncLocalStorage` every server runtime Astro deploys to has (WinterTC's common subset).
 */
const contextCode = [
	'import { AsyncLocalStorage } from "node:async_hooks";',
	"",
	"type Context = ReadonlyMap<string, unknown>;",
	"",
	'const key: unique symbol = Symbol.for("unframework.astro-context@1");',
	"const shared = globalThis as typeof globalThis & { [key]?: AsyncLocalStorage<Context> };",
	"const scope = (shared[key] ??= new AsyncLocalStorage<Context>());",
	"",
	"/** Runs `render` with `entries` provided, over what its ancestors provide. */",
	"export function provideContext<T>(",
	"  entries: ReadonlyArray<readonly [string, unknown]>,",
	"  render: () => T,",
	"): T {",
	"  return scope.run(new Map([...(scope.getStore() ?? []), ...entries]), render);",
	"}",
	"",
	"/** The value the nearest provider gives `key`, or `fallback` where none does. */",
	"export function injectContext(key: string, fallback?: unknown): unknown {",
	"  const context = scope.getStore();",
	"  return context?.has(key) ? context.get(key) : fallback;",
	"}",
].join("\n");

/**
 * The component a provider wraps its markup in (ADR-0143): it renders its content into a string
 * inside the provider's scope, so every component in it, the provider's own children and what fills
 * its slots, reads what it provides.
 */
const contextScopeCode = [
	"---",
	`import { provideContext } from "./${CONTEXT.replace(/\.ts$/, "")}";`,
	"",
	"interface Props {",
	"  entries: ReadonlyArray<readonly [string, unknown]>;",
	"}",
	"",
	'const html = await provideContext(Astro.props.entries, () => Astro.slots.render("default"));',
	"---",
	"",
	"<Fragment set:html={html} />",
].join("\n");

/** Exports the declaration of `name` in a helper's code: `function cx(` → `export function cx(`. */
function exported(code: string, name: string): string {
	return code.replace(new RegExp(`^function ${name}\\b`, "m"), `export function ${name}`);
}

/** Every module Astro shares: its file in `_unframework/`, and its text. */
const MODULES: Readonly<Record<SharedHelper, { file: string; code: string }>> = {
	scopeAttributes: {
		file: "scopeAttributes.ts",
		code: exported(scopeAttributesHelper("scopeAttributes"), "scopeAttributes"),
	},
	styleObject: {
		file: "styleObject.ts",
		code: exported(styleObjectHelper("styleObject"), "styleObject"),
	},
	injectContext: { file: CONTEXT, code: contextCode },
	ContextScope: { file: "ContextScope.astro", code: contextScopeCode },
};

/**
 * Puts a shared helper in its module through `helper`, for the output at `from`, and gives the
 * specifier its frontmatter imports it by, without `.ts`, as Astro imports a `.ts` module. A
 * component helper keeps its `.astro`. `ContextScope` puts the module it imports beside it.
 */
export function sharedHelper(
	helper: NonNullable<EmitContext["helper"]>,
	from: string,
): (name: SharedHelper) => string {
	return (name) => {
		if (name === "ContextScope") {
			const { file, code } = MODULES.injectContext;
			helper(file, `${code}\n`, from);
		}
		const { file, code } = MODULES[name];
		return helper(file, `${code}\n`, from).replace(/\.ts$/, "");
	};
}
