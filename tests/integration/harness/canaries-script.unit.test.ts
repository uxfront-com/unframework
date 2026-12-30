// scripts/canaries.ts on a real canary: what it does when its time runs out and when it is
// interrupted (ADR-0187), and which projects it starts (ADR-0188). In CI the first two only run when a canary stalls, so nothing else would show a
// change that broke them. Each test runs the cheapest canary on Vue alone, and stops it within
// seconds: a compile canary takes half a minute to finish.
import { spawn, spawnSync } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import { afterAll, afterEach, describe, expect, it } from "vitest";

import { RUN_ID_ENV, RUN_REFERENCES_ENV } from "../scripts/lanes.ts";
import { isAlive } from "./measure-script.ts";
import { CANARY_DIR } from "./paths.ts";
import { readRunningSpecs, RUNNING_SPECS } from "./running-specs.ts";

const SCRIPT = fileURLToPath(new URL("../scripts/canaries.ts", import.meta.url));
/** A canary of the `compile` project alone: no server, no browser. */
const CANARY = "L1-plugin-throws";
const DIRECTORY = join(CANARY_DIR, CANARY);
/** A canary of node projects, which run first, and of page projects. */
const BOTH = "L13-console-warn";
/** Ends a script that did not end by itself, well inside the test's own limit. */
const LIMIT_MS = 40_000;
const POLL_MS = 25;

/** The script's Vitest, as `ps` lists it. */
interface Listed {
	pid: number;
	pgid: number;
}

/** The script's own process, what it printed and how it ended. */
interface Started {
	tool: ChildProcess;
	output: () => string;
	exited: Promise<{ code: number | null; signal: NodeJS.Signals | null }>;
	/** The Vitest the script started: its only child. Waits until `ps` lists it. */
	vitest: () => Promise<Listed>;
}

