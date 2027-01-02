// Whether a run of ci.yml runs the canaries (ADR-0073, ADR-0123), the test jobs (ADR-0084) and
// the build (ADR-0134): CI's `changes` job pipes the changed files here, one per line, with
// `--event <name>`, and this prints `canaries=<bool>`, `tests=<bool>` and `build=<bool>` for
// $GITHUB_OUTPUT. With no `--event`, it prints the answer for every path on CANARY_PATHS, the merge
// queue's. It imports Node's builtins alone, because that job
// installs nothing. The shared `changes` action decides the rest: a release-only change skips every
// gated job (ADR-0134).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

/** The paths that can change a canary's answer, as globs: `*` within a segment, `**` across them. */
export const CANARY_PATHS: ReadonlyArray<string> = [
	// The job that runs them, with the pinned commit of the shared action that installs their
	// dependencies, and the action its lanes run through.
	".github/workflows/ci.yml",
	".github/actions/**",
	// The harness, with its runner and the files at the package's root that the projects load.
	"tests/integration/harness/**",
	"tests/integration/scripts/**",
	"tests/integration/*.ts",
	"tests/integration/*.d.ts",
	"tests/integration/tsconfig*.json",
	"tests/integration/package.json",
	// The corpus specs a canary judges. Golden outputs, expectations, baselines and case sources
	// stay out: the harness's unit tests run the corruptions on every case they apply to, and check
	// that the output changes.
	"tests/integration/cases/**/*.test.ts",
	"tests/integration/cases/**/case.json",
	// The test kit, and the plugin hooks a canary installs through.
	"packages/testing/**",
	"packages/compiler/**",
	"packages/unplugin/**",
	// The toolchains that run L3 to L5.
	"packages/codegen/src/toolchain.ts",
	"packages/codegen/src/toolchain-node/**",
	"packages/codegen/src/toolchain-browser/**",
	"packages/target-*/src/toolchain/**",
	"tests/toolchains/**",
	// The root script that runs them, and the versions of Vitest and Playwright.
	"package.json",
	"pnpm-workspace.yaml",
	"pnpm-lock.yaml",
];

/**
 * The harness itself: the paths where a pull request still runs the canaries (ADR-0123). Every
 * other path on CANARY_PATHS runs them in the merge queue, on the commit `main` receives. Each
 * entry is also on CANARY_PATHS, which canary-paths.unit.test.ts holds.
 */
export const HARNESS_PATHS: ReadonlyArray<string> = [
	".github/workflows/ci.yml",
	".github/actions/**",
	"tests/integration/harness/**",
	"tests/integration/scripts/**",
	"tests/integration/*.ts",
	"tests/integration/*.d.ts",
	"tests/integration/tsconfig*.json",
	"tests/integration/package.json",
	"packages/testing/**",
];

/** A glob as a regular expression over a whole path. */
export function globToRegExp(glob: string): RegExp {
	const source = glob
		.replaceAll(/[.+?^${}()|[\]\\]/g, String.raw`\$&`)
		.replaceAll(/\*\*\/|\*\*|\*/g, (stars) =>
			stars === "**/" ? "(?:[^/]+/)*" : stars === "**" ? ".*" : "[^/]*",
		);
	return new RegExp(`^${source}$`);
}

/**
 * The documentation: what a change that touches nothing else need not test (ADR-0084). The docs
 * site is built from the files under SITE_PATHS, so `Build` still runs for them (ADR-0134).
 */
export const DOCS_PATHS: ReadonlyArray<string> = ["**/*.md", "docs/**", "apps/web/content/**"];

/** The documentation the docs site is built from, which `Build` checks (ADR-0134). */
export const SITE_PATHS: ReadonlyArray<string> = ["apps/web/content/**"];

/**
 * The documentation that a test reads, so a change to it still runs the tests (ADR-0084,
 * ADR-0134). The guard in canary-paths.unit.test.ts fails a test file that names another doc, as a
 * quoted path, a path it joins or resolves, or a directory it reads.
 */
export const TESTED_DOCS: ReadonlyArray<string> = [
	// tests/repo/test/targets-page.test.ts renders the table from the targets' cells.
	"apps/web/content/docs/3.reference/1.targets.md",
	// tests/repo/test/diagnostics-page.test.ts compares the index and each code's page with the
	// catalogue, and guides.test.ts beside it compiles each page's example.
	"apps/web/content/docs/3.reference/2.diagnostics.md",
	"apps/web/content/docs/3.reference/2.diagnostics/**",
	// listCases (harness/cases.ts) fails on a stray file in a case's directory.
	"tests/integration/cases/**",
	// apps/web/scripts/changelog.test.ts checks the front matter of every entry.
	"apps/web/content/changelog/**",
	// tests/e2e/harness/harness.unit.test.ts installs what these two pages tell a project to install.
	"apps/web/content/docs/4.tooling/5.testing.md",
	"apps/web/content/docs/4.tooling/6.visual.md",
	// tests/repo/test/testing-api.test.ts checks that ADR-0085 names every public name.
	"docs/adrs/0085-the-public-api-of-unframework-testing.md",
	// packages/visual/test/preview-instrument.test.ts reads ADR-0113's example.
	"docs/adrs/0113-preview-controls-reach-an-examples-components.md",
	// tests/repo/test/test-loop.test.ts checks the jobs its list leaves out.
	".github/CONTRIBUTING.md",
];

/**
 * A package's README, which tests/repo/test/template.test.ts requires: deleting one fails it, so
 * a deletion still runs the tests, while an edit doesn't.
 */
