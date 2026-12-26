// Whether a local run of `scripts/run.ts` runs only the cases whose files changed (ADR-0167,
// ADR-0177). The golden guard makes every page project run a case's committed files, and `compile`,
// which every run starts, proves they are what `compile()` writes. So a change to the compiler's
// source keeps a lane only through a case's files: a lane runs when one of its cases has a changed
// file, its page projects on those cases alone, and every other lane is reported as not run. A
// page project also runs compiler code that `compile` never does, `createProject` and the source
// map joins, and a change there that moves no case's file is left to the package unit tests and CI.
// A change to anything shared runs every lane, and CI is never scoped. Scoping never fails a run:
// when it can't tell, every lane runs.
import { spawnSync } from "node:child_process";

import { REPO_ROOT } from "../harness/paths.ts";
import { projectPatterns } from "../harness/projects.ts";
import { globToRegExp, isUntestedDoc } from "./canary-paths.ts";
import { isCI } from "./vitest.ts";

/** The base ref a local run compares with, or `all` to run every lane. */
export const SCOPE_ENV = "UF_SCOPE";
/** The value of UF_SCOPE that turns scoping off. */
export const SCOPE_ALL = "all";
/** The ref a run compares with when UF_SCOPE names none, as `pnpm test:quick` does. */
export const DEFAULT_SCOPE_REF = "origin/main";

/** What changed since a merge base, as git lists it. */
export interface Changes {
	/** The merge base of the ref and HEAD. */
	mergeBase: string;
	/** Tracked changes against it and untracked files, deletions included, from the repository's root. */
	files: Array<string>;
}

/** Reads the changes since the merge base of a ref and HEAD, or why git can't tell. */
export type ReadChanges = (ref: string) => Changes | { reason: string };

/** The cases each lane's page projects run, by target: only the targets with one. */
export type LaneCases = Record<string, Array<string>>;

/** Which lanes a run keeps. */
export type Scope =
	| {
			kind: "every";
			/** Why every lane runs, for the run's `[uf:scope]` line. */
			reason: string;
	  }
	| {
			kind: "scoped";
			/** The lanes that run, each with the cases its page projects run. */
			lanes: LaneCases;
			/** Why each other lane does not run. */
			reason: string;
			/** The ref the run compared with, and the merge base of it and HEAD. */
			ref: string;
			mergeBase: string;
			/** How many files changed since the merge base. */
			files: number;
	  };

/** What {@link resolveScope} reads. */
export interface ScopeInput {
	/** Vitest's arguments, without `--update`. */
	args: ReadonlyArray<string>;
	env: Readonly<Record<string, string | undefined>>;
	update: boolean;
	/** The run's targets, each with a lane. */
	targets: ReadonlyArray<string>;
}

/**
 * What keeps a lane only through a case's committed files (ADR-0177): the source and the unit tests
 * of the compiler's packages, the schema generated from the IR, and what only `tests/repo` and the
 * `bench` project read. ADR-0177 names the source among them that a page project runs outside
 * `compile()`.
 */
const COMPILED_PATHS: ReadonlyArray<string> = [
	"packages/analyzer/src/**",
	"packages/codegen/src/**",
	"packages/compiler/src/**",
	"packages/diagnostics/src/**",
	"packages/ir/src/**",
	"packages/ir/schema/**",
	"packages/parser/src/**",
	"packages/type-oracle/src/**",
	"packages/target-*/src/**",
	"packages/*/test/**",
	"apps/web/content/docs/3.reference/2.diagnostics.md",
	"apps/web/content/docs/3.reference/2.diagnostics/**",
	"tests/integration/budgets.json",
];

/** The toolchains among them, which the lanes load themselves: a change to one is shared. */
const TOOLCHAIN_PATHS: ReadonlyArray<string> = [
	"packages/target-*/src/toolchain/**",
	"packages/codegen/src/toolchain*",
	"packages/codegen/src/toolchain*/**",
];

const COMPILED_PATTERNS: ReadonlyArray<RegExp> = COMPILED_PATHS.map(globToRegExp);
const TOOLCHAIN_PATTERNS: ReadonlyArray<RegExp> = TOOLCHAIN_PATHS.map(globToRegExp);

/** A file inside a case's folder: the case's id, and the file's path inside the folder. */
const CASE_FILE = /^tests\/integration\/cases\/([^/]+\/[^/]+)\/(.+)$/;
/** A case's golden output for one target: the target's name. */
const TARGET_OUTPUT = /^__output__\/([^/]+)\//;

