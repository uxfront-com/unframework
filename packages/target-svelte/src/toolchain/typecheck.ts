// L4 for Svelte: TypeScript 7's `tsc` over every file, which reads `.svelte` through Svelte's content
// mapper (ADR-0173). L4 is the type check: the Svelte compiler's own diagnostics (a11y, legacy
// syntax) are L3's, so they stay attributed to L3 in the matrix.
import { readFileSync } from "node:fs";

import type { ToolchainContext, ToolchainMessage } from "@unframework.dev/codegen";
import { typecheckWithTsgo, unresolvedImports } from "@unframework.dev/codegen/toolchain-node";
import type { TsgoOptions } from "@unframework.dev/codegen/toolchain-node";
import type * as SvelteCompilerModule from "svelte/compiler";

type Parse = (typeof SvelteCompilerModule)["parse"];

const TSGO: TsgoOptions = {
	// The toolchain's `typescript` is TypeScript 6, which its lint needs.
	typescript: "@typescript/native",
	runExternalCode: true,
	// The mapper then reports a file Svelte cannot parse at the error, and not as a failed
	// transform on line 1 (TS18069).
	env: { SVELTE_TS_CONTENT_MAPPER_EMIT_ON_TEMPLATE_ERROR: "false" },
};

/**
 * Type-checks Svelte files with the toolchain directory's TypeScript 7 and tsconfig, which names
 * Svelte's content mapper, and returns every diagnostic by file, as {@link typecheckWithTsgo}
 * does. It adds an error for each import of a `.svelte` file that does not exist: `svelte`
 * declares every `*.svelte` module, so tsc accepts it.
 */
export async function typecheck(
	files: ReadonlyArray<string>,
	context: ToolchainContext,
): Promise<Map<string, Array<ToolchainMessage>>> {
	const [results, unresolved] = await Promise.all([
		typecheckWithTsgo(files, context, TSGO),
		unresolvedImports(files, context, TSGO),
	]);
	// The trace names a specifier once for each import of it, and the source holds them all.
	const missing = new Map<string, Set<string>>();
	for (const { path, specifier } of unresolved) {
		if (specifier.endsWith(".svelte")) {
			missing.set(path, (missing.get(path) ?? new Set()).add(specifier));
		}
	}
	if (missing.size > 0) {
		// Loaded on demand: most runs miss no file.
		const { parse } = await import("svelte/compiler");
		for (const [path, specifiers] of missing) {
			const messages = missingModules(parse, path, specifiers);
			results.set(path, [...(results.get(path) ?? []), ...messages]);
		}
	}
	return results;
}

/**
 * TypeScript's error for a module that does not exist, at each import of `specifiers` in a file.
 * A specifier whose import Svelte's parser does not find has one error, without a position.
 */
function missingModules(
	parse: Parse,
	path: string,
	specifiers: ReadonlySet<string>,
): Array<ToolchainMessage> {
	const source = readFileSync(path, "utf8");
	const imports = importsOf(parse, path, source).filter(({ specifier }) =>
		specifiers.has(specifier),
	);
	const found = new Set(imports.map(({ specifier }) => specifier));
	return [
		...imports.map(({ specifier, start, bare }) => {
			const before = source.slice(0, start).split("\n");
			const position = { line: before.length, column: before.at(-1)!.length + 1 };
			return bare
				? {
						message: `Cannot find module or type declarations for side-effect import of '${specifier}'.`,
						...position,
						code: "TS2882",
					}
				: { message: cannotFind(specifier), ...position, code: "TS2307" };
		}),
		...[...specifiers]
			.filter((specifier) => !found.has(specifier))
			.map((specifier) => ({ message: cannotFind(specifier), code: "TS2307" })),
	];
}

const cannotFind = (specifier: string) =>
	`Cannot find module '${specifier}' or its corresponding type declarations.`;

/** One import in a file: its specifier, where that starts, and whether it binds nothing. */
interface Import {
	specifier: string;
	start: number;
	bare: boolean;
}

/** What wraps a module, so that Svelte's parser reads it as a component's script. */
const SCRIPT = ['<script lang="ts">', "</script>"] as const;

/** Every import in a component or a module, in source order. None where Svelte cannot parse it. */
function importsOf(parse: Parse, path: string, source: string): Array<Import> {
	const [open, close] = path.endsWith(".svelte") ? ["", ""] : SCRIPT;
	const imports: Array<Import> = [];
	const visit = (value: unknown): void => {
		if (typeof value !== "object" || value === null) {
			return;
		}
		const node = value as SyntaxNode;
		// The specifier of an import or a re-export, of an `import()`, and of an `import()` type.
		const from = node.source ?? (node.type === "TSImportType" ? node.argument : undefined);
		const [text, ...rest] = from?.quasis ?? [];
		const specifier = from?.value ?? (rest.length === 0 ? text?.value.cooked : undefined);
		if (from && typeof specifier === "string") {
			const start = from.start - open.length;
			// `import {} from` binds nothing either, and TypeScript reads it as any other import.
			const clause = source.slice(node.start - open.length, start);
			const bare = node.specifiers?.length === 0 && !clause.includes("{");
			imports.push({ specifier, start, bare });
		}
		for (const [key, child] of Object.entries(value)) {
			if (key !== "metadata") {
				visit(child);
			}
		}
	};
	try {
		visit(parse(open + source + close, { modern: true }));
	} catch {
		return [];
	}
	return imports.toSorted((a, b) => a.start - b.start);
}

/** The parts of an ESTree node that hold an import's specifier: a string, or a plain template. */
interface SyntaxNode {
	type?: string;
	start: number;
	specifiers?: ReadonlyArray<unknown>;
	source?: Specifier | null;
	argument?: Specifier;
}

interface Specifier {
	start: number;
	value?: unknown;
	quasis?: ReadonlyArray<{ value: { cooked: string } }>;
}