const PACKAGE_README = globToRegExp("packages/*/README.md");

const CANARY_PATTERNS: ReadonlyArray<RegExp> = CANARY_PATHS.map(globToRegExp);
const HARNESS_PATTERNS: ReadonlyArray<RegExp> = HARNESS_PATHS.map(globToRegExp);
const DOCS_PATTERNS: ReadonlyArray<RegExp> = DOCS_PATHS.map(globToRegExp);
const SITE_PATTERNS: ReadonlyArray<RegExp> = SITE_PATHS.map(globToRegExp);
const TESTED_DOCS_PATTERNS: ReadonlyArray<RegExp> = TESTED_DOCS.map(globToRegExp);

/** A name as `git diff` writes it, without the quotes it puts around an unusual one. */
function unquote(file: string): string {
	return file.replace(/^"(.*)"$/, "$1");
}

/**
 * Whether any of the files can change a canary's answer. Markdown never can (ADR-0084), a README
 * under a listed package included. `git diff` quotes a name with an unusual character
 * (`"a/caf\303\251.ts"`). Its escapes hold no `/`, so `*` still matches them once the quotes are
 * off, and such a name never skips the canaries (P2).
 */
export function runsCanaries(files: ReadonlyArray<string>): boolean {
	return matchesAny(files, CANARY_PATTERNS);
}

/** Whether any of the files is the harness's own, Markdown left out as for `runsCanaries`. */
export function runsHarnessCanaries(files: ReadonlyArray<string>): boolean {
	return matchesAny(files, HARNESS_PATTERNS);
}

function matchesAny(files: ReadonlyArray<string>, patterns: ReadonlyArray<RegExp>): boolean {
	return files.some((file) => {
		const path = unquote(file);
		return !path.endsWith(".md") && patterns.some((pattern) => pattern.test(path));
	});
}

/**
 * Whether the test jobs run: unless every file is documentation that no test reads (ADR-0084). An
 * empty list runs them, since nothing then shows that the change is documentation alone (P2).
 * Every path on `CANARY_PATHS` is outside `DOCS_PATHS`, so the canaries never run without the tests.
 * `exists` tells whether a path is in the checkout, which the `changes` job takes at the head it
 * judges, so a deleted package README runs them.
 */
export function runsTests(
	files: ReadonlyArray<string>,
	exists: (path: string) => boolean = inCheckout,
): boolean {
	const paths = files.filter((file) => file !== "").map(unquote);
	return paths.length === 0 || paths.some((path) => !isUntestedDoc(path, exists));
}

/**
 * Whether a path, as `git diff` writes it, is documentation that no test reads: what `runsTests`
 * lets a change skip the tests for, and what a scoped local run ignores (ADR-0167).
 */
export function isUntestedDoc(
	file: string,
	exists: (path: string) => boolean = inCheckout,
): boolean {
	const path = unquote(file);
	return (
		DOCS_PATTERNS.some((pattern) => pattern.test(path)) &&
		!TESTED_DOCS_PATTERNS.some((pattern) => pattern.test(path)) &&
		!(PACKAGE_README.test(path) && !exists(path))
	);
}

/**
 * Whether `Build` runs: whenever the tests do, and for a change to the docs site's own sources,
 * which it builds (ADR-0134). So `tests` implies `build`.
 */
export function runsBuild(files: ReadonlyArray<string>, tests: boolean): boolean {
	return (
		tests || files.some((file) => SITE_PATTERNS.some((pattern) => pattern.test(unquote(file))))
	);
}

/** Whether a path, relative to the repository's root, is in the working tree. */
function inCheckout(path: string): boolean {
	return existsSync(join(import.meta.dirname, "..", "..", "..", path));
}

/** The `changes` job's outputs. */
export interface Outputs {
	canaries: boolean;
	tests: boolean;
	build: boolean;
}

/** The outputs when the canaries run as `canaries` says, and the test jobs and Build by the files. */
function outputsFor(canaries: boolean, files: ReadonlyArray<string>): Outputs {
	const tests = runsTests(files);
	return { canaries, tests, build: runsBuild(files, tests) };
}

/**
 * The outputs for a run of ci.yml, from its event and changed files (ADR-0123). The merge queue
 * runs the canaries whenever a path on CANARY_PATHS changed, as ADR-0073 decided for every pull
 * request, and a pull request runs them only when it changes the harness. A push to `main` runs no
 * canary, and runs the test jobs and Build by its own diff, as the merge queue does (ADR-0134).
 * `workflow_dispatch` runs them all (ADR-0084). Any other event throws, so the job fails rather
 * than guess (P2).
 */
export function resolveOutputs(event: string, files: ReadonlyArray<string>): Outputs {
	switch (event) {
		case "merge_group":
			return outputsFor(runsCanaries(files), files);
		case "pull_request":
			return outputsFor(runsHarnessCanaries(files), files);
		case "push":
			return outputsFor(false, files);
		case "workflow_dispatch":
			return { canaries: true, tests: true, build: true };
		default:
			throw new Error(`canary-paths.ts: no rule for the event ${JSON.stringify(event)}.`);
	}
}

if (import.meta.main) {
	const { values } = parseArgs({ options: { event: { type: "string" } } });
	const files = readFileSync(0, "utf8").split("\n");
	const outputs: Outputs =
		values.event === undefined
			? outputsFor(runsCanaries(files), files)
			: resolveOutputs(values.event, files);
	process.stdout.write(
		`canaries=${outputs.canaries}\ntests=${outputs.tests}\nbuild=${outputs.build}\n`,
	);
}
