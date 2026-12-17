// Angular's shared helper modules (ADR-0121): each helper of an emulated capability that passes
// R1 to R4 is one module in the output tree's `_unframework/` directory, and each output that uses
// it imports it by a relative path and lists a directive or a pipe in its `imports`, as ngtsc's
// type-check needs (NG3004). Inside a module, every framework name is imported by its own name,
// so its text depends only on the helper (R1, A2). A component imports a helper by the module's
// export name, or under the name the source leaves free (`ScopeAttributes as ScopeAttributes_1`),
// the same in every component of a source, so the unplugin's join writes one import (A3,
// ADR-0053). `Transition` and `TransitionRegion` stay inline: `inject(TransitionRegion)` looks
// through every ancestor's injector, across component hosts, so one shared class would let a
// child's transition find its parent's region (R2). So do the directive runner, `Teleport`,
// `idCounter`, `nextTick`, the once-guard and the short model helpers (R2 to R4). `Fallthrough`
// keeps its state per instance, so it is shared, and the listeners' types with it, in a module of
// their own, `Listeners.ts`, which a component imports with `import type`: one import text per
// module, so the join meets no name twice (A3).
import { hookQueueCode, ImportSet, js, Placeholders, printProgram } from "@unframework.dev/codegen";
import type { EmitContext } from "@unframework.dev/codegen";

import {
	directiveCode,
	numberTextDirectiveCode,
	scopeDirectiveCode,
	spaced,
	textCaretDirectiveCode,
	trustedHtmlPipeCode,
} from "./directives.ts";
import type { DirectiveSpec } from "./directives.ts";
import { fallthroughClassCode, listenersTypeCode } from "./fallthrough.ts";
import { modelHelperCode } from "./models.ts";
import { showChildModelCode, showModelCode } from "./show-model.ts";
import type { CoreName } from "./show-model.ts";

/**
 * A shared helper: its module's code after its imports, which it adds to `imports`, or a function
 * that prints that code once the placeholders it made can be printed.
 */
type ModuleCode = (imports: ImportSet, placeholders: Placeholders) => string | (() => string);

/** Exports the declaration of `name`: `function styleObject(` → `export function styleObject(`. */
function exported(code: string, name: string): string {
	return code.replace(new RegExp(`^(function|class) ${name}\\b`, "m"), "export $1 " + name);
}

/** Imports a sibling helper module, `./looseToNumber`, as a helper module imports another (A1). */
function sibling(imports: ImportSet, name: string): string {
	return imports.add(`./${name}`, name, { exact: true });
}

/** Imports what a helper names of `@angular/core` into its module. */
function importing(imports: ImportSet): CoreName {
	return (name, type = false) => imports.add("@angular/core", name, { type });
}

/** The helpers each shared helper's module imports. */
const DEPENDENCIES: Readonly<Record<string, ReadonlyArray<string>>> = {
	modelText: ["looseToNumber"],
	writeModelText: ["looseToNumber"],
	injectShowModel: ["modelText"],
	Fallthrough: ["Listeners"],
};

/** The module of a helper that another module exports, by the helper's export name. */
const MODULE_OF: Readonly<Record<string, string>> = { SvgListeners: "Listeners" };

/**
 * Every helper Angular shares by a fixed name, the module's export name. The event directives
 * are shared too, one module per event and option (`ClickCapture.ts`), named by
 * {@link directiveModule}.
 */
