// Whether a local run is scoped by what changed (ADR-0167, ADR-0177): the conditions that turn it
// off, the path rules, and what git can't answer.
import { execFileSync, spawnSync } from "node:child_process";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { isUntestedDoc, runsTests } from "../scripts/canary-paths.ts";
import {
	casesFor,
	laneCommand,
	laneScope,
	readChanges,
	resolveScope,
	unscopedReason,
} from "../scripts/scope.ts";
import type { Changes, ReadChanges, ScopeInput } from "../scripts/scope.ts";
import { REPO_ROOT } from "./paths.ts";
import { selectTargets } from "./targets.ts";

const TARGETS = selectTargets(undefined);
const MERGE_BASE = "0123456789abcdef";
const REACT = "packages/target-react/src/index.ts";
const CASES = "tests/integration/cases";
const HELLO = `${CASES}/basics/hello`;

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

	it("scopes CI only where its workflow names the ref, as ci.yml does on a pull request", () => {
		const reason = "CI is scoped only by the ref its workflow names in UF_SCOPE";
		expect(unscopedReason(input({ env: { CI: "1" } }))).toBe(reason);
		expect(unscopedReason(input({ env: { CI: "true", UF_SCOPE: " " } }))).toBe(reason);
		expect(unscopedReason(input({ env: { CI: "true", UF_SCOPE: "HEAD^1" } }))).toBeUndefined();
		expect(unscopedReason(input({ env: { CI: "true", UF_SCOPE: "all" } }))).toBe("UF_SCOPE=all");
	});

	it("never scopes an update run, a run that names projects or targets, or UF_SCOPE=all", () => {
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

describe("casesFor", () => {
	const every = (...ids: Array<string>) =>
		Object.fromEntries(TARGETS.map((target) => [target, ids]));

	it("needs a case on every target for a file of its folder", () => {
		for (const file of [
			"Hello.uf.tsx",
			"hello.test.ts",
			"case.json",
			"__expected__/dom.initial.html",
		]) {
			expect(casesFor([`${HELLO}/${file}`], TARGETS)).toEqual({ lanes: every("basics/hello") });
		}
		// The IR's golden file is no target's: every target's output comes from it.
		expect(casesFor([`${HELLO}/__output__/ir.json`], TARGETS)).toEqual({
			lanes: every("basics/hello"),
		});
	});

	it("needs a case on one target alone for that target's golden output", () => {
		expect(
			casesFor(
				[
					`${HELLO}/__output__/react/Hello.tsx`,
					`${CASES}/state/counter/__output__/react/Counter.tsx`,
					`${CASES}/state/counter/__output__/solid2/_unframework/a.ts`,
				],
				TARGETS,
			),
		).toEqual({ lanes: { react: ["basics/hello", "state/counter"], solid2: ["state/counter"] } });
		// A golden output of a target the run doesn't hold is some file of the case.
		expect(casesFor([`${HELLO}/__output__/react/Hello.tsx`], ["vue", "angular"])).toEqual({
			lanes: { vue: ["basics/hello"], angular: ["basics/hello"] },
		});
	});

	it("needs no lane for the compiler's source, which reaches a lane through a case's files", () => {
		const compiled = [
			REACT,
			"packages/target-preact/src/index.ts",
			"packages/analyzer/src/expressions.ts",
			"packages/codegen/src/js/print.ts",
			"packages/compiler/src/index.ts",
			"packages/diagnostics/src/catalogue.ts",
			"packages/ir/src/types.ts",
			"packages/ir/schema/ir.schema.json",
			"packages/parser/src/parse.ts",
			"packages/type-oracle/src/index.ts",
			"packages/target-react/test/emit.test.ts",
			"packages/testing/test/config.test.ts",
			"apps/web/content/docs/3.reference/2.diagnostics.md",
			"apps/web/content/docs/3.reference/2.diagnostics/uf1002.md",
			"tests/integration/budgets.json",
		];
		for (const path of compiled) {
			expect(casesFor([path], TARGETS)).toEqual({ lanes: {} });
		}
		expect(casesFor([...compiled, `${HELLO}/__output__/vue/Hello.vue`], TARGETS)).toEqual({
			lanes: { vue: ["basics/hello"] },
		});
	});

	it("needs every lane for anything shared, and names the first such path", () => {
		for (const path of [
			"tests/integration/harness/targets.ts",
			"tests/integration/vitest.config.ts",
			// A toolchain: the lanes load it themselves.
			"packages/target-react/src/toolchain/act.ts",
			"packages/codegen/src/toolchain.ts",
			"packages/codegen/src/toolchain-node/index.ts",
			"packages/codegen/src/toolchain-browser/props.ts",
			// The compiler's source a page project runs outside `compile()` (ADR-0178).
			"packages/compiler/src/project.ts",
			"packages/codegen/src/sourcemap.ts",
			"packages/ir/src/css.ts",
			"packages/ir/src/tables.ts",
			"packages/ir/src/html.ts",
			"packages/testing/src/node/mode.ts",
			"packages/unplugin/src/vite.ts",
			"packages/unframework/src/index.ts",
			"packages/type-oracle-tsgo/src/index.ts",
			"tests/toolchains/react/tsconfig.json",
			"pnpm-lock.yaml",
			// A package's files outside its src and its tests.
			"packages/target-react/package.json",
			"packages/ir/scripts/generate-schema.ts",
			// The page that holds every target's capability cells, which a page test reads.
			"apps/web/content/docs/3.reference/1.targets.md",
			// A file in the cases' directory that is no case's.
			`${CASES}/basics/stray.ts`,
			`${CASES}/stray.ts`,
			// A folder outside kebab-case is no case's: its name never becomes a path filter.
			`${CASES}/basics/$(id)/x.test.ts`,
			`${CASES}/basics/a b/x.test.ts`,
			`${CASES}/Basics/hello/x.test.ts`,
			`${CASES}/basics/hello;x/x.test.ts`,
		]) {
			expect(casesFor([REACT, `${HELLO}/hello.test.ts`, path], TARGETS)).toEqual({ path });
		}
	});

	it("ignores the docs no test reads, and keeps the ones a test reads", () => {
		const docs = [
			".changeset/probe.md",
			"docs/adrs/0001-x.md",
			"packages/no-such-package/README.md",
		];
		expect(casesFor([REACT, ...docs], TARGETS, () => true)).toEqual({ lanes: {} });
		expect(casesFor(docs, TARGETS, () => true)).toEqual({ none: true });
		expect(casesFor([], TARGETS)).toEqual({ none: true });
		expect(casesFor([REACT, ".github/CONTRIBUTING.md"], TARGETS)).toEqual({
			path: ".github/CONTRIBUTING.md",
		});
		// A deleted package README fails tests/repo's template test.
		expect(casesFor([REACT, "packages/no-such-package/README.md"], TARGETS, () => false)).toEqual({
			path: "packages/no-such-package/README.md",
		});
	});
});

describe("laneScope", () => {
	const scoped = {
		kind: "scoped" as const,
		lanes: { react: ["basics/hello", "state/counter"] },
		reason: "no file of its cases changed since HEAD^1 (012345678)",
		ref: "HEAD^1",
		mergeBase: MERGE_BASE,
		files: 2,
	};

	it("runs a lane whole when every lane runs", () => {
		expect(laneScope("react", { kind: "every", reason: "CI" })).toEqual({ run: true, filters: [] });
	});

	it("runs a lane with cases on them alone, its node projects whole", () => {
		expect(laneScope("react", scoped)).toEqual({
			run: true,
			filters: ["harness/", "cases/basics/hello/", "cases/state/counter/"],
		});
	});

	it("runs no test in a lane without a case", () => {
		expect(laneScope("vue", scoped)).toEqual({ run: false, filters: [] });
		expect(laneScope("react", { ...scoped, lanes: { react: [] } })).toEqual({
			run: false,
			filters: [],
		});
	});
});

describe("laneCommand", () => {
	const ci = { CI: "true", UF_SCOPE: "HEAD^1" };
	const argv = (...args: Array<string>) => ["node", "scope.ts", ...args];

	it("prints a narrowed lane's filters, and run=false for a lane with no case", () => {
		const read = changed([REACT, `${HELLO}/__output__/react/Hello.tsx`]);
		expect(laneCommand(argv("--lane", "react"), ci, read)).toEqual({
			status: 0,
			stdout: "run=true\nfilters=harness/ cases/basics/hello/",
			stderr: "[uf:scope] react: running harness/ cases/basics/hello/",
		});
		expect(laneCommand(argv("--lane", "vue"), ci, read)).toEqual({
			status: 0,
			stdout: "run=false\nfilters=",
			stderr: "[uf:scope] vue: not run, no file of its cases changed since HEAD^1 (012345678)",
		});
	});

	it("prints run=true and no filter where every lane runs", () => {
		expect(laneCommand(argv("--lane", "react"), { CI: "true" }, changed([REACT]))).toEqual({
			status: 0,
			stdout: "run=true\nfilters=",
			stderr:
				"[uf:scope] react: every case runs: CI is scoped only by the ref its workflow names in UF_SCOPE",
		});
		expect(laneCommand(argv("--lane", "react"), ci, changed(["turbo.json"])).stdout).toBe(
			"run=true\nfilters=",
		);
	});

	it("prints no output for a lane the corpus does not hold", () => {
		for (const args of [[], ["--lane"], ["--lane", "preact"], ["react"]]) {
			expect(laneCommand(argv(...args), ci, changed([REACT]))).toMatchObject({
				status: 1,
				stdout: "",
			});
		}
	});

	it("is what the script prints, the outputs alone on stdout", () => {
		const script = join(REPO_ROOT, "tests", "integration", "scripts", "scope.ts");
		const run = (...args: Array<string>) =>
			spawnSync(process.execPath, [script, ...args], {
				encoding: "utf8",
				env: { ...process.env, CI: "true", UF_SCOPE: "" },
			});
		const lane = run("--lane", "react");
		expect(lane.stdout).toBe("run=true\nfilters=\n");
		expect(lane.stderr).toContain("[uf:scope] react: every case runs: CI is scoped only");
		expect(lane.status).toBe(0);
		const unknown = run("--lane", "preact");
		expect(unknown.stdout).toBe("");
		expect(unknown.status).toBe(1);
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
	it("scopes a change to the cases whose files changed, against origin/main by default", () => {
		const refs: Array<string> = [];
		const output = `${HELLO}/__output__/react/Hello.tsx`;
		expect(resolveScope(input(), changed([REACT, output], refs))).toEqual({
			kind: "scoped",
			lanes: { react: ["basics/hello"] },
			reason: "no file of its cases changed since origin/main (012345678)",
			ref: "origin/main",
			mergeBase: MERGE_BASE,
			files: 2,
		});
		expect(refs).toEqual(["origin/main"]);
	});

	it("scopes a change to the compiler that moves no case's file to no lane at all", () => {
		expect(resolveScope(input(), changed([REACT]))).toMatchObject({ kind: "scoped", lanes: {} });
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
			reason: "CI is scoped only by the ref its workflow names in UF_SCOPE",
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
