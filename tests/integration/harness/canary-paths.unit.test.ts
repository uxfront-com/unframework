// The rules that decide whether a run of ci.yml runs the canaries (ADR-0073, ADR-0123), the test
// jobs (ADR-0084) and Build (ADR-0134).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";

import { describe, expect, it } from "vitest";

import {
	CANARY_PATHS,
	DOCS_PATHS,
	globToRegExp,
	HARNESS_PATHS,
	resolveOutputs,
	runsCanaries,
	runsBuild,
	runsHarnessCanaries,
	runsTests,
	SITE_PATHS,
	TESTED_DOCS,
} from "../scripts/canary-paths.ts";
import { REPO_ROOT, ROOT } from "./paths.ts";

/** A file for each entry of the list. */
const ON_THE_LIST: ReadonlyArray<readonly [string, string]> = [
	[".github/workflows/ci.yml", ".github/workflows/ci.yml"],
	[".github/actions/**", ".github/actions/lane/action.yml"],
	["tests/integration/harness/**", "tests/integration/harness/guard.ts"],
	["tests/integration/harness/**", "tests/integration/harness/quarantine/vue.ts"],
	["tests/integration/scripts/**", "tests/integration/scripts/canary-paths.ts"],
	["tests/integration/*.ts", "tests/integration/vitest.config.ts"],
	["tests/integration/*.ts", "tests/integration/styleframe.config.ts"],
	["tests/integration/*.d.ts", "tests/integration/fixture-engine.d.ts"],
	["tests/integration/tsconfig*.json", "tests/integration/tsconfig.json"],
	["tests/integration/tsconfig*.json", "tests/integration/tsconfig.cases.json"],
	["tests/integration/package.json", "tests/integration/package.json"],
	["tests/integration/cases/**/*.test.ts", "tests/integration/cases/state/counter/spec.test.ts"],
	["tests/integration/cases/**/case.json", "tests/integration/cases/state/counter/case.json"],
	["packages/testing/**", "packages/testing/src/index.ts"],
	["packages/compiler/**", "packages/compiler/src/index.ts"],
	["packages/unplugin/**", "packages/unplugin/src/index.ts"],
	["packages/codegen/src/toolchain.ts", "packages/codegen/src/toolchain.ts"],
	["packages/codegen/src/toolchain-node/**", "packages/codegen/src/toolchain-node/index.ts"],
	["packages/codegen/src/toolchain-browser/**", "packages/codegen/src/toolchain-browser/index.ts"],
	["packages/target-*/src/toolchain/**", "packages/target-vue/src/toolchain/index.ts"],
	["tests/toolchains/**", "tests/toolchains/vue/tsconfig.json"],
	["package.json", "package.json"],
	["pnpm-workspace.yaml", "pnpm-workspace.yaml"],
	["pnpm-lock.yaml", "pnpm-lock.yaml"],
];

/** What CI's `changes` job does: the names on stdin, the output's line on stdout. */
function runScript(
	input: string,
	args: ReadonlyArray<string> = [],
): { status: number | null; stdout: string; stderr: string } {
	return spawnSync(process.execPath, [join(ROOT, "scripts", "canary-paths.ts"), ...args], {
		input,
		encoding: "utf8",
	});
}

/** PR #147's files: the docs pages, an ADR, the plan and a README under a listed package. */
const PR_147: ReadonlyArray<string> = [
	"apps/web/content/docs/4.tooling/3.bundler-plugin.md",
	"apps/web/content/docs/4.tooling/4.packaging.md",
	"docs/adrs/0079-the-e2e-apps-and-packed-tarballs.md",
	"docs/plan.md",
	"packages/unplugin/README.md",
];

/**
 * The changes that are documentation alone: neither the canaries nor the tests run, and Build runs
 * only for the docs site's own sources (ADR-0134).
 */
