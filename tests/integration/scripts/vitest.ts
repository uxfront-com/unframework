// Runs the harness's Vitest from scripts, with the package's own Vitest binary.
import { spawn, spawnSync } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import { ROOT } from "../harness/paths.ts";

const require = createRequire(import.meta.url);
const VITEST = join(dirname(require.resolve("vitest/package.json")), "vitest.mjs");

/** Runs `vitest run <args>` in the integration package and returns its exit status. */
export function runVitest(args: ReadonlyArray<string>, env: NodeJS.ProcessEnv): { status: number } {
	const result = spawnSync(process.execPath, [VITEST, "run", ...args], {
		cwd: ROOT,
		env,
		stdio: "inherit",
	});
	if (result.error) {
		throw result.error;
	}
	// A signal (no status) is a failure too.
	return { status: result.status ?? 1 };
}

/** A Vitest run in the background, its output kept (`startVitest`). */
export interface StartedVitest {
	child: ChildProcess;
	/** Its exit status, 1 for a signal, and its output, stdout and stderr in the order they came. */
	done: Promise<{ status: number; signal: NodeJS.Signals | null; output: string }>;
}

/** How `startVitest` starts a run, beyond its arguments. */
export interface StartVitestOptions {
	/** Called with each chunk of output as it comes, stdout's and stderr's alike. */
	onOutput?: (chunk: Buffer) => void;
	/**
	 * Starts Vitest in a session and a process group of its own, so its whole tree can be stopped
	 * (`stopProcessTree`). The terminal's signals then no longer reach it: the caller passes them on.
	 */
	ownGroup?: boolean;
}

/** Starts `vitest run <args>` in the integration package, its output kept until it ends. */
export function startVitest(
	args: ReadonlyArray<string>,
	env: NodeJS.ProcessEnv,
	options: StartVitestOptions = {},
): StartedVitest {
	const child = spawn(process.execPath, [VITEST, "run", ...args], {
		cwd: ROOT,
		env,
		stdio: ["ignore", "pipe", "pipe"],
		detached: options.ownGroup ?? false,
	});
	const chunks: Array<Buffer> = [];
	const keep = (chunk: Buffer) => {
		chunks.push(chunk);
		options.onOutput?.(chunk);
	};
	child.stdout.on("data", keep);
	child.stderr.on("data", keep);
	const done = new Promise<{ status: number; signal: NodeJS.Signals | null; output: string }>(
		(resolve, reject) => {
			child.on("error", reject);
			child.on("close", (code, signal) =>
				resolve({
					status: code ?? 1,
					signal,
					output: Buffer.concat(chunks).toString("utf8"),
				}),
			);
		},
	);
	return { child, done };
}

/** Whether `CI` is set (and not "0" or "false"). */
export function isCI(env: NodeJS.ProcessEnv): boolean {
	const value = env.CI?.trim();
	return Boolean(value) && value !== "0" && value !== "false";
}
