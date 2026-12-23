// L4 for Svelte: TypeScript 7's `tsc` over every file, which reads `.svelte` through Svelte's content
// mapper (ADR-0173). L4 is the type check: the Svelte compiler's own diagnostics (a11y, legacy
// syntax) are L3's, so they stay attributed to L3 in the matrix.
import { readFileSync } from "node:fs";

import type { ToolchainContext, ToolchainMessage } from "@unframework.dev/codegen";
import { typecheckWithTsgo, unresolvedImports } from "@unframework.dev/codegen/toolchain-node";
import type { TsgoOptions } from "@unframework.dev/codegen/toolchain-node";

const TSGO: TsgoOptions = {
	// The toolchain's `typescript` is TypeScript 6, which its lint needs.
	typescript: "@typescript/native",
	runExternalCode: true,
	// The mapper then reports a file Svelte cannot parse at the error, and not as a failed
	// transform on line 1 (TS18069).
	env: { SVELTE_TS_CONTENT_MAPPER_EMIT_ON_TEMPLATE_ERROR: "false" },
};

/** An import's keyword, what stands before its specifier, and the specifier with its quotes. */
const IMPORT = /\b(from|import)(\s*\(?\s*)(["'`])([^"'`\n]+)\3/g;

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
	for (const { path, specifier } of unresolved) {
		if (specifier.endsWith(".svelte")) {
			const messages = missingModule(readFileSync(path, "utf8"), specifier);
			results.set(path, [...(results.get(path) ?? []), ...messages]);
		}
	}
	return results;
}

/**
 * TypeScript's error for a module that does not exist, at each import of `specifier` in a file's
 * source, or without a position where the import is written in a way {@link IMPORT} does not read.
 */
function missingModule(source: string, specifier: string): Array<ToolchainMessage> {
	const found = [...source.matchAll(IMPORT)].filter((match) => match[4] === specifier);
	const message = `Cannot find module '${specifier}' or its corresponding type declarations.`;
	if (found.length === 0) {
		return [{ message, code: "TS2307" }];
	}
	return found.map(({ 0: text, 1: keyword, 2: gap = "", index }) => {
		const quote = index + text.length - specifier.length - 2;
		const before = source.slice(0, quote).split("\n");
		const position = { line: before.length, column: before.at(-1)!.length + 1 };
		return keyword === "import" && !gap.includes("(")
			? {
					message: `Cannot find module or type declarations for side-effect import of '${specifier}'.`,
					...position,
					code: "TS2882",
				}
			: { message, ...position, code: "TS2307" };
	});
}
