// Whether a local run scopes its lanes by what changed (ADR-0167): the conditions that turn it off,
// the path rules, and what git can't answer.
import { execFileSync } from "node:child_process";

import { describe, expect, it } from "vitest";

import { isUntestedDoc, runsTests } from "../scripts/canary-paths.ts";
import { lanesFor, readChanges, resolveScope, unscopedReason } from "../scripts/scope.ts";
import type { Changes, ReadChanges, ScopeInput } from "../scripts/scope.ts";
import { REPO_ROOT } from "./paths.ts";
import { selectTargets } from "./targets.ts";

const TARGETS = selectTargets(undefined);
const MERGE_BASE = "0123456789abcdef";
const REACT = "packages/target-react/src/index.ts";

function input(overrides: Partial<ScopeInput> = {}): ScopeInput {
	return { args: [], env: {}, update: false, targets: TARGETS, ...overrides };
}

/** A git that answers with these files, and records the ref it was asked about. */
function changed(files: Array<string>, refs: Array<string> = []): ReadChanges {
	return (ref) => {
		refs.push(ref);
		return { mergeBase: MERGE_BASE, files } satisfies Changes;
	};
}

describe("unscopedReason", () => {
	it("scopes a plain local run, and one with a path filter or a test-name filter", () => {
		expect(unscopedReason(input())).toBeUndefined();
		expect(unscopedReason(input({ args: ["cases/basics/hello"] }))).toBeUndefined();
		expect(unscopedReason(input({ args: ["-t", "basics/hello"] }))).toBeUndefined();
		expect(unscopedReason(input({ env: { CI: "0", UF_SCOPE: "HEAD" } }))).toBeUndefined();
	});

	it("never scopes CI, an update run, a run that names projects or targets, or UF_SCOPE=all", () => {
		expect(unscopedReason(input({ env: { CI: "1" } }))).toBe("CI is never scoped");
		expect(unscopedReason(input({ env: { CI: "true", UF_SCOPE: "HEAD" } }))).toBe(
			"CI is never scoped",
		);
		expect(unscopedReason(input({ update: true }))).toBe(
			"an update run writes every target's files",
		);
		for (const args of [["--project", "browser:*"], ["-p", "compile"], ["--project=ssr:vue"]]) {
			expect(unscopedReason(input({ args }))).toBe("the run names its projects");
		}
		expect(unscopedReason(input({ env: { UF_TARGETS: "vue,react" } }))).toBe(
			"UF_TARGETS names the run's targets",
		);
		expect(unscopedReason(input({ env: { UF_SCOPE: " all " } }))).toBe("UF_SCOPE=all");
	});
});

describe("lanesFor", () => {
	it("keeps the lane of each target whose src changed, in the run's order", () => {
		expect(lanesFor([REACT], TARGETS)).toEqual({ targets: ["react"] });
		expect(
			lanesFor(
				["packages/target-vue/src/emit.ts", REACT, "packages/target-react/src/a/b.ts"],
				TARGETS,
			),
		).toEqual({ targets: TARGETS.filter((target) => target === "react" || target === "vue") });
		expect(lanesFor(["packages/target-solid2/src/index.ts"], TARGETS)).toEqual({
			targets: ["solid2"],
		});
	});

	it("needs every lane for anything shared, and names the first such path", () => {
		for (const path of [
			"tests/integration/harness/targets.ts",
			"packages/target-react/src/toolchain/act.ts",
			"packages/testing/src/node/mode.ts",
			"packages/compiler/src/index.ts",
			"tests/integration/cases/basics/hello/Hello.uf.tsx",
			"pnpm-lock.yaml",
			// A target's files outside its src: its package.json, its tests.
			"packages/target-react/package.json",
			"packages/target-react/test/emit.test.ts",
			// A target this run doesn't hold, or one that doesn't exist.
			"packages/target-preact/src/index.ts",
		]) {
			expect(lanesFor([REACT, path], TARGETS)).toEqual({ path });
		}
		expect(lanesFor([REACT], ["vue", "angular"])).toEqual({ path: REACT });
	});

	it("ignores the docs no test reads, and keeps the ones a test reads", () => {
		const docs = [
			".changeset/probe.md",
			"docs/adrs/0001-x.md",
			"packages/no-such-package/README.md",
		];
		expect(lanesFor([REACT, ...docs], TARGETS, () => true)).toEqual({ targets: ["react"] });
		expect(lanesFor(docs, TARGETS, () => true)).toEqual({ none: true });
		expect(lanesFor([], TARGETS)).toEqual({ none: true });
		expect(lanesFor([REACT, ".github/CONTRIBUTING.md"], TARGETS)).toEqual({
			path: ".github/CONTRIBUTING.md",
		});
		// A deleted package README fails tests/repo's template test.
		expect(lanesFor([REACT, "packages/no-such-package/README.md"], TARGETS, () => false)).toEqual({
			path: "packages/no-such-package/README.md",
		});
	});
});

