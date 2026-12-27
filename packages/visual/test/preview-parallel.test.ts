// A static preview whose targets build at once, each in a process of its own (ADR-0182): the same
// site as one after another, a name on every line, and what a target that fails, or whose process is
// killed, does to the others, and what outlives a build or its caller. The fixture's plugin records
// each target's build and its process.
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
	mkdtempSync,
	readdirSync,
	readFileSync,
	realpathSync,
	existsSync,
	writeFileSync,
} from "node:fs";
import * as os from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildPreview } from "../src/preview/build.ts";
import type { BuildPreviewOptions } from "../src/preview/build.ts";
import { preview } from "../src/preview/command.ts";

vi.mock("node:os", async (original) => ({
	...(await original<typeof os>()),
	availableParallelism: vi.fn(() => 2),
}));

const ROOT = fileURLToPath(new URL("fixtures/parallel", import.meta.url));
const REFERENCES = fileURLToPath(new URL("fixtures/references", import.meta.url));
const TIMEOUT = { timeout: 120_000 };

let directory: string;
let log: string;

beforeEach(() => {
	directory = realpathSync(mkdtempSync(join(os.tmpdir(), "uf-parallel-")));
	log = join(directory, "log");
	vi.stubEnv("UF_PARALLEL_LOG", log);
});

afterEach(() => {
	// What a failed test, or the fixture's helper, leaves running.
	for (const { pid } of events()) {
		if (pid !== process.pid && isAlive(pid)) {
			process.kill(pid, "SIGKILL");
		}
	}
	vi.unstubAllEnvs();
	vi.restoreAllMocks();
	vi.mocked(os.availableParallelism).mockReturnValue(2);
});

const build = (options: Partial<BuildPreviewOptions> = {}) =>
	buildPreview({ root: ROOT, out: join(directory, "site"), ...options });

/** What the fixture's plugin recorded, in order. */
const events = () =>
	(existsSync(log) ? readFileSync(log, "utf8") : "")
		.trim()
		.split("\n")
		.filter(Boolean)
		.map((line) => {
			const [event, target, pid, nodeEnv] = line.split(" ");
			return { event, target, pid: Number(pid), nodeEnv };
		});
const started = () => events().filter(({ event }) => event === "start");

/** The most builds that ran at one time. */
function mostAtOnce(): number {
	let now = 0;
	let most = 0;
	for (const { event } of events()) {
		now += event === "start" ? 1 : -1;
		most = Math.max(most, now);
	}
	return most;
}

const isAlive = (pid: number) => {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
};

/** Every file of a site, by its path. */
const site = (dir: string) =>
	Object.fromEntries(
		readdirSync(dir, { recursive: true, withFileTypes: true })
			.filter((entry) => entry.isFile())
			.map((entry) => join(entry.parentPath, entry.name))
			.map((file) => [file.slice(dir.length + 1), readFileSync(file, "utf8")]),
	);

/** What a build writes to this process's output while it runs. */
async function output(run: () => Promise<unknown>): Promise<{ stdout: string; stderr: string }> {
	const written = { stdout: "", stderr: "" };
	for (const name of ["stdout", "stderr"] as const) {
		vi.spyOn(process[name], "write").mockImplementation((chunk) => {
			written[name] += String(chunk);
			return true;
		});
	}
	try {
		await run();
	} finally {
		vi.restoreAllMocks();
	}
	return written;
}

