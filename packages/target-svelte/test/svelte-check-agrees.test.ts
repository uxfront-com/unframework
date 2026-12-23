// Svelte users run svelte-check, and L4 runs TypeScript 7's own `tsc` (ADR-0173). svelte-check, on
// the toolchain's TypeScript 6, must agree with it: no error on an output, and one on every misuse.
import { globSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { resolveToolBin, runChecker } from "@unframework.dev/codegen/toolchain-node";
import { expect, it } from "vitest";

import { integrationDir, toolchainDir } from "./helpers.ts";

const list = (directory: string, pattern: string) =>
	globSync(pattern, { cwd: directory })
		.toSorted()
		.map((file) => join(directory, file));

it("svelte-check passes every output and stops every misuse", { timeout: 120_000 }, async () => {
	const outputs = list(integrationDir, "cases/**/__output__/svelte/**/*.{ts,svelte}");
	const consumers = list(toolchainDir, "consumers/**/*.svelte");
	const expected = consumers.flatMap((path) =>
		readFileSync(path, "utf8")
			.split("\n")
			// The misuse is on the line after its directive (ADR-0059).
			.flatMap((text, index) => (text.includes("@uf-expect") ? [`${path}:${index + 2}`] : [])),
	);
	expect(outputs.length).toBeGreaterThan(0);
	expect(expected.length).toBeGreaterThan(0);

	const declarations = [
		join(toolchainDir, "sheets.d.ts"),
		join(toolchainDir, "environment.d.ts"),
		join(integrationDir, "styleframe.d.ts"),
		join(integrationDir, "fixture-engine.d.ts"),
	];
	const run = await runChecker(
		toolchainDir,
		resolveToolBin(toolchainDir, "svelte-check", "svelte-check"),
		[...outputs, ...consumers, ...declarations],
		(tsconfig) => [
			"--tsconfig",
			tsconfig,
			"--output",
			"machine-verbose",
			"--diagnostic-sources",
			"js",
		],
	);
	const problems = run.stdout.split("\n").flatMap((line) => {
		const json = /^\d+ (\{.*)$/.exec(line)?.[1];
		if (json === undefined) {
			return [];
		}
		const { filename, start } = JSON.parse(json) as { filename: string; start: { line: number } };
		return [`${resolve(run.cwd, filename)}:${start.line + 1}`];
	});
	// Its own count, so a line this test did not read cannot pass.
	expect(run.stdout, run.stderr).toMatch(
		new RegExp(` COMPLETED \\d+ FILES ${problems.length} ERRORS 0 WARNINGS `),
	);
	expect(problems.toSorted()).toEqual(expected.toSorted());
});
