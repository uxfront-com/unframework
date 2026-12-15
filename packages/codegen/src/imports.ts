import type * as AST from "@oxc-project/types";
import { expressionsOf, walk } from "@unframework.dev/ir";
import type { ModuleImport, UfComponent, UfModule } from "@unframework.dev/ir";

import { importDeclaration, importDefaultSpecifier, importSpecifier } from "./js/builders.ts";
import { NameScope } from "./names.ts";

interface ModuleImports {
	defaultName?: string;
	names: Map<string, { local: string; type: boolean }>;
	/** Further local names of a named import the source binds twice (`{ AKey as A, AKey as B }`). */
	aliases: Array<{ name: string; local: string; type: boolean }>;
	sideEffect: boolean;
}

/**
 * Collects the imports a target's output needs and prints them in a stable order: by module,
 * then by name. Adding the same import twice is a no-op. Local names never collide: with each
 * other, or with the names the module declares itself (a component named `Component` beside
 * Angular's `Component` decorator), which the constructor reserves; a taken name gets the
 * first free `_1`, `_2`… suffix, so the output stays deterministic.
 *
 * Its {@link NameScope} is the output file's: a target reserves the source's names in it
 * (`sourceNames`) and claims its own locals from it (`props`, `cx`), so imports and locals
 * never collide either (ADR-0035).
 */
export class ImportSet {
	readonly #modules = new Map<string, ModuleImports>();
	/** The pass-through imports, by module, in the order added (`addPassThrough`). */
	readonly #passThrough = new Map<string, Array<{ imported: string; local: string }>>();
	/** The output file's names: imports, reserved source names and claimed locals. */
	readonly scope: NameScope;

	/**
	 * `reserved`: the names the module itself declares, which no import may take, or the
	 * output file's name scope to share.
	 */
	constructor(reserved: Iterable<string> | NameScope = []) {
		this.scope = reserved instanceof NameScope ? reserved : new NameScope(reserved);
	}

	#module(source: string): ModuleImports {
		let entry = this.#modules.get(source);
		if (!entry) {
			entry = { names: new Map(), aliases: [], sideEffect: false };
			this.#modules.set(source, entry);
		}
		return entry;
	}

	/** Marks names as taken, as they are: see {@link NameScope.reserve}. */
	reserve(...names: Array<string>): void {
		this.scope.reserve(...names);
	}

	/** Takes a free local name for the output's own use: see {@link NameScope.claim}. */
	claim(name: string): string {
		return this.scope.claim(name);
	}

	/**
	 * Imports a named binding: `import { name } from "source"`, or `name as local` when its name
	 * is taken. Returns the local name to refer to it by. `exact` keeps a local name the source
	 * declares itself (an imported injection key's, ADR-0054), which the scope reserves already.
	 */
	add(
		source: string,
		name: string,
		options: { type?: boolean; local?: string; exact?: boolean } = {},
	): string {
		const entry = this.#module(source);
		const existing = entry.names.get(name);
		if (
			existing &&
			options.exact &&
			options.local !== undefined &&
			options.local !== existing.local
		) {
			// The source binds the name twice: each local is its own, so each is imported.
			if (!entry.aliases.some((alias) => alias.local === options.local)) {
				this.scope.reserve(options.local);
				entry.aliases.push({ name, local: options.local, type: Boolean(options.type) });
			}
			return options.local;
		}
		if (existing) {
			existing.type &&= Boolean(options.type);
			return existing.local;
		}
		if (options.exact) {
			this.scope.reserve(options.local ?? name);
		}
		const local = options.exact ? (options.local ?? name) : this.scope.claim(options.local ?? name);
		entry.names.set(name, { local, type: Boolean(options.type) });
		return local;
	}

	/**
	 * Imports a default binding: `import local from "source"`. Returns the local name. `exact`
	 * keeps a name the source declares itself (a child component's local name, ADR-0053), which
	 * the scope reserves already.
	 */
	addDefault(source: string, local: string, options: { exact?: boolean } = {}): string {
		const entry = this.#module(source);
		if (options.exact) {
			this.scope.reserve(local);
		}
		entry.defaultName ??= options.exact ? local : this.scope.claim(local);
		return entry.defaultName;
	}

	/** Imports a module for its side effects: `import "source"`. */
	addSideEffect(source: string): void {
		this.#module(source).sideEffect = true;
	}

	/**
	 * Imports a module that passes through as written (ADR-0064): by name, under the source's own
	 * local name, which the scope reserves, or for its effect alone. These imports follow the
	 * sorted ones, in the order they are added, each module once: an engine's setup module, or two
	 * engines' stylesheets, depend on their order.
	 */
	addPassThrough(source: string, name?: { imported: string; local: string }): void {
		let names = this.#passThrough.get(source);
		if (!names) {
			this.#passThrough.set(source, (names = []));
		}
		if (!name || names.some(({ local }) => local === name.local)) {
			return;
		}
		this.scope.reserve(name.local);
		names.push(name);
	}

	get size(): number {
		return this.#modules.size + this.#passThrough.size;
	}

	/** The import declarations, sorted by module and name, then the pass-through ones in order. */
	toDeclarations(): Array<AST.ImportDeclaration> {
		const passThrough = [...this.#passThrough].map(([source, names]) =>
			importDeclaration(
				source,
				names.map(({ imported, local }) => importSpecifier(imported, local, "value")),
			),
		);
		return [...this.#sorted(), ...passThrough];
	}

	#sorted(): Array<AST.ImportDeclaration> {
		return [...this.#modules.keys()].toSorted().map((source) => {
			const entry = this.#modules.get(source)!;
			const specifiers: Array<AST.ImportDeclarationSpecifier> = [];
			if (entry.defaultName) {
				specifiers.push(importDefaultSpecifier(entry.defaultName));
			}
			const names = [
				...entry.names.entries(),
				...entry.aliases.map(({ name, ...value }) => [name, value] as const),
			].toSorted(([a, x], [b, y]) =>
				a < b ? -1 : a > b ? 1 : x.local < y.local ? -1 : x.local > y.local ? 1 : 0,
			);
			const allTypes =
				names.length > 0 && names.every(([, value]) => value.type) && !entry.defaultName;
			for (const [name, value] of names) {
				specifiers.push(
					importSpecifier(name, value.local, value.type && !allTypes ? "type" : "value"),
				);
			}
			return importDeclaration(source, specifiers, allTypes ? "type" : "value");
		});
	}
}

