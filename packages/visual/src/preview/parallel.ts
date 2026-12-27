// A static preview's targets, several at once, each in a process of its own (ADR-0182). The
// compiler and most Vite plugins run on one thread, so targets that share a process wait for each
// other. A process of its own also gives each target its own `NODE_ENV`, an output that can be
// named, and memory that goes back to the machine once the target is built.
import { fork } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { extname } from "node:path";
import type { Readable } from "node:stream";

import type { TargetName } from "@unframework.dev/compiler";

import type { PreviewCatalogue } from "./catalogue.ts";
import type { PreviewOptions } from "./index.ts";

/** What every target of a build shares, which crosses to each process. */
export interface SharedBuild {
	root: string;
	/** The site's directory (absolute). */
	out: string;
	catalogue: PreviewCatalogue;
	toolchainDirs: PreviewOptions["toolchainDirs"];
}

/** The one message `target-worker.ts` gets. It loads the configuration itself: `vite` is a function. */
export interface TargetRequest extends SharedBuild {
	target: TargetName;
}

/** The one message `target-worker.ts` sends: the reason of a build that failed, or none. */
export interface TargetReply {
	ufPreviewTarget: { failure?: string };
}

/** The worker beside this module, with its extension: the source one from `src`, or the built one. */
const WORKER = new URL(`./target-worker${extname(import.meta.url)}`, import.meta.url);

/**
 * Builds each target's frame into `<out>/<target>/`, at most `limit` at once, in the order given.
 * Every line a target's process writes goes to this one's output, with the target's name in front.
 * The first target that fails stops the others, and the error names it.
 */
export async function buildInProcesses(
	build: SharedBuild,
	targets: ReadonlyArray<TargetName>,
	limit: number,
): Promise<void> {
	const running = new Set<ChildProcess>();
	let failure: Error | undefined;
	const fail = (target: TargetName, reason: string, failed: ChildProcess) => {
		if (failure) {
			return;
		}
		failure = new Error(`${target} failed to build:\n${named(target, reason)}`);
		for (const child of running) {
			if (child !== failed) {
				// Not SIGTERM, which a plugin may handle and stay.
				child.kill("SIGKILL");
				// A process its plugin started may hold its output open, and outlive it.
				child.stdout!.destroy();
				child.stderr!.destroy();
			}
		}
	};
	const waiting = targets.values();
	const slot = async () => {
		for (const target of waiting) {
			await buildInProcess({ ...build, target }, running, fail);
			if (failure) {
				return;
			}
		}
	};
	await Promise.all(Array.from({ length: Math.min(limit, targets.length) }, slot));
	if (failure) {
		throw failure;
	}
}

/** Builds one target in a process, and resolves once it has ended and its output is written. */
function buildInProcess(
	request: TargetRequest,
	running: Set<ChildProcess>,
	fail: (target: TargetName, reason: string, failed: ChildProcess) => void,
): Promise<void> {
	const { target } = request;
	const child = fork(WORKER, [], {
		serialization: "advanced",
		stdio: ["ignore", "pipe", "pipe", "ipc"],
	});
	running.add(child);
	nameLines(target, child.stdout!, process.stdout);
	nameLines(target, child.stderr!, process.stderr);
	return new Promise((done) => {
		let isBuilt = false;
		child.on("message", (message) => {
			// A project's plugin may send messages of its own.
			const reply = (message as Partial<TargetReply> | null)?.ufPreviewTarget;
			if (!reply) {
				return;
			}
			if (reply.failure === undefined) {
				isBuilt = true;
			} else {
				fail(target, reply.failure, child);
			}
		});
		child.on("error", (error) => {
			fail(target, error.message, child);
			// A process that never started closes nothing.
			if (child.pid === undefined) {
				running.delete(child);
				done();
			}
		});
		child.on("close", (code, signal) => {
			running.delete(child);
			if (signal) {
				fail(
					target,
					`${signal} ended its process. A machine that runs out of memory does that: build fewer targets at once, with a lower --concurrency.`,
					child,
				);
			} else if (code || !isBuilt) {
				fail(target, `Its process ended early, with exit code ${code}.`, child);
			}
			done();
		});
		// A process that ends before it reads this is reported when it closes.
		child.send(request, () => undefined);
	});
}

/** Text with the target's name in front of each line. */
function named(target: TargetName, text: string): string {
	return text
		.split("\n")
		.map((line) => `[${target}] ${line}`)
		.join("\n");
}

/** Writes each line of a target's output with its name in front, a last one with no break included. */
function nameLines(target: TargetName, from: Readable, to: NodeJS.WritableStream): void {
	let rest = "";
	from.setEncoding("utf8");
	from.on("data", (chunk: string) => {
		const lines = chunk.split("\n");
		lines[0] = rest + lines[0]!;
		rest = lines.pop()!;
		if (lines.length) {
			to.write(`${named(target, lines.join("\n"))}\n`);
		}
	});
	from.on("end", () => {
		if (rest) {
			to.write(`${named(target, rest)}\n`);
		}
	});
}
