// The running-specs reporter, on modules and tests shaped like Vitest's: what a canary that runs
// out of time reads to say where it stopped (ADR-0186). A spec is open from the moment it is
// queued until it ends, and the file survives a run that is stopped mid-line.
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { readRunningSpecs, RunningSpecsReporter } from "./running-specs.ts";

const root = mkdtempSync(join(tmpdir(), "uf-running-specs-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const module = (project: string, file: string) => ({
	project: { name: project },
	moduleId: join(root, file),
});
const test = (project: string, file: string, fullName: string) => ({
	module: module(project, file),
	fullName,
});

describe("RunningSpecsReporter", () => {
	it("lists each spec that was queued and has not ended, with the last test it reported", () => {
		const file = join(root, "canary", "specs.jsonl");
		const reporter = new RunningSpecsReporter({ file, root });
		reporter.onInit();
		// Ended: counted, never listed.
		reporter.onTestModuleQueued(module("browser:vue", "cases/a/b/b.test.ts"));
		reporter.onTestCaseReady(test("browser:vue", "cases/a/b/b.test.ts", "b > renders"));
		reporter.onTestModuleEnd(module("browser:vue", "cases/a/b/b.test.ts"));
		// Open, two tests in: the later one is the last reported.
		reporter.onTestModuleQueued(module("ssr:vue", "harness/ssr.0.test.ts"));
		reporter.onTestCaseReady(test("ssr:vue", "harness/ssr.0.test.ts", "a/b > default"));
		reporter.onTestCaseReady(test("ssr:vue", "harness/ssr.0.test.ts", "a/c > default"));
		// Only queued: a spec can stall while it is imported, before any test.
		reporter.onTestModuleQueued(module("browser:vue", "cases/a/c/c.test.ts"));
		// The same file in another project is another spec.
		reporter.onTestModuleQueued(module("ssr:react", "harness/ssr.0.test.ts"));
		reporter.onTestModuleEnd(module("ssr:react", "harness/ssr.0.test.ts"));

		expect(readRunningSpecs(file)).toEqual({
			finished: 2,
			open: [
				{ project: "ssr:vue", file: "harness/ssr.0.test.ts", lastTest: "a/c > default" },
				{ project: "browser:vue", file: "cases/a/c/c.test.ts", lastTest: undefined },
			],
		});
	});

	it("skips a last line that a stopped run cut off", () => {
		const file = join(root, "cut", "specs.jsonl");
		const reporter = new RunningSpecsReporter({ file, root });
		reporter.onInit();
		reporter.onTestModuleQueued(module("browser:vue", "cases/a/b/b.test.ts"));
		appendFileSync(file, '{"event":"ended","project":"browser:vue","fi');
		expect(readRunningSpecs(file)).toEqual({
			finished: 0,
			open: [{ project: "browser:vue", file: "cases/a/b/b.test.ts", lastTest: undefined }],
		});
	});

	it("starts each Vitest run's file afresh, so a canary's second run lists only its own specs", () => {
		const file = join(root, "again", "specs.jsonl");
		const first = new RunningSpecsReporter({ file, root });
		first.onInit();
		first.onTestModuleQueued(module("ssr:vue", "harness/ssr.0.test.ts"));
		new RunningSpecsReporter({ file, root }).onInit();
		expect(readFileSync(file, "utf8")).toBe("");
		expect(readRunningSpecs(file)).toEqual({ finished: 0, open: [] });
	});

	it("reads a run that wrote nothing as one with no spec", () => {
		expect(readRunningSpecs(join(root, "none", "specs.jsonl"))).toEqual({ finished: 0, open: [] });
	});
});
