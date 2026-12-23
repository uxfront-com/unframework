// Astro users run `astro check`, and L4 runs TypeScript 7's own `tsc` (ADR-0173). `astro check`, on
// the toolchain's TypeScript 6, must agree with it: no error on an output, and one on every misuse.
import { globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { resolveInstalled } from "@unframework.dev/codegen/toolchain-node";
import { expect, it } from "vitest";

import { integrationRoot, toolchainDir } from "./workspace.ts";

/** The part of `@astrojs/language-server` that `astro check` drives. */
interface LanguageServer {
	AstroCheck: new (
		workspacePath: string,
		typescriptPath: string,
		tsconfigPath: string,
	) => {
		lint(options: { fileNames: Array<string> }): Promise<{
			status: string | undefined;
			fileChecked: number;
			fileResult: Array<{
				fileUrl: URL;
				errors: Array<{ severity?: number; range: { start: { line: number } } }>;
			}>;
		}>;
	};
	DiagnosticSeverity: { Error: number; Warning: number };
}

const list = (directory: string, pattern: string) =>
	globSync(pattern, { cwd: directory })
		.toSorted()
		.map((file) => join(directory, file));

it("astro check passes every output and stops every misuse", { timeout: 120_000 }, async () => {
	const outputs = list(integrationRoot, "cases/**/__output__/astro/**/*.{ts,astro}");
	const consumers = list(toolchainDir, "consumers/**/*.astro");
	const expected = consumers.flatMap((path) =>
		readFileSync(path, "utf8")
			.split("\n")
			// The misuse is on the line after its directive (ADR-0059).
			.flatMap((text, index) => (text.includes("@uf-expect") ? [`${path}:${index + 2}`] : [])),
	);
	expect(outputs.length).toBeGreaterThan(0);
	expect(expected.length).toBeGreaterThan(0);

	// Both resolve as `astro check` resolves them.
	const fromCheck = createRequire(resolveInstalled(toolchainDir, "@astrojs/check")!);
	const { AstroCheck, DiagnosticSeverity } = fromCheck(
		"@astrojs/language-server",
	) as LanguageServer;
	const files = [...outputs, ...consumers];
	const declarations = [
		join(toolchainDir, "sheets.d.ts"),
		join(integrationRoot, "styleframe.d.ts"),
		join(integrationRoot, "fixture-engine.d.ts"),
	];
	mkdirSync(join(toolchainDir, ".uf-tmp"), { recursive: true });
	const directory = mkdtempSync(join(toolchainDir, ".uf-tmp", "astro-check-"));
	const tsconfig = join(directory, "tsconfig.json");
	writeFileSync(
		tsconfig,
		JSON.stringify({
			extends: join(toolchainDir, "tsconfig.json"),
			include: [],
			files: [...files, ...declarations],
		}),
	);
	const checker = new AstroCheck(toolchainDir, fromCheck.resolve("typescript"), tsconfig);
	const { status, fileChecked, fileResult } = await checker
		.lint({ fileNames: files })
		.finally(() => rmSync(directory, { recursive: true, force: true }));
	expect({ status, fileChecked }).toEqual({ status: "completed", fileChecked: files.length });
	const { Error: error, Warning: warning } = DiagnosticSeverity;
	const problems = fileResult.flatMap(({ fileUrl, errors }) =>
		errors
			// Without a severity it is an error. Information and hints are editor suggestions.
			.filter(({ severity = error }) => severity === error || severity === warning)
			.map(({ range }) => `${fileURLToPath(fileUrl)}:${range.start.line + 1}`),
	);
	expect(problems.toSorted()).toEqual(expected.toSorted());
});
