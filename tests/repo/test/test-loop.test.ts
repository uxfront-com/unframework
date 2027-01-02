import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
	changedFiles,
	EXCLUDED_JOBS,
	existingChangedFiles,
	exitCode,
	FULL_STEPS,
	INTEGRATION,
	QUICK_COMPILE_VITEST_ARGS,
	quickFormatArgs,
	quickLintArgs,
	quickSteps,
	quickTypeArgs,
	quickUnitArgs,
	REPO_TESTS,
} from "../../../scripts/test-loop.ts";
import type { StepResult, StepStatus } from "../../../scripts/test-loop.ts";
import { root } from "./workspace.ts";

/**
 * The ids of a workflow's jobs, read as text: every key of the `jobs:` mapping, at the indentation
 * of its first key. GitHub allows letters, digits, `-` and `_` in an id, and YAML allows a quoted
 * key and a comment after it, so the pattern takes all of them (a narrower one let `qa_job:` and
 * `qa-job: # …` through).
 */
function workflowJobIds(workflow: string): Array<string> {
	const lines = workflow.split(/\r?\n/);
	const start = lines.findIndex((line) => /^jobs:[ \t]*(?:#.*)?$/.test(line));
	if (start === -1) {
		return [];
	}
	const ids: Array<string> = [];
	let indent: string | undefined;
	for (const line of lines.slice(start + 1)) {
		if (/^[ \t]*(?:#.*)?$/.test(line)) {
			continue;
		}
		// The next top-level key ends the mapping.
		if (!/^[ \t]/.test(line)) {
			break;
		}
		indent ??= /^[ \t]+/.exec(line)?.[0] ?? "";
		if (!line.startsWith(indent) || /^[ \t]/.test(line.slice(indent.length))) {
			continue;
		}
		const key = /^(["']?)([A-Za-z_][\w-]*)\1:[ \t]*(?:#.*)?$/.exec(line.slice(indent.length));
		// A line at the jobs' indentation that isn't a plain key fails the guard, not skips it.
		ids.push(key?.[2] ?? `<unreadable: ${line.trim()}>`);
	}
	return ids;
}

/** The steps of a job's block that check something: each that runs a command or a local action. */
function checkSteps(workflow: string, job: string): Array<string> {
	const block = workflow
		.slice(workflow.indexOf("\njobs:\n"))
		.split(/^ {2}(?=[\w-]+:\n)/m)
		.find((each) => each.startsWith(`${job}:\n`));
	return (block ?? "")
		.split(/^ {6}- /m)
		.slice(1)
		.filter((step) => /^(?: {8})?(?:run:|uses: \.\/)/m.test(step))
		.map((step) => /^(?: {8})?name: (.+)$/m.exec(step)?.[1] ?? `<unnamed: ${step.trim()}>`);
}

/** The job ids of CI's workflow. */
function ciJobs(): Array<string> {
	return workflowJobIds(readFileSync(join(root, ".github", "workflows", "ci.yml"), "utf8"));
}

/** What the left-out list in `.github/CONTRIBUTING.md` names, from lines like ``- `baselines`: …``. */
function contributingExcludedJobs(contributing: string): Array<string> {
	const section = contributing.slice(contributing.indexOf("## Verifying a change"));
	return [...section.matchAll(/^[ \t]*- ((?:`[^`]+`(?:,\s+| and\s+)?)+):/gm)].flatMap((match) =>
		[...(match[1] ?? "").matchAll(/`([^`]+)`/g)].map((id) => id[1] ?? ""),
	);
}

function result(status: StepStatus): StepResult {
	return { name: status, status, seconds: 0 };
}

describe("test:quick", () => {
	it("checks format, lint and types first, then runs the tests", () => {
		expect(quickSteps("abc123", ["a.ts"]).map((step) => step.name)).toEqual([
			"format",
			"lint",
			"types",
			"unit",
			"compile",
		]);
	});

	it("formats and lints the changed files, letting the ones the tools skip pass", () => {
		const files = ["scripts/test-loop.ts", "apps/web/app/pages/changelog/[slug].vue"];
		expect(quickFormatArgs(files)).toEqual([
			"exec",
			"oxfmt",
			"--check",
			"--no-error-on-unmatched-pattern",
			...files,
		]);
		expect(quickLintArgs(files)).toEqual([
			"exec",
			"oxlint",
			"--no-error-on-unmatched-pattern",
			...files,
		]);
		const steps = quickSteps("abc123", files);
		expect(steps.find((step) => step.name === "format")?.commands[0]?.args).toEqual(
			quickFormatArgs(files),
		);
		expect(steps.find((step) => step.name === "lint")?.commands[0]?.args).toEqual(
			quickLintArgs(files),
		);
		expect(steps.filter((step) => step.skip !== undefined)).toEqual([]);
	});

	it("skips formatting and linting when no file changed, since no path means the whole repository", () => {
		const skipped = quickSteps("abc123", []).filter((step) => step.skip !== undefined);
		expect(skipped.map((step) => step.name)).toEqual(["format", "lint"]);
	});

	it("type-checks the changed packages, their dependents and scripts/", () => {
		const args = quickTypeArgs("abc123");
		expect(args.slice(0, 4)).toEqual(["exec", "turbo", "run", "check-types"]);
		expect(args).toContain("--filter=...[abc123]");
		expect(args).toContain(`--filter=${REPO_TESTS}`);
		expect(args).toContain("--continue");
		const types = quickSteps("abc123", []).find((step) => step.name === "types");
		expect(types?.commands[0]?.args).toEqual(args);
		expect(types?.skip).toBeUndefined();
	});

	it("selects the changed packages without their dependents, leaving the corpus's full run out", () => {
		const args = quickUnitArgs("abc123");
		expect(args).toContain("--filter=[abc123]");
		expect(args.some((arg) => arg.includes("...["))).toBe(false);
		expect(args).toContain(`--filter=!${INTEGRATION}`);
		expect(args).toContain(`--filter=${REPO_TESTS}`);
	});

	it("runs the corpus's compile project alone", () => {
		const compile = quickSteps("abc123", []).find((step) => step.name === "compile");
		const args = compile?.commands[0]?.args ?? [];
		expect(args).toContain("--");
		expect(args.slice(args.indexOf("--") + 1)).toEqual(["--project", "compile"]);
		expect(QUICK_COMPILE_VITEST_ARGS).toEqual(["--project", "compile"]);
	});
});

describe("changedFiles", () => {
	function gitIn(cwd: string, ...args: Array<string>): string {
		return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
	}

	it("lists committed, uncommitted and untracked changes, and leaves deleted files out of the checked ones", () => {
		const repo = mkdtempSync(join(tmpdir(), "test-loop-"));
		try {
			gitIn(repo, "init", "--quiet");
			gitIn(repo, "config", "user.email", "test@example.com");
			gitIn(repo, "config", "user.name", "test");
			gitIn(repo, "config", "commit.gpgsign", "false");
			writeFileSync(join(repo, ".gitignore"), "ignored.ts\n");
			for (const file of ["kept.ts", "edited.ts", "deleted.ts", "committed-delete.ts"]) {
				writeFileSync(join(repo, file), "export {};\n");
			}
			gitIn(repo, "add", ".");
			gitIn(repo, "commit", "--quiet", "-m", "base");
			const base = gitIn(repo, "rev-parse", "HEAD");
			writeFileSync(join(repo, "committed.ts"), "export {};\n");
			gitIn(repo, "add", "committed.ts");
			gitIn(repo, "rm", "--quiet", "committed-delete.ts");
			gitIn(repo, "commit", "--quiet", "-m", "branch");
			writeFileSync(join(repo, "edited.ts"), "export const a = 1;\n");
			rmSync(join(repo, "deleted.ts"));
			writeFileSync(join(repo, "untracked.ts"), "export {};\n");
			writeFileSync(join(repo, "ignored.ts"), "export {};\n");

			expect(changedFiles(base, repo).toSorted()).toEqual([
				"committed-delete.ts",
				"committed.ts",
				"deleted.ts",
				"edited.ts",
				"untracked.ts",
			]);
			expect(existingChangedFiles(base, repo).toSorted()).toEqual([
				"committed.ts",
				"edited.ts",
				"untracked.ts",
			]);
		} finally {
			rmSync(repo, { recursive: true, force: true });
		}
	});
});

describe("test:full", () => {
	it("covers every job of ci.yml once, or each check of one that mixes them, or names it as left out with a reason", () => {
		const workflow = readFileSync(join(root, ".github", "workflows", "ci.yml"), "utf8");
		const jobs = ciJobs();
		expect(jobs.length).toBeGreaterThan(0);
		const named = [...FULL_STEPS.flatMap((step) => step.jobs), ...Object.keys(EXCLUDED_JOBS)];
		// A job is named whole, or by every one of its checks.
		const expected = jobs.flatMap((job) =>
			named.some((name) => name.startsWith(`${job}: `))
				? checkSteps(workflow, job).map((step) => `${job}: ${step}`)
				: [job],
		);
		expect(
			named.toSorted(),
			"add a new job or check to a step of FULL_STEPS in scripts/test-loop.ts, or to EXCLUDED_JOBS with a reason",
		).toEqual(expected.toSorted());
		for (const [job, reason] of Object.entries(EXCLUDED_JOBS)) {
			expect(reason, job).not.toBe("");
		}
	});

	it("leaves the canaries to CI, for any diff", () => {
		const commands = FULL_STEPS.flatMap((step) => step.commands).map((command) =>
			[command.command, ...command.args].join(" "),
		);
		expect(commands.filter((command) => command.includes("canaries"))).toEqual([]);
		expect(EXCLUDED_JOBS["canaries"]).toContain("runs in CI");
	});

	it("names the jobs it leaves out in .github/CONTRIBUTING.md's list", () => {
		const contributing = readFileSync(join(root, ".github", "CONTRIBUTING.md"), "utf8");
		expect(contributingExcludedJobs(contributing).toSorted()).toEqual(
			Object.keys(EXCLUDED_JOBS).toSorted(),
		);
	});
});

describe("checkSteps", () => {
	it("reads the steps that run a command or a local action, and no other", () => {
		const workflow = [
			"on: push",
			"jobs:",
			"  one:",
			"    steps:",
			"      - name: Checkout",
			"        uses: actions/checkout@0 # v1",
			"      - name: Lint",
			"        run: pnpm lint",
			"      - name: Lane (vue)",
			"        uses: ./.github/actions/lane",
			"      - run: pnpm test",
			"  two:",
			"    steps:",
			"      - name: Other",
			"        run: echo",
			"",
		].join("\n");
		expect(checkSteps(workflow, "one")).toEqual([
			"Lint",
			"Lane (vue)",
			"<unnamed: run: pnpm test>",
		]);
	});
});

describe("workflowJobIds", () => {
	it("reads every job id GitHub allows, with or without a comment, spaces or quotes after it", () => {
		const workflow = [
			"name: CI",
			"on: push",
			"jobs:",
			"  # a comment between jobs",
			"  qa-job:",
			"    runs-on: ubuntu-latest",
			"    steps:",
			"      - run: echo",
			"  qa_job:",
			"    runs-on: ubuntu-latest",
			"  QaJob: # probe",
			"    runs-on: ubuntu-latest",
			"  trailing:  ",
			"    runs-on: ubuntu-latest",
			"",
			'  "quoted":',
			"    runs-on: ubuntu-latest",
			"  _private:\r",
			"    runs-on: ubuntu-latest",
			"concurrency: ci",
			"  not-a-job:",
		].join("\n");
		expect(workflowJobIds(workflow)).toEqual([
			"qa-job",
			"qa_job",
			"QaJob",
			"trailing",
			"quoted",
			"_private",
		]);
	});

	it("reads jobs at any indentation", () => {
		expect(workflowJobIds("jobs:\n    one:\n        runs-on: x\n    two:\n")).toEqual([
			"one",
			"two",
		]);
	});

	it("turns a line it can't read at the jobs' indentation into an id no step names", () => {
		expect(workflowJobIds("jobs:\n  one:\n  two: { runs-on: x }\n")).toEqual([
			"one",
			"<unreadable: two: { runs-on: x }>",
		]);
	});
});

describe("the loops", () => {
	it("are the root scripts", () => {
		const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
		expect(manifest.scripts["test:quick"]).toBe("node scripts/test-loop.ts quick");
		expect(manifest.scripts["test:full"]).toBe("node scripts/test-loop.ts full");
	});

	it("exit 0 only when every step passed", () => {
		expect(exitCode([])).toBe(0);
		expect(exitCode([result("passed"), result("skipped")])).toBe(0);
		expect(exitCode([result("passed"), result("failed")])).toBe(1);
		expect(exitCode([result("failed"), result("skipped")])).toBe(1);
	});
});