const DOCS_ONLY: ReadonlyArray<readonly [string, boolean, ReadonlyArray<string>]> = [
	["PR #147's files", true, PR_147],
	["a README under a listed package", false, ["packages/testing/README.md"]],
	["the harness's README", false, ["tests/integration/README.md"]],
	["an asset of the docs site", true, ["apps/web/content/docs/logo.svg"]],
	["a Markdown name git quotes", false, [String.raw`"docs/caf\303\251.md"`]],
	["the agents' guide of the docs site", false, ["apps/web/AGENTS.md"]],
];

/** What tests/repo, the e2e harness, the visual package and the changelog script read. */
const TESTED_DOC_FILES: ReadonlyArray<string> = [
	"apps/web/content/changelog/first-release.md",
	"apps/web/content/docs/4.tooling/5.testing.md",
	"apps/web/content/docs/4.tooling/6.visual.md",
	"apps/web/content/docs/3.reference/2.diagnostics/UF3014.md",
	"docs/adrs/0085-the-public-api-of-unframework-testing.md",
	"docs/adrs/0113-preview-controls-reach-an-examples-components.md",
	".github/CONTRIBUTING.md",
];

const DOCS_PATTERNS: ReadonlyArray<RegExp> = DOCS_PATHS.map(globToRegExp);

/**
 * The repository's tracked files, as git lists them. The list passed spawnSync's default 1 MiB
 * buffer, where Linux kills git and macOS keeps its status of 0, so the buffer is larger, and an
 * error fails the test on either.
 */
function gitFiles(): ReadonlyArray<string> {
	const git = spawnSync("git", ["ls-files", "-z"], {
		cwd: REPO_ROOT,
		encoding: "utf8",
		maxBuffer: 64 * 1024 * 1024,
	});
	expect(git.error).toBeUndefined();
	expect(git.status, git.stderr).toBe(0);
	return git.stdout.split("\0").filter((file) => file !== "");
}

/**
 * Where a test names more than it reads, or lists a directory through a helper, the docs it does
 * read, as globs, each with why: a key is `<test file>: <name it uses>`, and the name is a directory
 * or a file name its tail matches.
 */
const READS: Readonly<Record<string, { docs: ReadonlyArray<string>; why: string }>> = {
	"tests/repo/test/testing-api.test.ts: docs/adrs": {
		docs: ["docs/adrs/0085-*.md"],
		why: "it reads the one ADR whose name starts with 0085-",
	},
	"tests/e2e/harness/harness.unit.test.ts: apps/web/content/docs/4.tooling": {
		docs: [
			"apps/web/content/docs/4.tooling/5.testing.md",
			"apps/web/content/docs/4.tooling/6.visual.md",
		],
		why: "it joins these two pages to the directory, and lists only a temporary one",
	},
	"tests/repo/test/guides.test.ts: packages/unframework": {
		docs: [],
		why: "it links the package into a temporary project, and lists only the diagnostics' pages",
	},
	"tests/repo/test/template.test.ts: README.md": {
		docs: [],
		why: "it requires each package's README, which runsTests handles for a deletion",
	},
	"packages/cli/test/init.test.ts: AGENTS.md": {
		docs: [],
		why: "a fixture the test writes to a temporary project",
	},
	"packages/create-unframework/test/index.test.ts: AGENTS.md": {
		docs: [],
		why: "a fixture the test writes to a temporary project",
	},
	"packages/create-unframework/test/index.test.ts: a/b/AGENTS.md": {
		docs: [],
		why: "a fixture the test writes to a temporary project",
	},
	"packages/create-unframework/test/index.test.ts: app/AGENTS.md": {
		docs: [],
		why: "a fixture the test writes to a temporary project",
	},
};

/**
 * The docs, out of `docs`, that a test's text names: a quoted path or name ending in `.md`, and a
 * path that `join`, `resolve` or `new URL` builds from string literals, to a Markdown file, or to a
 * directory when the test lists one (`readdir`, `glob`). Leading `./` and `../` segments drop, so
 * a path relative to the test still matches by its tail. An entry of READS narrows a name to what
 * the test reads.
 */
