import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { root } from "./workspace.ts";

/**
 * The lines of a workflow that install or cache dependencies on their own, each with its line
 * number. Every job that installs calls the shared setup action in uxfront-com/.github, pinned to
 * a commit of its `main`, which holds the install and the weekly pnpm store cache with its
 * fallback (#215), so a job that installs by itself, or uses setup-node's `cache: pnpm`, which
 * restores only the exact lockfile key, loses that fallback. The local copy this repository had at
 * .github/actions/setup is gone, so a job that still calls it is named too. Nothing prunes the
 * store either, since `pnpm store prune` deletes the packages pnpm copies rather than links, like
 * esbuild, which every restore then downloads again. Comment lines are skipped, so prose that
 * names a command isn't read as a step that runs it.
 */
function ownSetup(workflow: string): Array<string> {
	const own = [
		/\bpnpm install\b/,
		/\bpnpm store prune\b/,
		/^[ \t]*cache:[ \t]*pnpm\b/,
		/\bactions\/cache@/,
		/\.\/\.github\/actions\/setup\b/,
	];
	return workflow
		.split(/\r?\n/)
		.flatMap((line, index) =>
			!/^[ \t]*#/.test(line) && own.some((pattern) => pattern.test(line))
				? [`${index + 1}: ${line.trim()}`]
				: [],
		);
}

const workflow = (name: string): string =>
	readFileSync(join(root, ".github", "workflows", name), "utf8");

describe("CI's dependency setup", () => {
	it.each(["ci.yml", "nightly.yml"])("lives in the shared setup action, in %s", (name) => {
		const text = workflow(name);
		expect(text).toMatch(
			/^[ \t-]*uses:[ \t]*uxfront-com\/\.github\/\.github\/actions\/setup@[0-9a-f]{40} # main[ \t]*$/m,
		);
		expect(ownSetup(text)).toEqual([]);
	});

	it("names each line that installs or caches on its own", () => {
		const fixture = [
			"jobs:",
			"  bare:",
			"    steps:",
			"      # pnpm install, in a comment, is no install",
			"      - uses: uxfront-com/.github/.github/actions/setup@0000000000000000000000000000000000000000 # main",
			"      - uses: actions/setup-node@0 # v1",
			"        with:",
			"          cache: pnpm",
			"      - run: pnpm install --frozen-lockfile",
			"      - uses: actions/cache@0 # v1",
			"      - run: pnpm store prune",
			"      - uses: ./.github/actions/setup",
		].join("\n");
		expect(ownSetup(fixture)).toEqual([
			"8: cache: pnpm",
			"9: - run: pnpm install --frozen-lockfile",
			"10: - uses: actions/cache@0 # v1",
			"11: - run: pnpm store prune",
			"12: - uses: ./.github/actions/setup",
		]);
	});
});

describe("turbo's cache in ci.yml (ADR-0192)", () => {
	const steps = workflow("ci.yml")
		.split(/^ {6}- (?=name: )/m)
		.slice(1);
	const using = (action: string) => steps.filter((step) => step.includes(`uses: ${action}@`));

	it("is saved by a push to main alone, so a pull request writes nothing another run reads", () => {
		expect(using("actions/cache/save").length).toBeGreaterThan(0);
		for (const step of using("actions/cache/save")) {
			expect(/^ {8}if: \$\{\{ (.*) \}\}$/m.exec(step)?.[1]).toMatch(
				/^!cancelled\(\) && github\.event_name == 'push' && github\.ref == 'refs\/heads\/main' && /,
			);
		}
	});

	// Turbo hashes neither the platform, nor Node's version, nor the image a job runs in.
	it("is keyed by what turbo leaves out of a task's hash", () => {
		const key =
			"turbo-${{ github.job }}-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('.node-version', '.github/workflows/ci.yml') }}-";
		expect(using("actions/cache/restore")).toHaveLength(using("actions/cache/save").length);
		for (const step of using("actions/cache/restore")) {
			expect(step).toContain(`          key: ${key}\${{ github.sha }}\n`);
			expect(step).toContain(`          restore-keys: ${key}\n`);
		}
	});

	// A package's tests and type check read files of packages it doesn't depend on, which its hash
	// leaves out, so a restored pass could hide a failure. A build's hash holds all it reads.
	it("replays builds alone, never a test or a type check", () => {
		const types = [...workflow("ci.yml").matchAll(/^ {8}run: (.*\bcheck-types\b.*)$/gm)];
		expect(types.map(([, command]) => command)).toEqual(["pnpm check-types --force"]);
		const jobs = workflow("ci.yml").split(/^ {2}(?=[a-z0-9-]+:\n)/m);
		for (const job of jobs.filter((each) => each.includes("actions/cache/restore@"))) {
			expect(job).not.toMatch(/turbo run test|run: pnpm test\b/);
		}
	});
});
