// Context on Astro (ADR-0143): a provider renders its markup inside a scope that follows the
// render's async work (`ContextScope`, a shared helper), and an injector reads the scope it renders
// in, so every component a provider renders, its own children and what fills its slots, reads what
// it provides, and its siblings, which Astro renders concurrently, never do. A key's value goes by
// its `Symbol`'s description, as Qwik's context id does (ADR-0054).
import { needsParentheses, rewriteCode } from "@unframework.dev/codegen";
import type { UfComponent, UfModule } from "@unframework.dev/ir";

import type { Spelling } from "./spelling.ts";

/** The id a key's value is provided and injected by, for the module's own key or one it imports. */
export function keyDescription(module: UfModule, local: string): string {
	for (const entry of module.imports ?? []) {
		const imported = entry.names.find((name) => name.kind === "Key" && name.local === local);
		const key = imported && entry.api.keys.find((each) => each.name === imported.imported);
		if (key) {
			return key.description;
		}
	}
	return module.keys!.find((key) => key.name === local)!.description;
}

/**
 * A provider's markup inside the scope that provides its values, in source order, so a later
 * `provide` of a key wins: `<ContextScope entries={[["uf.locale", locale]]}>…</ContextScope>`.
 * `scope` claims the helper's name, called only where the component provides.
 */
export function providedMarkup(
	markup: string,
	component: UfComponent,
	module: UfModule,
	spelling: Spelling,
	scope: () => string,
): string {
	const entries = component.setup.flatMap((item) => {
		if (item.kind !== "Provide") {
			return [];
		}
		// A sequence is parenthesized, where a comma would start another element.
		const value = rewriteCode(item.value, component, spelling.rules, "pure");
		const element = needsParentheses(value, "argument") ? `(${value})` : value;
		return [`[${JSON.stringify(keyDescription(module, item.key))}, ${element}]`];
	});
	if (!entries.length) {
		return markup;
	}
	const tag = scope();
	return `<${tag} entries={[${entries.join(", ")}]}>\n${markup}\n</${tag}>`;
}