/** An import every output keeps as written, with the names a component's template reads. */
export interface PassThroughUse {
	specifier: string;
	/** The names the template reads, by the name the module exports and the source's local. */
	names: Array<{ imported: string; local: string }>;
}

/**
 * The imports every output keeps as written that a component's output needs (plan §4.4,
 * ADR-0064), in the IR's order: each side-effect import, and each named import with the names the
 * component's template calls, by the name the source binds, which the template reads as written.
 * The plugin that registers each module resolves it.
 */
export function passThroughImports(
	component: UfComponent,
	module: UfModule,
): Array<PassThroughUse> {
	const read = new Set<string>();
	for (const { expression } of expressionsOf(component)) {
		for (const reference of expression.refs) {
			if (reference.kind === "Import") {
				read.add(reference.name);
			}
		}
	}
	return (module.passThroughImports ?? []).flatMap((entry): Array<PassThroughUse> => {
		const names = entry.names
			.filter(({ local }) => read.has(local))
			.map(({ imported, local }) => ({ imported, local }));
		return entry.names.length && !names.length ? [] : [{ specifier: entry.specifier, names }];
	});
}

/** Adds the imports every output keeps as written to a component's ({@link passThroughImports}). */
export function addPassThroughImports(
	component: UfComponent,
	module: UfModule,
	imports: ImportSet,
): void {
	for (const { specifier, names } of passThroughImports(component, module)) {
		if (!names.length) {
			imports.addPassThrough(specifier);
		}
		for (const name of names) {
			imports.addPassThrough(specifier, name);
		}
	}
}

/**
 * A component a component's template renders, and how its output imports the child's output
 * (ADR-0053): by the specifier of the child's output file, in the same output tree at the same
 * relative path as the sources, as the default or by name.
 */
export interface ChildImport {
	/** The name the template uses: the import's local name, or a component's own. */
	local: string;
	/** The child's own name, which names its output file. */
	name: string;
	/**
	 * `./Field.vue`, `../shared/field`: the child's output file as `file` names it, or the package
	 * its import maps to (`package`).
	 */
	specifier: string;
	/**
	 * How the child's output exports it: a script target keeps the source's export kind. A package
	 * exports it by its name.
	 */
	export: "default" | "named";
	/**
	 * Whether `specifier` is a package's, which exports the child by its `name` (ADR-0145): a
	 * single-file component target imports it by that name, not as its file's default. Absent for
	 * an output file.
	 */
	package?: true;
	/** Whether the component renders itself (recursion). */
	self: boolean;
}

/**
 * The components a component's template renders, each once, in the order the template first
 * names them, with the specifier of each one's output file: `file(name)` is the output file a
 * target names a component's by, without `./` (`Field.vue`, `field`). A child of the same module
 * is a sibling file; the module's non-exported ones are exported by name from it, so their
 * siblings can import them (ADR-0053).
 */