describe("the canary script", () => {
	const scratch = mkdtempSync(join(tmpdir(), "uf-canaries-script-"));
	const groups: Array<number> = [];

	afterEach(() => {
		// What a failed stop left: the script, and Vitest's group.
		for (const pid of groups.splice(0)) {
			for (const target of [pid, -pid]) {
				try {
					process.kill(target, "SIGKILL");
				} catch {
					// It has gone, as the test asked of it.
				}
			}
		}
	});
	afterAll(() => {
		rmSync(scratch, { recursive: true, force: true });
		rmSync(DIRECTORY, { recursive: true, force: true });
		rmSync(join(CANARY_DIR, BOTH), { recursive: true, force: true });
	});

	function start(
		args: ReadonlyArray<string>,
		env: NodeJS.ProcessEnv = {},
		canary: string = CANARY,
	): Started {
		// A unit test may itself run in a lane of `scripts/run.ts`: the canary's Vitest is no part
		// of that run.
		const { [RUN_ID_ENV]: _runId, [RUN_REFERENCES_ENV]: _references, ...inherited } = process.env;
		const tool = spawn(process.execPath, [SCRIPT, canary, ...args], {
			stdio: ["ignore", "pipe", "pipe"],
			env: { ...inherited, UF_TARGETS: "vue", ...env },
		});
		groups.push(tool.pid!);
		let output = "";
		tool.stdout.on("data", (chunk: Buffer) => (output += chunk.toString()));
		tool.stderr.on("data", (chunk: Buffer) => (output += chunk.toString()));
		const limit = setTimeout(() => tool.kill("SIGKILL"), LIMIT_MS);
		// Its exit, not its pipes, which a Vitest the script failed to stop would hold open.
		const exited = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>(
			(resolve) => {
				tool.once("exit", (code, signal) => {
					clearTimeout(limit);
					resolve({ code, signal });
				});
			},
		);
		const vitest = async (): Promise<Listed> => {
			for (;;) {
				const { stdout } = spawnSync("ps", ["-A", "-o", "pid=", "-o", "ppid=", "-o", "pgid="], {
					encoding: "utf8",
				});
				const child = stdout
					.split("\n")
					.map((line) => line.trim().split(/\s+/).map(Number))
					.find(([, ppid]) => ppid === tool.pid);
				if (child) {
					groups.push(child[0]!);
					return { pid: child[0]!, pgid: child[2]! };
				}
				expect(tool.exitCode, `the script ended before it started Vitest:\n${output}`).toBeNull();
				await delay(POLL_MS);
			}
		};
		return { tool, output: () => output, exited, vitest };
	}

	it("says where it stopped, stops Vitest and fails without a verdict when its time runs out", async () => {
		const run = start(["--time-limit", "1.5"]);
		const vitest = await run.vitest();
		expect(await run.exited).toEqual({ code: 1, signal: null });
		expect(run.output()).toMatch(
			new RegExp(
				`^\\[uf:canaries\\] ${CANARY}: OUT OF TIME, no verdict\\. Its compile run had`,
				"m",
			),
		);
		expect(run.output()).toContain(`    log: .canary/${CANARY}/vitest.log`);
		expect(run.output()).not.toMatch(/caught/i);
		expect(isAlive(vitest.pid)).toBe(false);
	});

	it("stops Vitest through its process group where `ps` cannot run", async () => {
		const bin = join(scratch, "bin");
		mkdirSync(bin, { recursive: true });
		writeFileSync(join(bin, "ps"), "#!/bin/sh\nexit 1\n");
		chmodSync(join(bin, "ps"), 0o755);
		const run = start(["--time-limit", "1.5"], {
			PATH: `${bin}${delimiter}${process.env.PATH ?? ""}`,
		});
		const vitest = await run.vitest();
		// A group of its own: the one thing the script can signal without a listing.
		expect(vitest.pgid).toBe(vitest.pid);
		expect(await run.exited).toEqual({ code: 1, signal: null });
		expect(run.output()).toContain("OUT OF TIME, no verdict");
		expect(isAlive(vitest.pid)).toBe(false);
	});

	it.each(["SIGINT", "SIGTERM", "SIGHUP"] as const)(
		"keeps Vitest's output and its specs as they come, and on %s stops Vitest and judges nothing",
		async (signal) => {
			const run = start([]);
			const vitest = await run.vitest();
			const log = join(DIRECTORY, "vitest.log");
			const specs = join(DIRECTORY, RUNNING_SPECS);
			// While Vitest runs: its output is in the log, and its open spec in the reporter's file.
			while (
				!(existsSync(log) && statSync(log).size > 0 && readRunningSpecs(specs).open.length > 0)
			) {
				expect(run.tool.exitCode, `the script ended first:\n${run.output()}`).toBeNull();
				await delay(POLL_MS);
			}
			expect(readRunningSpecs(specs).open).toEqual([
				expect.objectContaining({ project: "compile", file: "harness/compile.test.ts" }),
			]);
			run.tool.kill(signal);
			expect(await run.exited).toEqual({ code: 1, signal: null });
			expect(isAlive(vitest.pid)).toBe(false);
			// Vitest's end, once stopped, is no run to judge: neither `caught` nor `NOT CAUGHT`.
			expect(run.output()).not.toMatch(/caught/i);
		},
	);

	// The script names a run's projects from the arguments it gives Vitest, before it starts it. A
	// shard that ignored the flag would pass all the same, and render the whole corpus again.
	it.each([
		["runs the node projects first", [], "ssr:*"],
		["starts at the page projects with --skip-node", ["--skip-node"], "browser:*"],
	] as const)("%s (ADR-0188)", async (_, flags, projects) => {
		const run = start(["--shard", "2/4", ...flags], {}, BOTH);
		const first = () => /^\[uf:canaries\] L13-console-warn runs (.*)\.$/m.exec(run.output())?.[1];
		while (first() === undefined) {
			expect(run.tool.exitCode, `the script ended first:\n${run.output()}`).toBeNull();
			await delay(POLL_MS);
		}
		expect(first()).toBe(projects);
		const vitest = await run.vitest();
		run.tool.kill("SIGTERM");
		expect(await run.exited).toEqual({ code: 1, signal: null });
		expect(isAlive(vitest.pid)).toBe(false);
	});
});
