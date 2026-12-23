// L4 on TypeScript 7 (tsgo), one run over every file: the TSX outputs (React, Solid, Qwik), and
// Svelte's and Astro's through their content mappers (ADR-0173). It runs as a process, and its
// plain-text diagnostics are parsed.
import { dirname, join, resolve } from "node:path";

import type { ToolchainContext, ToolchainMessage } from "../toolchain.ts";
import { assertFilesToCheck, diagnosticsByFile, pathKeys, runChecker } from "./checker.ts";
import type { CheckerRun } from "./checker.ts";
import { findInstalled } from "./resolve.ts";

/**
 * `path(line,col): error TS2322: message`, as tsgo prints it with `--pretty false`. A content
 * mapper's own error has the mapper's name for a prefix: `astro1000`, or `svelte-1`.
 */
const LOCATED = /^(.+)\((\d+),(\d+)\): (?:error|warning|message) (TS\d+|[a-z]+-?\d+): (.*)$/;
/** A diagnostic without a file, such as a configuration error. */
const GLOBAL = /^(?:error|warning|message) (TS\d+): (.*)$/;

/** The second line of a Svelte parse error, a link to its docs, which tsgo doesn't indent. */
const DOCS_LINK = /^https:\/\/\S+$/;
/** How tsgo's `--traceResolution` opens a module's trace, and how it closes a failed one. */
const RESOLVING = /^={8} Resolving module '(.+)' from '(.+)'\. ={8}$/;
const NOT_RESOLVED = /^={8} Module name '(.+)' was not resolved\. ={8}$/;

/** What a target sets when TypeScript 7 reads its files through a content mapper (ADR-0173). */
export interface TsgoOptions {
	/**
	 * The package that holds TypeScript 7 in the toolchain directory: `typescript` by default, and
	 * another name where `typescript` is the TypeScript 6 that lint needs.
	 */
	typescript?: string;
	/** Runs the content mappers the toolchain's tsconfig names, which are code of their packages. */
	runExternalCode?: boolean;
	/** Variables added to the environment, which a mapper reads its settings from. */
	env?: Readonly<Record<string, string>>;
}

/** An import that TypeScript could not resolve to a file. */
export interface UnresolvedImport {
	/** The importing file's absolute path, as the caller spelled it when it's one of its files. */
	path: string;
	specifier: string;
}

/** One diagnostic as tsgo printed it; `path` is absent for diagnostics without a file. */
interface Printed extends ToolchainMessage {
	path?: string;
}

/**
 * Type-checks `files` in one tsgo run and returns every diagnostic tsgo reported, by file (see
 * {@link diagnosticsByFile}): each given file has an entry, empty when it is clean; a diagnostic
 * in any other file (one a checked file imports, or a tsconfig with an unknown option) has an
 * entry of its own; and one without a file (a global or configuration error) is reported
 * against the temporary tsconfig the run used.
 *
 * That tsconfig, in `<toolchainDir>/.uf-tmp/`, extends the toolchain's `tsconfig.json` and lists
 * exactly `files` (see {@link runChecker}), so types resolve from each file's own location, as
 * they would in a user's project. The run rejects whenever its output cannot be trusted: no
 * files, a relative path or a missing file, TypeScript 7 is missing, tsgo crashes, or it prints
 * anything this parser does not understand. A content mapper that is missing, cannot start or
 * fails on a file is a diagnostic of tsgo's own.
 */
export async function typecheckWithTsgo(
	files: ReadonlyArray<string>,
	context: ToolchainContext,
	options: TsgoOptions = {},
): Promise<Map<string, Array<ToolchainMessage>>> {
	return collect(files, await runTsgo(files, context, options, []));
}

/**
 * The imports of `files`, and of every file they reach, that tsgo cannot resolve to a file. An
 * ambient `declare module "*.x"` hides such an import from the type check, which then accepts a
 * file that does not exist. tsgo's own trace says so whatever the import's form, a `paths` alias
 * or a package's subpath included. The run checks no types. It rejects as
 * {@link typecheckWithTsgo} does, and when it finds no trace to read.
 */
export async function unresolvedImports(
	files: ReadonlyArray<string>,
	context: ToolchainContext,
	options: TsgoOptions = {},
): Promise<Array<UnresolvedImport>> {
	const run = await runTsgo(files, context, options, ["--listFilesOnly", "--traceResolution"]);
	// Without its output, a trace of megabytes over a large tree.
	assertRan({ ...run, stdout: "" });
	const keyOf = pathKeys(files);
	const unresolved: Array<UnresolvedImport> = [];
	let traced = false;
	let importer = "";
	for (const line of run.stdout.split(/\r?\n/)) {
		if (!line.startsWith("========")) {
			continue;
		}
		traced = true;
		importer = RESOLVING.exec(line)?.[2] ?? importer;
		const specifier = NOT_RESOLVED.exec(line)?.[1];
		if (specifier !== undefined) {
			unresolved.push({ path: keyOf(resolve(run.cwd, importer)), specifier });
		}
	}
	if (!traced) {
		throw new Error(`tsc printed no module resolution this toolchain can read:\n${run.stdout}`);
	}
	return unresolved;
}

