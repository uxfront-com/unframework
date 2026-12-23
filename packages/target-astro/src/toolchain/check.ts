// Layer L4 for Astro: TypeScript 7's `tsc` over every file, which reads `.astro` through Astro's
// content mapper (ADR-0173).
import type { ToolchainContext, ToolchainMessage } from "@unframework.dev/codegen";
import { typecheckWithTsgo } from "@unframework.dev/codegen/toolchain-node";

/**
 * Type-checks Astro files with the toolchain directory's TypeScript 7 and tsconfig, which names
 * Astro's content mapper, and returns every diagnostic by file, as {@link typecheckWithTsgo} does.
 */
export function astroTypecheck(
	files: ReadonlyArray<string>,
	context: ToolchainContext,
): Promise<Map<string, Array<ToolchainMessage>>> {
	return typecheckWithTsgo(files, context, {
		// The toolchain's `typescript` is TypeScript 6, which its lint needs.
		typescript: "@typescript/native",
		runExternalCode: true,
	});
}