export function childImports(
	component: UfComponent,
	module: UfModule,
	file: (name: string) => string,
): Array<ChildImport> {
	const used: Array<string> = [];
	walk(component.render, {
		enter(node) {
			const names =
				node.kind === "Component"
					? [node.component]
					: node.kind === "Dynamic"
						? node.candidates.flatMap((each) => (each.kind === "Component" ? [each.component] : []))
						: [];
			for (const name of names) {
				if (!used.includes(name)) {
					used.push(name);
				}
			}
		},
	});
	return used.map((local): ChildImport => {
		for (const entry of module.imports ?? []) {
			const imported = entry.names.find(
				(name) => name.kind === "Component" && name.local === local,
			);
			if (!imported) {
				continue;
			}
			const api = entry.api.components.find((each) =>
				imported.imported === "default"
					? each.export === "default"
					: each.export === "named" && each.name === imported.imported,
			)!;
			const mapped = entry.package !== undefined;
			return {
				local,
				name: api.name,
				specifier: importedSpecifier(entry, file(api.name)),
				export: api.export === "default" && !mapped ? "default" : "named",
				...(mapped ? { package: true as const } : {}),
				self: false,
			};
		}
		const exported = module.exports.some(
			(entry) => entry.local === local && entry.kind === "default",
		);
		return {
			local,
			name: local,
			specifier: `./${file(local)}`,
			export: exported ? "default" : "named",
			self: local === component.name,
		};
	});
}

/**
 * The specifier an output imports one output file of an imported `.uf.tsx` module by, `output`
 * as a target names it: beside the module's file (ADR-0053), or the package the import maps to,
 * which exports what the module's outputs do by their names (ADR-0145).
 */
export function importedSpecifier(entry: ModuleImport, output: string): string {
	if (entry.package !== undefined) {
		return entry.package;
	}
	const directory = entry.file.includes("/")
		? entry.file.slice(0, entry.file.lastIndexOf("/") + 1)
		: "";
	const path = `${directory}${output}`;
	return path.startsWith("../") ? path : `./${path}`;
}

/**
 * The component whose output declares a module's injection keys (ADR-0054): its main one, the
 * default export, else its first exported component, else its first.
 */
export function keyOwner(
	components: ReadonlyArray<{ name: string; export?: "default" | "named" | "local" }>,
	exports: ReadonlyArray<{ kind: "default" | "named"; local: string }> = [],
): string | undefined {
	const exported = exports.find((entry) => entry.kind === "default") ?? exports[0];
	if (exported) {
		return exported.local;
	}
	const main =
		components.find((component) => component.export === "default") ??
		components.find((component) => component.export === "named") ??
		components[0];
	return main?.name;
}

/**
 * An injection key a component's setup names (ADR-0054), and the output file it is imported
 * from: each target writes a module's keys into the output of its main component (`keyOwner`).
 */
export interface KeyImport {
	/** The name the setup uses. */
	local: string;
	/** The key's own name, which its module exports. */
	name: string;
	/** `./Tabs.vue`, `./tabs`: absent for a key the component's own output declares. */
	specifier?: string;
}

/**
 * The keys a component's `provide` and `inject` name, each once, in source order, with the
 * output file each is imported from: `file(name)` names a component's output file, as for
 * {@link childImports}.
 */
export function keyImports(
	component: UfComponent,
	module: UfModule,
	file: (name: string) => string,
): Array<KeyImport> {
	const used: Array<string> = [];
	for (const item of component.setup) {
		if ((item.kind === "Provide" || item.kind === "Inject") && !used.includes(item.key)) {
			used.push(item.key);
		}
	}
	return used.map((local): KeyImport => {
		for (const entry of module.imports ?? []) {
			const imported = entry.names.find((name) => name.kind === "Key" && name.local === local);
			const owner = keyOwner(entry.api.components);
			if (!imported || owner === undefined) {
				continue;
			}
			return {
				local,
				name: imported.imported,
				specifier: importedSpecifier(entry, file(owner)),
			};
		}
		const owner = keyOwner(module.components, module.exports)!;
		return owner === component.name
			? { local, name: local }
			: { local, name: local, specifier: `./${file(owner)}` };
	});
}

/**
 * Whether a child's setup awaits (ADR-0101), as a parent reads it: an imported child's API says,
 * and one of the module's own components says through its setup.
 */
export function childIsAsync(module: UfModule, local: string): boolean {
	for (const entry of module.imports ?? []) {
		const imported = entry.names.find((name) => name.kind === "Component" && name.local === local);
		if (!imported) {
			continue;
		}
		const api = entry.api.components.find((each) =>
			imported.imported === "default"
				? each.export === "default"
				: each.export === "named" && each.name === imported.imported,
		);
		return api?.async === true;
	}
	const own = module.components.find((component) => component.name === local);
	return own?.setup.some((item) => item.kind === "Await") ?? false;
}