/** Runs the toolchain directory's TypeScript 7 over `files`, with `flags` added. */
async function runTsgo(
	files: ReadonlyArray<string>,
	context: ToolchainContext,
	options: TsgoOptions,
	flags: ReadonlyArray<string>,
): Promise<CheckerRun> {
	// Before TypeScript is looked up, so a check over nothing says so wherever it runs.
	assertFilesToCheck(files);
	const tsc = resolveTsgo(context.toolchainDir, options.typescript ?? "typescript");
	// `--noEmit` on the command line: a toolchain tsconfig without it must never write
	// JavaScript next to the golden files.
	return runChecker(
		context.toolchainDir,
		tsc,
		files,
		(tsconfig) => [
			"--project",
			tsconfig,
			"--noEmit",
			"--pretty",
			"false",
			...(options.runExternalCode ? ["--runExternalCode"] : []),
			...flags,
		],
		options.env,
	);
}

/** The path of TypeScript 7's `tsc` launcher, as installed for the toolchain directory. */
function resolveTsgo(toolchainDir: string, name: string): string {
	const installed = findInstalled(toolchainDir, name);
	if (!installed) {
		throw new Error(
			`TypeScript 7 is not installed for the toolchain directory ${toolchainDir}, as ${name}.`,
		);
	}
	const { manifestPath, manifest } = installed;
	// tsgo's output format and options are what this parser was written against.
	if (!manifest.version?.startsWith("7.")) {
		throw new Error(
			`Expected TypeScript 7 (tsgo) for ${toolchainDir}, found ${manifest.version ?? "no version"} at ${dirname(manifestPath)}.`,
		);
	}
	const bin = typeof manifest.bin === "string" ? manifest.bin : manifest.bin?.tsc;
	if (!bin) {
		throw new Error(`TypeScript at ${dirname(manifestPath)} declares no tsc binary.`);
	}
	return join(dirname(manifestPath), bin);
}

/** Rejects a run that was killed or crashed. */
function assertRan({ code, signal, stdout, stderr }: CheckerRun): void {
	const output = [stdout.trim(), stderr.trim()].filter(Boolean).join("\n");
	if (signal) {
		throw new Error(`tsc was killed by ${signal}.\n${output}`);
	}
	// A clean or failing run writes only to stdout; stderr means a crash or a launcher problem.
	if (stderr.trim() !== "") {
		throw new Error(`tsc wrote to stderr (exit code ${code}):\n${output}`);
	}
}

/** Parses tsgo's output into diagnostics by file, rejecting anything it cannot account for. */
function collect(
	files: ReadonlyArray<string>,
	run: CheckerRun,
): Map<string, Array<ToolchainMessage>> {
	const { cwd, tsconfig, code, stdout } = run;
	const printed: Array<Printed> = [];
	const unparsed: Array<string> = [];
	for (const line of stdout.split(/\r?\n/)) {
		if (line.trim() === "") {
			continue;
		}
		const located = LOCATED.exec(line);
		if (located) {
			const [, path = "", row, column, tsCode, message = ""] = located;
			printed.push({
				path: resolve(cwd, path),
				message,
				line: Number(row),
				column: Number(column),
				code: tsCode,
			});
			continue;
		}
		const global = GLOBAL.exec(line);
		if (global) {
			printed.push({ message: global[2] ?? "", code: global[1] });
			continue;
		}
		// tsgo indents the elaboration of a diagnostic ("The types of 'x' are incompatible…").
		const previous = printed.at(-1);
		const linked = !previous?.code?.startsWith("TS") && DOCS_LINK.test(line);
		if (previous && (/^\s/.test(line) || linked)) {
			previous.message += `\n${line}`;
			continue;
		}
		unparsed.push(line);
	}

	assertRan(run);
	if (unparsed.length > 0) {
		throw new Error(`tsc printed output this toolchain cannot read:\n${unparsed.join("\n")}`);
	}
	if (code !== 0 && printed.length === 0) {
		throw new Error(`tsc exited with code ${code} without reporting a diagnostic.`);
	}

	// Report against the paths the caller gave, even when tsgo saw them through a symlink.
	const diagnostics = diagnosticsByFile(files, tsconfig);
	for (const { path, ...message } of printed) {
		diagnostics.add(path, message);
	}
	return diagnostics.results;
}
