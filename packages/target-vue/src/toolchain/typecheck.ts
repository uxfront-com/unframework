// L4 for Vue: one run of TypeScript 7's tsc over every file, from the toolchain directory, whose
// tsconfig names the content mapper that reads `.vue` files, `@vue/content-mapper` (ADR-0174).
import { resolve } from "node:path";

import type { ToolchainContext, ToolchainMessage } from "@unframework.dev/codegen";
import {
	assertFilesToCheck,
	checkerFailed,
	diagnosticsByFile,
	resolveToolBin,
	runChecker,
} from "@unframework.dev/codegen/toolchain-node";

/** TypeScript 7, under the name that leaves `typescript` to the TypeScript 6 lint needs. */
const TYPESCRIPT = "@typescript/native";
/** A `--pretty false` diagnostic: `path(line,column): error TS2322: message`. */
const LOCATED = /^(.+)\((\d+),(\d+)\): (error|warning|message) (TS\d+): (.*)$/;
/** A diagnostic with no file, such as a configuration error. */
const UNLOCATED = /^(error|warning|message) (TS\d+): (.*)$/;

/**
 * Type-checks Vue files with tsc and the toolchain's tsconfig (its `contentMappers`), and
 * returns every diagnostic tsc reported, by file: a requested file's own, an imported
 * file's, the toolchain tsconfig's, and, under the temporary tsconfig the run used, the ones
 * that belong to no file. Rejects when tsc cannot run, or prints something this parser does
 * not understand: a checker whose output is not fully read cannot pass a file.
 */
export async function typecheck(
	files: ReadonlyArray<string>,
	context: ToolchainContext,
): Promise<Map<string, Array<ToolchainMessage>>> {
	assertFilesToCheck(files);
	const bin = resolveToolBin(context.toolchainDir, TYPESCRIPT, "tsc");
	const run = await runChecker(context.toolchainDir, bin, files, (tsconfig) => [
		// A content mapper is a program tsc starts, which it does only when asked.
		"--runExternalCode",
		"--noEmit",
		"--pretty",
		"false",
		"-p",
		tsconfig,
	]);

	const diagnostics = diagnosticsByFile(files, run.tsconfig);
	const unknown: Array<string> = [];
	let last: ToolchainMessage | undefined;
	let errors = 0;
	for (const line of run.stdout.split(/\r?\n/)) {
		if (!line.trim()) {
			continue;
		}
		const located = LOCATED.exec(line);
		const unlocated = located ? undefined : UNLOCATED.exec(line);
		if (located) {
			const [, path, row, column, category, code, message] = located;
			last = { message: message!, line: Number(row), column: Number(column), code: code! };
			diagnostics.add(resolve(run.cwd, path!), last);
			if (category === "error") {
				errors++;
			}
			continue;
		}
		if (unlocated) {
			const [, category, code, message] = unlocated;
			last = { message: message!, code: code! };
			diagnostics.add(undefined, last);
			if (category === "error") {
				errors++;
			}
			continue;
		}
		// tsc indents the rest of a multi-line message (its chained explanations).
		if (/^\s/.test(line) && last) {
			last.message += `\n${line}`;
			continue;
		}
		unknown.push(line);
	}

	if (run.signal || run.code === null) {
		throw checkerFailed("tsc", run, "it did not finish.");
	}
	if (unknown.length > 0) {
		throw checkerFailed("tsc", run, `it printed output this toolchain cannot read.`);
	}
	if ((run.code === 0) !== (errors === 0)) {
		throw checkerFailed(
			"tsc",
			run,
			`its exit code does not match the ${errors} error(s) read from its output.`,
		);
	}
	return diagnostics.results;
}