describe("a static preview's targets, several at once", () => {
	it("write the site that one after another does, each in its own process", TIMEOUT, async () => {
		vi.stubEnv("NODE_ENV", "production");
		const alone = await build({ out: join(directory, "one"), concurrency: 1 });
		expect(mostAtOnce()).toBe(1);
		expect(new Set(started().map(({ pid }) => pid))).toEqual(new Set([process.pid]));
		writeFileSync(log, "");

		const together = await build({ out: join(directory, "many"), concurrency: 2 });
		expect(together.targets).toEqual(alone.targets);
		expect(site(together.out)).toEqual(site(alone.out));
		expect(Object.keys(site(together.out))).toContain("svelte/frame.html");

		expect(started().map(({ target }) => target)).toHaveLength(3);
		expect(started().at(-1)?.target).toBe("svelte");
		expect(mostAtOnce()).toBe(2);
		const pids = new Set(started().map(({ pid }) => pid));
		expect(pids.size).toBe(3);
		expect(pids).not.toContain(process.pid);
		// Each configuration loads with the caller's `NODE_ENV`, as it does in this process.
		expect(new Set(events().map(({ nodeEnv }) => nodeEnv))).toEqual(new Set(["production"]));
		expect(process.env.NODE_ENV).toBe("production");
	});

	it("name each line of their output, a last one with no line break too", TIMEOUT, async () => {
		vi.stubEnv("UF_PARALLEL_MODE", "print");
		const { stdout, stderr } = await output(() => build({ concurrency: 3 }));
		for (const target of ["react", "vue", "svelte"]) {
			const lines = stdout.split("\n").filter((line) => line.startsWith(`[${target}] `));
			expect(lines).toEqual(
				["one", "", "two é", "no line break"].map((line) => `[${target}] ${line}`),
			);
			expect(stderr).toContain(`[${target}] to stderr\n`);
		}
		for (const line of `${stdout}${stderr}`.trimEnd().split("\n")) {
			expect(line).toMatch(/^\[(react|vue|svelte)\] /);
		}
	});

	it.each([
		["throw", /^vue failed to build:\n\[vue\] .*the probe broke\n\[vue\] in two lines/s],
		["kill", /^vue failed to build:\n\[vue\] SIGKILL ended its process\..*--concurrency/s],
		["exit", /^vue failed to build:\n\[vue\] Its process ended early, with exit code 0\./s],
	])("stop when one fails (%s), and the error names it", TIMEOUT, async (mode, message) => {
		vi.stubEnv("UF_PARALLEL_MODE", mode);
		const error = await build({ concurrency: 2 }).then(
			() => undefined,
			(reason: unknown) => reason as Error,
		);
		expect(error?.message).toMatch(message);
		for (const line of error!.message.split("\n").slice(1)) {
			expect(line).toMatch(/^\[vue\] /);
		}
		// React's build would run for ten minutes more, and Svelte's never started.
		expect(new Set(started().map(({ target }) => target))).toEqual(new Set(["react", "vue"]));
		expect(started().filter(({ pid }) => isAlive(pid))).toEqual([]);
	});

	it("stop when one fails, though a stopped one's helper lives on", TIMEOUT, async () => {
		vi.stubEnv("UF_PARALLEL_MODE", "helper");
		await expect(build({ concurrency: 2 })).rejects.toThrow(/^vue failed to build:/);
		const helper = events().find(({ event }) => event === "helper");
		expect(isAlive(helper!.pid)).toBe(true);
		expect(started().filter(({ pid }) => isAlive(pid))).toEqual([]);
	});

	it("end when the process that started them is gone", TIMEOUT, async () => {
		vi.stubEnv("UF_PARALLEL_MODE", "wait");
		const module = new URL("../src/preview/build.ts", import.meta.url).href;
		const options = { root: ROOT, out: join(directory, "site"), concurrency: 2 };
		const caller = spawn(
			process.execPath,
			[
				"-e",
				`import(${JSON.stringify(module)}).then((m) => m.buildPreview(${JSON.stringify(options)}));`,
			],
			{ stdio: "ignore" },
		);
		const ended = once(caller, "exit");
		try {
			await vi.waitFor(() => expect(started()).toHaveLength(2), { timeout: 60_000 });
			const workers = started().map(({ pid }) => pid);
			expect(workers).not.toContain(caller.pid);
			expect(workers.filter(isAlive)).toEqual(workers);
			caller.kill("SIGKILL");
			await ended;
			// Their own record, since a container's first process may never reap one that has ended, and
			// its pid then still looks alive.
			const exited = () => events().filter(({ event }) => event === "exit");
			await vi.waitFor(
				() => expect(new Set(exited().map(({ pid }) => pid))).toEqual(new Set(workers)),
				{ timeout: 10_000 },
			);
		} finally {
			caller.kill("SIGKILL");
		}
	});

	it("are built, whatever exit code a plugin sets", TIMEOUT, async () => {
		vi.stubEnv("UF_PARALLEL_MODE", "exit-code");
		const { targets } = await build({ concurrency: 2 });
		expect(targets).toEqual(["react", "vue", "svelte"]);
	});

	it("fail when a process crashes after its answer", TIMEOUT, async () => {
		vi.stubEnv("UF_PARALLEL_MODE", "crash");
		await expect(build({ concurrency: 2 })).rejects.toThrow(
			"vue failed to build:\n[vue] Its process ended early, with exit code 1.",
		);
		expect(events().map(({ event, target }) => `${event} ${target}`)).toContain("end vue");
	});

	it("take the option over the configuration, and that over the cores", TIMEOUT, async () => {
		const inProcess = async (run: () => Promise<unknown>) => {
			writeFileSync(log, "");
			await run();
			return started().every(({ pid }) => pid === process.pid);
		};
		const io = { cwd: ROOT, stdout: () => undefined, stderr: () => undefined };
		const command = (...args: Array<string>) =>
			preview(["build", "--out", join(directory, "site"), ...args], io);

		expect(await inProcess(() => command())).toBe(false);
		vi.mocked(os.availableParallelism).mockReturnValue(1);
		expect(await inProcess(() => command())).toBe(true);
		vi.stubEnv("UF_PARALLEL_CONCURRENCY", "2");
		expect(await inProcess(() => command())).toBe(false);
		expect(await inProcess(() => command("--concurrency", "1"))).toBe(true);
	});

	it("start no process for one target, or for references alone", TIMEOUT, async () => {
		const react = await build({ out: join(directory, "react"), targets: ["react"] });
		expect(started().map(({ pid }) => pid)).toEqual([process.pid]);
		writeFileSync(log, "");
		const composed = await buildPreview({
			root: REFERENCES,
			out: join(directory, "composed"),
			references: { react: react.out },
			referencesOnly: true,
			concurrency: 4,
		});
		expect(composed.references).toEqual(["react"]);
		expect(events()).toEqual([]);
	});

	it.each([0, -1, 1.5, Number.NaN, Infinity])("refuse a concurrency of %s", async (concurrency) => {
		await expect(build({ concurrency })).rejects.toThrow(
			`The concurrency must be a whole number from 1, not ${concurrency}.`,
		);
		expect(existsSync(join(directory, "site"))).toBe(false);
	});
});