/** Why a run runs every lane whatever changed, or undefined when it may be scoped. */
export function unscopedReason(input: Omit<ScopeInput, "targets">): string | undefined {
	const { args, env, update } = input;
	if (isCI(env)) {
		return "CI is never scoped";
	}
	if (update) {
		return "an update run writes every target's files";
	}
	if (projectPatterns(args).length) {
		return "the run names its projects";
	}
	if (env.UF_TARGETS?.trim()) {
		return "UF_TARGETS names the run's targets";
	}
	if (env[SCOPE_ENV]?.trim() === SCOPE_ALL) {
		return `${SCOPE_ENV}=${SCOPE_ALL}`;
	}
	return undefined;
}

/**
 * The cases the changed files need on each of the run's targets, or the path that needs every lane.
 * A doc no test reads is ignored. A file inside a case's folder needs the case, on the one target
 * whose golden output it is, else on every target. A path on COMPILED_PATHS needs nothing of its
 * own. Any other file needs every lane.
 */
export function casesFor(
	files: ReadonlyArray<string>,
	targets: ReadonlyArray<string>,
	exists?: (path: string) => boolean,
): { lanes: LaneCases } | { path: string } | { none: true } {
	const cases = new Map(targets.map((target) => [target, new Set<string>()]));
	let changed = false;
	for (const file of files) {
		if (isUntestedDoc(file, exists)) {
			continue;
		}
		const inCase = CASE_FILE.exec(file);
		if (inCase) {
			const output = TARGET_OUTPUT.exec(inCase[2]!)?.[1];
			for (const target of output !== undefined && cases.has(output) ? [output] : targets) {
				cases.get(target)!.add(inCase[1]!);
			}
		} else if (
			!COMPILED_PATTERNS.some((pattern) => pattern.test(file)) ||
			TOOLCHAIN_PATTERNS.some((pattern) => pattern.test(file))
		) {
			return { path: file };
		}
		changed = true;
	}
	if (!changed) {
		return { none: true };
	}
	return {
		lanes: Object.fromEntries(
			[...cases].flatMap(([target, ids]) => (ids.size ? [[target, [...ids].toSorted()]] : [])),
		),
	};
}

/** Which lanes a run keeps, from its arguments, its environment and what git says changed. */
export function resolveScope(input: ScopeInput, read: ReadChanges = readChanges): Scope {
	const off = unscopedReason(input);
	if (off !== undefined) {
		return { kind: "every", reason: off };
	}
	const ref = input.env[SCOPE_ENV]?.trim() || DEFAULT_SCOPE_REF;
	const changes = read(ref);
	if ("reason" in changes) {
		return { kind: "every", reason: changes.reason };
	}
	const since = `since ${ref} (${changes.mergeBase.slice(0, 9)})`;
	const needed = casesFor(changes.files, input.targets);
	if ("path" in needed) {
		return { kind: "every", reason: `${needed.path} changed ${since}, and it is shared` };
	}
	if ("none" in needed) {
		return {
			kind: "every",
			reason: `no change ${since} outside the docs no test reads`,
		};
	}
	return {
		kind: "scoped",
		lanes: needed.lanes,
		reason: `no file of its cases changed ${since}`,
		ref,
		mergeBase: changes.mergeBase,
		files: changes.files.length,
	};
}

/**
 * The changes since the merge base of <ref> and HEAD, as `pnpm test:quick` reads them
 * (`scripts/test-loop.ts`): tracked changes against it and untracked files, deletions included.
 */
export function readChanges(ref: string): Changes | { reason: string } {
	const verified = git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
	if (verified.status === null) {
		return { reason: `git could not run: ${verified.stderr}` };
	}
	if (verified.status !== 0) {
		return { reason: `git knows no commit named ${ref}` };
	}
	const base = git(["merge-base", ref, "HEAD"]);
	const mergeBase = base.stdout.trim();
	if (base.status !== 0 || mergeBase === "") {
		return { reason: `${ref} and HEAD have no common commit (a shallow clone?)` };
	}
	const tracked = git(["diff", "-z", "--no-renames", "--name-only", mergeBase]);
	const untracked = git(["ls-files", "-z", "--others", "--exclude-standard"]);
	if (tracked.status !== 0 || untracked.status !== 0) {
		return {
			reason: `git could not list the changed files: ${tracked.stderr || untracked.stderr}`,
		};
	}
	const files = [...tracked.stdout.split("\0"), ...untracked.stdout.split("\0")].filter(Boolean);
	return { mergeBase, files };
}

function git(args: Array<string>): { status: number | null; stdout: string; stderr: string } {
	const result = spawnSync("git", args, { cwd: REPO_ROOT, encoding: "utf8" });
	if (result.error) {
		return { status: null, stdout: "", stderr: result.error.message };
	}
	return { status: result.status, stdout: result.stdout, stderr: result.stderr.trim() };
}