const SHARED_HELPERS: Readonly<Record<string, ModuleCode>> = {
	// `scopes` stays the module's own: only the directive's `ngOnInit` reads and writes it, keyed by
	// its component's host, so sharing the map changes no lookup (R2).
	ScopeAttributes: (imports) =>
		scopeDirectiveCode({ className: "ScopeAttributes", scopes: "scopes" }, imports),
	TextCaret: (imports) => textCaretDirectiveCode("TextCaret", imports),
	NumberText: (imports) => numberTextDirectiveCode("NumberText", imports),
	TrustedHtmlPipe: (imports) =>
		exported(trustedHtmlPipeCode("TrustedHtmlPipe", imports), "TrustedHtmlPipe"),
	queueHook: () => exported(hookQueueCode("queueHook"), "queueHook"),
	styleObject: () => exported(modelHelperCode("styleObject", "styleObject"), "styleObject"),
	looseToNumber: () => exported(modelHelperCode("looseToNumber", "looseToNumber"), "looseToNumber"),
	modelText: (imports) =>
		exported(
			modelHelperCode("modelText", "modelText", sibling(imports, "looseToNumber")),
			"modelText",
		),
	injectShowModel: (imports) =>
		exported(
			showModelCode("injectShowModel", sibling(imports, "modelText"), importing(imports)),
			"injectShowModel",
		),
	injectShowChildModel: (imports) =>
		exported(
			showChildModelCode("injectShowChildModel", importing(imports)),
			"injectShowChildModel",
		),
	// Both event maps' types, so the module's text is one wherever it is shared (R1).
	Listeners: () =>
		`${listenersTypeCode("Listeners", "HTMLElementEventMap", true)}\n${listenersTypeCode("SvgListeners", "SVGElementEventMap", true)}`,
	// Its state is the instance's own: the element, the renderer, what it wrote and listens to (R2).
	Fallthrough: (imports) =>
		fallthroughClassCode(
			"Fallthrough",
			["Listeners", "SvgListeners"]
				.map((name) => imports.add("./Listeners", name, { type: true, exact: true }))
				.join(" | "),
			(name, type = false) => imports.add("@angular/core", name, { type }),
			(name) => imports.add("@angular/common", name),
		),
	writeModelText: (imports) => {
		imports.add("@angular/core", "WritableSignal", { type: true });
		return exported(
			modelHelperCode("writeModelText", "writeModelText", sibling(imports, "looseToNumber")),
			"writeModelText",
		);
	},
};

/** The names of the helpers Angular shares by a fixed name. */
export const SHARED_HELPER_NAMES: ReadonlyArray<string> = Object.keys(SHARED_HELPERS);

/** The text of a module: its imports, then its code. */
function moduleText(code: ModuleCode): string {
	const imports = new ImportSet();
	const placeholders = new Placeholders();
	const built = code(imports, placeholders);
	return placeholders.print(() => {
		const body = (typeof built === "string" ? built : built()).trim();
		const declarations = imports.toDeclarations();
		const head = declarations.length ? `${printProgram(js.program(declarations)).trim()}\n\n` : "";
		return `${head}${body}\n`;
	});
}

/** The text of a shared helper's module, by its export name. */
export function sharedModule(name: string): string {
	return moduleText(SHARED_HELPERS[name]!);
}

/** The module of the directive that listens to one event with one option, `ClickCapture.ts`. */
export function directiveModule(spec: DirectiveSpec): string {
	return moduleText((imports, placeholders) => {
		const { decorator, statements } = directiveCode(
			{ ...spec, className: spec.name },
			imports,
			placeholders,
		);
		return () => `${decorator}\n${spaced(printProgram(js.program(statements)))}`;
	});
}

/** A shared helper an output file uses: its export name, its local name and its module. */
export interface SharedUse {
	name: string;
	local: string;
	/** The module's text, for a helper of no fixed name (an event directive). */
	contents?: string;
	/** Whether it is a type, which the file imports with `import type`. */
	type?: boolean;
}

/**
 * Puts the shared helpers an output file uses in their modules, through `helper`, and imports
 * each into `imports` under its local name, the one the plan claimed.
 */
export function importShared(
	helper: NonNullable<EmitContext["helper"]>,
	from: string,
	imports: ImportSet,
	used: Iterable<SharedUse>,
): void {
	const put = (name: string, contents?: string): string => {
		const module = MODULE_OF[name] ?? name;
		for (const dependency of DEPENDENCIES[module] ?? []) {
			put(dependency);
		}
		// Angular's outputs import a sibling by its name, without the extension (`./card-icon`).
		return helper(`${module}.ts`, contents ?? sharedModule(module), from).replace(/\.ts$/, "");
	};
	for (const { name, local, contents, type = false } of used) {
		imports.add(put(name, contents), name, { local, exact: true, type });
	}
}