function docsNamed(text: string, docs: ReadonlyArray<string>, file: string): ReadonlyArray<string> {
	const literals = (source: string): Array<string> =>
		[...source.matchAll(/["'`]([^"'`$\s]+)["'`]/g)].map(([, literal]) => literal!);
	const names = new Set(literals(text).filter((literal) => literal.endsWith(".md")));
	for (const [, args] of text.matchAll(/\b(?:join|resolve|new URL)\(([^)]*)\)/g)) {
		names.add(literals(args!).join("/"));
	}
	const lists = /\b(?:readdir|glob)(?:Sync)?\(/.test(text);
	const named = new Set<string>();
	for (const name of names) {
		const tail = posix
			.normalize(name)
			.replace(/^(?:\.\.?\/)+/, "")
			.replace(/\/$/, "");
		const read = READS[`${file}: ${tail}`];
		const matches = read
			? (doc: string) => read.docs.some((glob) => globToRegExp(glob).test(doc))
			: tail.endsWith(".md")
				? (doc: string) => doc === tail || doc.endsWith(`/${tail}`)
				: lists && tail.includes("/")
					? (doc: string) => doc.startsWith(`${tail}/`) || doc.includes(`/${tail}/`)
					: () => false;
		for (const doc of docs.filter(matches)) {
			named.add(doc);
		}
	}
	return [...named].toSorted();
}

describe("the canary path filter", () => {
	it("prints the lines $GITHUB_OUTPUT takes", () => {
		expect(
			runScript("packages/target-vue/src/script.ts\npackages/analyzer/src/a.ts\n"),
		).toMatchObject({ status: 0, stdout: "canaries=false\ntests=true\nbuild=true\n" });
		expect(
			runScript("packages/analyzer/src/a.ts\ntests/integration/harness/guard.ts\n"),
		).toMatchObject({ status: 0, stdout: "canaries=true\ntests=true\nbuild=true\n" });
		// stdin ends in a newline, so its last line is empty: that line is no file outside the docs.
		expect(runScript(`${PR_147.join("\n")}\n`)).toMatchObject({
			status: 0,
			stdout: "canaries=false\ntests=false\nbuild=true\n",
		});
		expect(runScript("")).toMatchObject({
			status: 0,
			stdout: "canaries=false\ntests=true\nbuild=true\n",
		});
	});

	it.each<readonly [string, boolean, boolean, ReadonlyArray<string>]>([
		...DOCS_ONLY.map(([name, , files]) => [name, false, false, files] as const),
		[
			"the diagnostics page, which tests/repo compares with the catalogue",
			false,
			true,
			["apps/web/content/docs/3.reference/2.diagnostics.md"],
		],
		[
			"the targets page, which tests/repo renders from the targets' cells",
			false,
			true,
			["apps/web/content/docs/3.reference/1.targets.md"],
		],
		[
			"a Markdown file in a case, which listCases reads",
			false,
			true,
			["tests/integration/cases/state/counter/notes.md"],
		],
		["a page and a source file", false, true, ["docs/plan.md", "packages/analyzer/src/a.ts"]],
		["a target's emit code", false, true, ["packages/target-vue/src/script.ts"]],
		["a harness file", true, true, ["tests/integration/harness/guard.ts"]],
		[
			"a harness name git quotes",
			true,
			true,
			[String.raw`"tests/integration/harness/caf\303\251.ts"`],
		],
		["no file", false, true, []],
		...TESTED_DOC_FILES.map(
			(file) => [`${file}, which a test reads`, false, true, [file]] as const,
		),
	])("for %s, decides canaries=%s and tests=%s", (_, canaries, tests, files) => {
		expect(runsCanaries(files)).toBe(canaries);
		expect(runsTests(files)).toBe(tests);
		expect(runScript(files.map((file) => `${file}\n`).join(""))).toMatchObject({
			status: 0,
			// The Build table below decides `build` for documentation alone.
			stdout: `canaries=${canaries}\ntests=${tests}\nbuild=${runsBuild(files, tests)}\n`,
		});
	});

	// ADR-0134: Build runs whenever the tests do, and for the docs site's own sources, which it
	// builds. Documentation elsewhere is read by neither build.
	it.each(DOCS_ONLY)("for %s, runs Build: %s", (_, build, files) => {
		expect(runsTests(files)).toBe(false);
		expect(runsBuild(files, false)).toBe(build);
		expect(runsBuild(files, true)).toBe(true);
		expect(resolveOutputs("push", files)).toEqual({ canaries: false, tests: false, build });
	});

	it("builds the docs site for a page it serves, and for nothing else that is documentation alone", () => {
		expect(SITE_PATHS).toEqual(["apps/web/content/**"]);
		const page = ["apps/web/content/docs/2.components/13.fallthrough.md"];
		expect(resolveOutputs("pull_request", page)).toEqual({
			canaries: false,
			tests: false,
			build: true,
		});
		expect(resolveOutputs("pull_request", ["docs/plan.md"])).toEqual({
			canaries: false,
			tests: false,
			build: false,
		});
	});

	// tests/repo/test/template.test.ts requires every package's README, so deleting one runs the
	// tests, while an edit to one doesn't. The changes job checks out the head it judges.
	it("runs the tests for a deleted package README, and not for an edited one", () => {
		const readme = ["packages/ir/README.md"];
		expect(runsTests(readme, () => false)).toBe(true);
		expect(runsTests(readme, () => true)).toBe(false);
		expect(runsTests(["packages/ir/docs/notes.md"], () => false)).toBe(false);
		expect(runsTests(readme)).toBe(false);
		expect(
			runScript("packages/no-such-package/README.md\n", ["--event", "pull_request"]),
		).toMatchObject({ status: 0, stdout: "canaries=false\ntests=true\nbuild=true\n" });
	});

	// The canaries job keeps its own gate (ADR-0073), so it must sit inside the tests' gate: a
	// docs path added to CANARY_PATHS fails here.
	it("never runs the canaries without the tests", () => {
		for (const [glob, file] of ON_THE_LIST) {
			expect(runsTests([file]), glob).toBe(true);
		}
		for (const [name, , files] of DOCS_ONLY) {
			expect(runsCanaries(files), name).toBe(false);
		}
	});

	it("never lets Markdown run the canaries, even under a listed path", () => {
		expect(
			runsCanaries(["packages/unplugin/README.md", "tests/integration/harness/NOTES.md"]),
		).toBe(false);
		expect(DOCS_PATHS).toContain("**/*.md");
	});

	// TESTED_DOCS holds every doc a test reads. A test that reads another doc must add it there, or
	// a change to that doc alone would skip the test (ADR-0084, ADR-0134). This file names docs as
	// data, so it is left out.
	it("lists every doc a test reads in TESTED_DOCS", () => {
		const tracked = gitFiles();
		const docs = tracked.filter((file) => DOCS_PATTERNS.some((pattern) => pattern.test(file)));
		const tested = TESTED_DOCS.map(globToRegExp);
		const tests = tracked.filter(
			(file) =>
				file.endsWith(".test.ts") && file !== "tests/integration/harness/canary-paths.unit.test.ts",
		);
		expect(tests.length).toBeGreaterThan(0);
		const named = new Set<string>();
		const unlisted: Array<string> = [];
		for (const file of tests) {
			for (const doc of docsNamed(readFileSync(join(REPO_ROOT, file), "utf8"), docs, file)) {
				named.add(doc);
				if (!tested.some((pattern) => pattern.test(doc))) {
					unlisted.push(`${file}: ${doc}`);
				}
			}
		}
		// A doc of each form the search must find, so it still finds what it looks for.
		for (const doc of [
			"apps/web/content/docs/3.reference/2.diagnostics.md",
			"apps/web/content/docs/4.tooling/5.testing.md",
			"apps/web/content/changelog/first-release.md",
			"apps/web/content/docs/3.reference/2.diagnostics/UF3014.md",
			"docs/adrs/0085-the-public-api-of-unframework-testing.md",
			"docs/adrs/0113-preview-controls-reach-an-examples-components.md",
			".github/CONTRIBUTING.md",
		]) {
			expect(named, doc).toContain(doc);
		}
		expect(unlisted).toEqual([]);
	});

	describe("finds the docs a test names", () => {
		const docs = [
			"apps/web/content/changelog/first-release.md",
			"apps/web/content/docs/4.tooling/5.testing.md",
			"apps/web/content/docs/index.md",
			"docs/adrs/0085-the-public-api-of-unframework-testing.md",
			"docs/adrs/0113-preview-controls-reach-an-examples-components.md",
			"docs/plan.md",
			"packages/ir/README.md",
		];

		it.each<readonly [string, string, ReadonlyArray<string>]>([
			[
				"a quoted path",
				'readFileSync(join(root, "apps/web/content/docs/index.md"))',
				["apps/web/content/docs/index.md"],
			],
			[
				"a path joined from a directory and a name",
				'const docs = join(root, "apps/web/content/docs/4.tooling");\nreadFileSync(join(docs, "5.testing.md"))',
				["apps/web/content/docs/4.tooling/5.testing.md"],
			],
			[
				"a path that new URL resolves against the test",
				'new URL(\n\t"../../../docs/adrs/0113-preview-controls-reach-an-examples-components.md",\n\timport.meta.url,\n)',
				["docs/adrs/0113-preview-controls-reach-an-examples-components.md"],
			],
			[
				"a directory it reads",
				'const DIR = join(import.meta.dirname, "..", "content", "changelog");\nreaddirSync(DIR)',
				["apps/web/content/changelog/first-release.md"],
			],
			["a directory it doesn't list", 'const docs = join(root, "apps/web/content/docs");', []],
			["a name no doc has", 'join(dir, "notes/todo.md")', []],
			["a single directory name", 'join(root, "docs")', []],
		])("as %s", (_, text, named) => {
			expect(docsNamed(text, docs, "test/a.test.ts")).toEqual(named);
		});

		it("reads only what an entry of READS says a test reads", () => {
			const text = 'const adrs = join(root, "docs/adrs");\nreaddirSync(adrs);';
			expect(docsNamed(text, docs, "test/a.test.ts")).toEqual([
				"docs/adrs/0085-the-public-api-of-unframework-testing.md",
				"docs/adrs/0113-preview-controls-reach-an-examples-components.md",
			]);
			expect(docsNamed(text, docs, "tests/repo/test/testing-api.test.ts")).toEqual([
				"docs/adrs/0085-the-public-api-of-unframework-testing.md",
			]);
		});
	});

	it.each([
		["a target's emit code", ["packages/target-vue/src/script.ts"]],
		["a target's tests", ["packages/target-qwik/test/emit.test.ts"]],
		["the analyser", ["packages/analyzer/src/expressions.ts"]],
		[
			"emit code and tests of several targets",
			["packages/target-react/src/emit.ts", "packages/target-solid/test/emit.test.ts"],
		],
		[
			"emit code, tests and the analyser",
			[
				"packages/target-vue/src/script.ts",
				"packages/target-qwik/test/emit.test.ts",
				"packages/analyzer/src/expressions.ts",
			],
		],
	])("skips the canaries for %s", (_, files) => {
		expect(runsCanaries(files)).toBe(false);
	});

	it.each(ON_THE_LIST)("runs the canaries for %s (%s)", (glob, file) => {
		expect(CANARY_PATHS).toContain(glob);
		expect(runsCanaries([file])).toBe(true);
	});

	it("runs the canaries when one file of many is on the list", () => {
		expect(
			runsCanaries(["packages/target-vue/src/script.ts", "tests/integration/harness/guard.ts"]),
		).toBe(true);
	});

	it("has a case above for every entry of the list", () => {
		expect(new Set(ON_THE_LIST.map(([glob]) => glob))).toEqual(new Set(CANARY_PATHS));
	});

	it("skips the canaries for an empty list", () => {
		expect(runsCanaries([])).toBe(false);
	});

	it("leaves out the corpus's generated files and case sources, and the other compile packages", () => {
		expect(
			runsCanaries([
				"tests/integration/cases/state/counter/Counter.uf.tsx",
				"tests/integration/cases/state/counter/__output__/vue/Counter.vue",
				"tests/integration/cases/state/counter/__expected__/default.dom.html",
				"packages/ir/src/types.ts",
				"packages/parser/src/index.ts",
				"packages/diagnostics/src/catalogue.ts",
				"packages/type-oracle/src/index.ts",
				"packages/type-oracle-tsgo/src/index.ts",
				"packages/codegen/src/target.ts",
				"packages/unframework/src/index.ts",
				".github/workflows/nightly.yml",
				"apps/web/content/docs/index.md",
			]),
		).toBe(false);
	});

	it("matches `*` within one path segment, and whole names", () => {
		expect(
			runsCanaries([
				// Below the package root, so neither the package's own files nor the root's manifest.
				"tests/integration/cases/state/counter/helper.ts",
				"apps/web/package.json",
				"packages/target-vue/package.json",
				"packages/testing-extra/src/index.ts",
				"packages/target-vue/src/toolchain.ts",
				"tests/integration/harness.ts.bak",
				"pnpm-lockXyaml",
			]),
		).toBe(false);
	});

	it("reads a path that git quotes, so an unusual name never skips the canaries", () => {
		expect(runsCanaries([String.raw`"tests/integration/harness/caf\303\251.ts"`])).toBe(true);
		expect(runsCanaries([String.raw`"tests/integration/caf\303\251.ts"`])).toBe(true);
		expect(runsCanaries([String.raw`"packages/target-vue/src/caf\303\251.ts"`])).toBe(false);
	});
});

describe("the canaries' rule for each event (ADR-0123)", () => {
	it("lists only the harness's own paths in HARNESS_PATHS, each on CANARY_PATHS too", () => {
		expect(HARNESS_PATHS.length).toBeGreaterThan(0);
		for (const glob of HARNESS_PATHS) {
			expect(CANARY_PATHS, glob).toContain(glob);
		}
		expect(HARNESS_PATHS.length).toBeLessThan(CANARY_PATHS.length);
	});

	it.each<readonly [string, ReadonlyArray<string>, boolean, boolean]>([
		["a compiler change", ["packages/compiler/src/compile.ts"], true, false],
		["a corpus spec", ["tests/integration/cases/state/counter/counter.test.ts"], true, false],
		["the lockfile", ["pnpm-lock.yaml"], true, false],
		["a target's toolchain", ["packages/target-vue/src/toolchain/index.ts"], true, false],
		["a harness file", ["tests/integration/harness/cases.ts"], true, true],
		["the workflow", [".github/workflows/ci.yml"], true, true],
		["the action its lanes run", [".github/actions/lane/action.yml"], true, true],
		["the test kit", ["packages/testing/src/index.ts"], true, true],
		["a README", ["README.md"], false, false],
		["Markdown under the harness", ["tests/integration/harness/NOTES.md"], false, false],
		["a target's emit code", ["packages/target-vue/src/script.ts"], false, false],
	])(
		"for %s, runs the canaries in the merge queue: %s, on a pull request: %s",
		(_, files, queue, pr) => {
			expect(resolveOutputs("merge_group", files).canaries).toBe(queue);
			expect(resolveOutputs("pull_request", files).canaries).toBe(pr);
			expect(runsHarnessCanaries(files)).toBe(pr);
		},
	);

	it("resolves the merge queue's canaries as runsCanaries, and a pull request's as runsHarnessCanaries", () => {
		for (const [, file] of ON_THE_LIST) {
			expect(resolveOutputs("merge_group", [file]), file).toEqual({
				canaries: runsCanaries([file]),
				tests: runsTests([file]),
				build: true,
			});
			expect(resolveOutputs("pull_request", [file]), file).toEqual({
				canaries: runsHarnessCanaries([file]),
				tests: runsTests([file]),
				build: true,
			});
		}
	});

	it("leaves out the tests for documentation alone, in the merge queue, on a pull request and on a push (ADR-0134)", () => {
		for (const event of ["merge_group", "pull_request", "push"]) {
			expect(resolveOutputs(event, PR_147), event).toEqual({
				canaries: false,
				tests: false,
				build: true,
			});
			expect(resolveOutputs(event, ["docs/plan.md"]), event).toEqual({
				canaries: false,
				tests: false,
				build: false,
			});
			expect(resolveOutputs(event, []), event).toEqual({
				canaries: false,
				tests: true,
				build: true,
			});
		}
	});

	// ADR-0134 amends ADR-0084: a push to main runs the test jobs and Build by its own diff, as the
	// merge queue does, and still no canary. A push with no diff, as when it creates the branch,
	// runs them (P2), and a run by hand runs everything.
	it("runs no canary on a push to main, and the test jobs by its diff, and everything by hand", () => {
		for (const files of [[], ["tests/integration/harness/guard.ts"], PR_147]) {
			expect(resolveOutputs("push", files)).toEqual({
				canaries: false,
				tests: runsTests(files),
				build: runsBuild(files, runsTests(files)),
			});
			expect(resolveOutputs("workflow_dispatch", files)).toEqual({
				canaries: true,
				tests: true,
				build: true,
			});
		}
		expect(resolveOutputs("push", ["tests/integration/harness/guard.ts"]).tests).toBe(true);
		expect(resolveOutputs("push", PR_147).tests).toBe(false);
	});

	it("throws for an event it has no rule for, so the changes job fails (P2)", () => {
		expect(() => resolveOutputs("pull_request_target", [])).toThrow(/no rule for the event/);
		expect(() => resolveOutputs("", [])).toThrow(/no rule for the event/);
	});

	it("prints each event's lines with --event, and fails on an unknown one", () => {
		const compiler = "packages/compiler/src/compile.ts\n";
		expect(runScript(compiler, ["--event", "merge_group"])).toMatchObject({
			status: 0,
			stdout: "canaries=true\ntests=true\nbuild=true\n",
		});
		expect(runScript(compiler, ["--event", "pull_request"])).toMatchObject({
			status: 0,
			stdout: "canaries=false\ntests=true\nbuild=true\n",
		});
		expect(runScript("", ["--event", "push"])).toMatchObject({
			status: 0,
			stdout: "canaries=false\ntests=true\nbuild=true\n",
		});
		expect(runScript("docs/plan.md\n", ["--event", "push"])).toMatchObject({
			status: 0,
			stdout: "canaries=false\ntests=false\nbuild=false\n",
		});
		expect(runScript("", ["--event", "workflow_dispatch"])).toMatchObject({
			status: 0,
			stdout: "canaries=true\ntests=true\nbuild=true\n",
		});
		const unknown = runScript(compiler, ["--event", "schedule"]);
		expect(unknown.status).not.toBe(0);
		expect(unknown.stdout).toBe("");
		expect(unknown.stderr).toContain("no rule for the event");
	});

	// The answer for any path on CANARY_PATHS, as the merge queue gives it.
	it("prints the CANARY_PATHS answer with no --event", () => {
		expect(runScript("packages/compiler/src/compile.ts\n")).toMatchObject({
			status: 0,
			stdout: "canaries=true\ntests=true\nbuild=true\n",
		});
	});
});
