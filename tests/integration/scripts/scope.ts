// Whether a local run of `scripts/run.ts` runs only the lanes a change can affect (ADR-0166). A
// change inside one target's `src` runs `compile`, the reference job and that target's lane; the
// other lanes are reported as not run, with the reason. A change to anything shared runs every
// lane, and CI is never scoped. Scoping never fails a run: when it can't tell, every lane runs.
import { spawnSync } from "node:child_process";

import { REPO_ROOT } from "../harness/paths.ts";
import { projectPatterns } from "../harness/projects.ts";
import { isUntestedDoc } from "./canary-paths.ts";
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

/** Which lanes a run keeps. */
export type Scope =
	| {
			kind: "every";
			/** Why every lane runs, for the run's `[uf:scope]` line. */
			reason: string;
	  }
	| {
			kind: "scoped";
			/** The targets whose lanes run. */
			targets: Array<string>;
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

/** A path inside one target's `src`, its toolchain left out: the target's name. */
const TARGET_SRC = /^packages\/target-([^/]+)\/src\/(.+)$/;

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
 * The targets whose lanes the changed files need, or the path that needs every lane. A doc no test
 * reads is ignored. A file inside one of the run's targets' `src`, outside `src/toolchain/`, needs
 * that target's lane. Any other file needs every lane.
 */
export function lanesFor(
	files: ReadonlyArray<string>,
	targets: ReadonlyArray<string>,
	exists?: (path: string) => boolean,
): { targets: Array<string> } | { path: string } | { none: true } {
	const kept = new Set<string>();
	for (const file of files) {
		if (isUntestedDoc(file, exists)) {
			continue;
		}
		const match = TARGET_SRC.exec(file);
		const target = match?.[1];
		if (target === undefined || match![2]!.startsWith("toolchain/") || !targets.includes(target)) {
			return { path: file };
		}
		kept.add(target);
	}
	return kept.size ? { targets: targets.filter((target) => kept.has(target)) } : { none: true };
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
	const lanes = lanesFor(changes.files, input.targets);
	if ("path" in lanes) {
		return { kind: "every", reason: `${lanes.path} changed ${since}, and it is shared` };
	}
	if ("none" in lanes) {
		return {
			kind: "every",
			reason: `no change ${since} outside the docs no test reads`,
		};
	}
	return {
		kind: "scoped",
		targets: lanes.targets,
		reason: `only ${lanes.targets.join(", ")} changed ${since}`,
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