describe("isUntestedDoc", () => {
	it("is the per-file rule runsTests applies", () => {
		const files = [
			"docs/no-such-page.md",
			".github/CONTRIBUTING.md",
			"apps/web/content/changelog/x.md",
			"packages/no-such-package/README.md",
			"packages/ir/src/types.ts",
			String.raw`"docs/caf\303\251.md"`,
		];
		for (const file of files) {
			expect(isUntestedDoc(file, () => true)).toBe(!runsTests([file], () => true));
		}
		expect(isUntestedDoc(String.raw`"docs/caf\303\251.md"`)).toBe(true);
	});
});

describe("resolveScope", () => {
	it("scopes a one-target change to that target's lane, against origin/main by default", () => {
		const refs: Array<string> = [];
		expect(resolveScope(input(), changed([REACT], refs))).toEqual({
			kind: "scoped",
			targets: ["react"],
			reason: "only react changed since origin/main (012345678)",
			ref: "origin/main",
			mergeBase: MERGE_BASE,
			files: 1,
		});
		expect(refs).toEqual(["origin/main"]);
	});

	it("compares with the ref UF_SCOPE names", () => {
		const refs: Array<string> = [];
		const scope = resolveScope(input({ env: { UF_SCOPE: "HEAD" } }), changed([REACT], refs));
		expect(scope).toMatchObject({ kind: "scoped", ref: "HEAD" });
		expect(refs).toEqual(["HEAD"]);
	});

	it("runs every lane for a shared path, naming it", () => {
		const path = "packages/testing/src/node/mode.ts";
		expect(resolveScope(input(), changed([REACT, path]))).toEqual({
			kind: "every",
			reason: `${path} changed since origin/main (012345678), and it is shared`,
		});
	});

	it("runs every lane when nothing but untested docs changed", () => {
		expect(resolveScope(input(), changed(["docs/no-such-page.md"]))).toEqual({
			kind: "every",
			reason: "no change since origin/main (012345678) outside the docs no test reads",
		});
	});

	it("runs every lane, and never asks git, when the run is never scoped", () => {
		const refs: Array<string> = [];
		expect(resolveScope(input({ env: { CI: "1" } }), changed([REACT], refs))).toEqual({
			kind: "every",
			reason: "CI is never scoped",
		});
		expect(refs).toEqual([]);
	});

	it("runs every lane with git's reason when git can't answer", () => {
		expect(resolveScope(input(), () => ({ reason: "git knows no commit named x" }))).toEqual({
			kind: "every",
			reason: "git knows no commit named x",
		});
	});
});

describe("readChanges", () => {
	it("reads this checkout: HEAD against itself is what is uncommitted or untracked", () => {
		const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" });
		const changes = readChanges("HEAD");
		expect(changes).toMatchObject({ mergeBase: head.trim() });
		const status = execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], {
			cwd: REPO_ROOT,
			encoding: "utf8",
		});
		expect("files" in changes && changes.files.length).toBe(
			status.split("\n").filter(Boolean).length,
		);
	});

	it("gives a reason, never a throw, for a ref git doesn't know", () => {
		expect(readChanges("no-such-ref")).toEqual({ reason: "git knows no commit named no-such-ref" });
	});
});
