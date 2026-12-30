// `node tests/integration/scripts/measure.ts <label> [--max-rss-gib 32] -- <command>`: runs one
// command and writes its wall time, peak memory, exit status and leftover processes to
// `.reports/measure/<label>.json`. The memory is the process tree's summed RSS, sampled at 1 Hz
// with `ps`, and the tool stops the tree at the ceiling. Summed RSS counts shared pages once per
// process: it is a method to repeat, before and after a change, not the memory the machine lost.
// On macOS each sample also reads the tree's physical footprint with `top`, which counts what the
// compressor holds, and its `chrome-headless-shell` processes. Every sample reads the CPU time of
// the processes outside the tree, since the machine is shared (ADR-0135).
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { constants } from "node:os";
import { basename, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { REPORTS_DIR } from "../harness/paths.ts";

const USAGE = "Usage: measure.ts <label> [--max-rss-gib 32] -- <command>";
const DEFAULT_MAX_RSS_GIB = 32;
const SAMPLE_MS = 1000;
/** How long a stopped tree has to exit after SIGTERM, before SIGKILL. */
const STOP_GRACE_MS = 3000;
/** How long what a command started has to follow it out, before it counts as leftover. */
const LEFTOVER_GRACE_MS = 2000;
const POLL_MS = 100;
const KIB_PER_GIB = 1024 * 1024;
/** Only macOS's `top` reports physical footprint, and only its `ps` names a whole executable. */
const MACOS = process.platform === "darwin";
/** The executable of each Chromium process a browser project starts. */
const CHROMIUM = "chrome-headless-shell";
/** KiB in one unit of `top`'s `MEM` column. */
const TOP_UNIT_KIB: Readonly<Record<string, number>> = {
	B: 1 / 1024,
	K: 1,
	M: 1024,
	G: 1024 * 1024,
	T: 1024 * 1024 * 1024,
};

/** One live process, as `ps` lists it. */
export interface ProcessInfo {
	pid: number;
	ppid: number;
	pgid: number;
	rssKib: number;
	/** When it started: with the PID, what tells it from a later process on a reused PID. */
	started: string;
}

/** One live process's CPU time and executable, as `ps -o pid= -o time= -o comm=` lists them. */
export interface ProcessUsage {
	pid: number;
	cpuSeconds: number;
	/** The executable's path on macOS, and its first 15 characters on Linux. */
	command: string;
}

/** What `.reports/measure/<label>.json` holds. */
export interface MeasureReport {
	label: string;
	command: Array<string>;
	/** `did-not-complete`: it could not start, or the tool stopped it. */
	outcome: "completed" | "did-not-complete";
	/** The command's exit status, or 128 plus the signal that ended it. */
	exitStatus: number;
	wallSeconds: number;
	peakRssGib: number;
	/**
	 * The most physical footprint the tree held at one sample, summed over its processes: what
	 * Activity Monitor shows, compressed memory included. `null` off macOS, or if no sample read it.
	 */
	peakFootprintGib: number | null;
	/** The most `chrome-headless-shell` processes the tree held at one sample. `null` off macOS. */
	peakChromiumProcesses: number | null;
	/**
	 * The mean CPU cores the processes outside the tree used over the run, this tool included. A
	 * lower bound: a process that lives less than a sample is missed. `null` under two samples.
	 */
	otherCpuCores: number | null;
	maxRssGib: number;
	samples: number;
	/**
	 * The processes of its process group and the PIDs it saw, still alive at exit, after a short
	 * grace, or `null` if `ps` could not say.
	 */
	leftover: number | null;
}

/** Reads `ps -o pid= -o ppid= -o pgid= -o rss= -o stat= -o lstart=`. A zombie holds nothing. */
export function parseProcesses(output: string): Array<ProcessInfo> {
	const processes: Array<ProcessInfo> = [];
	for (const line of output.split("\n")) {
		if (!line.trim()) {
			continue;
		}
		const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(.+?)\s*$/.exec(line);
		if (!match) {
			throw new Error(`Cannot read this line of ps: ${JSON.stringify(line)}`);
		}
		if (match[5]!.startsWith("Z")) {
			continue;
		}
		processes.push({
			pid: Number(match[1]),
			ppid: Number(match[2]),
			pgid: Number(match[3]),
			rssKib: Number(match[4]),
			started: match[6]!,
		});
	}
	return processes;
}

/** Reads `ps -o time=`: `[[dd-]hh:]mm:ss[.ff]`, as macOS and Linux print it. */
export function parseCpuTime(text: string): number {
	const match = /^(?:(?:(\d+)-)?(\d+):)?(\d+):(\d+(?:\.\d+)?)$/.exec(text);
	if (!match) {
		throw new Error(`Cannot read this CPU time of ps: ${JSON.stringify(text)}`);
	}
	const [, days = "0", hours = "0", minutes, seconds] = match;
	return ((Number(days) * 24 + Number(hours)) * 60 + Number(minutes)) * 60 + Number(seconds);
}

/** Reads `ps -o pid= -o time= -o comm=`. The executable is last, since its path may hold spaces. */
export function parseUsage(output: string): Array<ProcessUsage> {
	const usage: Array<ProcessUsage> = [];
	for (const line of output.split("\n")) {
		if (!line.trim()) {
			continue;
		}
		const match = /^\s*(\d+)\s+(\S+)\s+(.+?)\s*$/.exec(line);
		if (!match) {
			throw new Error(`Cannot read this line of ps: ${JSON.stringify(line)}`);
		}
		usage.push({
			pid: Number(match[1]),
			cpuSeconds: parseCpuTime(match[2]!),
			command: match[3]!,
		});
	}
	return usage;
}

/** Reads `top -l 1 -stats pid,mem`: each process's physical footprint in KiB, by PID. */
export function parseFootprints(output: string): Map<number, number> {
	const lines = output.split("\n");
	const header = lines.findIndex((line) => /^\s*PID\s+MEM\s*$/.test(line));
	if (header === -1) {
		throw new Error("Cannot find the PID and MEM columns in top's output");
	}
	const footprints = new Map<number, number>();
	for (const line of lines.slice(header + 1)) {
		if (!line.trim()) {
			continue;
		}
		// `top` marks a value that grew or shrank since its last sample with `+` or `-`.
		const match = /^\s*(\d+)\s+(\d+(?:\.\d+)?)([BKMGT])[+-]?\s*$/.exec(line);
		if (!match) {
			throw new Error(`Cannot read this line of top: ${JSON.stringify(line)}`);
		}
		footprints.set(Number(match[1]), Number(match[2]) * TOP_UNIT_KIB[match[3]!]!);
	}
	return footprints;
}

/** The tree's summed footprint in KiB. A member `top` did not list, being newer, counts 0. */
export function footprintOf(
	members: ReadonlyArray<Pick<ProcessInfo, "pid">>,
	footprints: ReadonlyMap<number, number>,
): number {
	return members.reduce((sum, member) => sum + (footprints.get(member.pid) ?? 0), 0);
}

/** How many members run the executable `name`, whatever its directory. */
export function countExecutable(
	members: ReadonlyArray<Pick<ProcessInfo, "pid">>,
	usage: ReadonlyArray<ProcessUsage>,
	name: string,
): number {
	const named = new Set(
		usage.filter((entry) => basename(entry.command) === name).map((entry) => entry.pid),
	);
	return members.filter((member) => named.has(member.pid)).length;
}

/**
 * The CPU seconds that processes outside the tree used between two samples, each keyed by
 * {@link identityOf}. A process in only one of them is left out, so the sum is a lower bound.
 */
export function otherCpuSeconds(
	previous: ReadonlyMap<string, number>,
	current: ReadonlyMap<string, number>,
	members: ReadonlySet<string>,
): number {
	let sum = 0;
	for (const [identity, seconds] of current) {
		const before = previous.get(identity);
		if (before !== undefined && !members.has(identity)) {
			sum += seconds - before;
		}
	}
	return sum;
}

/** What tells a process from a later one on the same PID. */
export function identityOf(process: Pick<ProcessInfo, "pid" | "started">): string {
	return `${process.pid} ${process.started}`;
}

/**
 * The processes of a command's tree: the root, its process group and the processes seen earlier,
 * with all their descendants. A PPID walk alone misses an orphan, which reparents to PID 1, and
 * the group alone misses a browser, which Playwright starts in a group of its own.
 */
export function membersOf(
	processes: ReadonlyArray<ProcessInfo>,
	root: number,
	seen: ReadonlySet<string>,
): Array<ProcessInfo> {
	const members = new Set(
		processes
			.filter((entry) => entry.pid === root || entry.pgid === root || seen.has(identityOf(entry)))
			.map((entry) => entry.pid),
	);
	for (let grew = true; grew;) {
		grew = false;
		for (const entry of processes) {
			if (!members.has(entry.pid) && members.has(entry.ppid)) {
				members.add(entry.pid);
				grew = true;
			}
		}
	}
	return processes.filter((entry) => members.has(entry.pid));
}

/** Parses the arguments, and throws the usage on any it cannot read. */
export function parseArgs(argv: ReadonlyArray<string>): {
	label: string;
	maxRssGib: number;
	command: Array<string>;
} {
	const separator = argv.indexOf("--");
	const command = argv.slice(separator + 1);
	const [label, flag, value, ...rest] = argv.slice(0, separator);
	const maxRssGib = flag === undefined ? DEFAULT_MAX_RSS_GIB : Number(value);
	const valid =
		separator !== -1 &&
		Boolean(command[0]) &&
		// The label names a file: nothing that leaves the directory.
		label !== undefined &&
		/^\w[\w.:-]*$/.test(label) &&
		rest.length === 0 &&
		(flag === undefined || flag === "--max-rss-gib") &&
		Number.isFinite(maxRssGib) &&
		maxRssGib > 0;
	if (!valid) {
		throw new Error(USAGE);
	}
	return { label, maxRssGib, command };
}

/** Runs a sampler and returns its output, or throws what went wrong. */
function read(command: string, args: ReadonlyArray<string>): string {
	const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
	if (result.error) {
		throw result.error;
	}
	if (result.status !== 0) {
		throw new Error(`${command} exited ${result.status}: ${result.stderr}`);
	}
	return result.stdout;
}

// One -o per field: POSIX reads everything after `=` in one as that field's header.
const psFields = (fields: ReadonlyArray<string>) => [
	"-A",
	...fields.flatMap((field) => ["-o", `${field}=`]),
];

function listProcesses(): Array<ProcessInfo> {
	return parseProcesses(read("ps", psFields(["pid", "ppid", "pgid", "rss", "stat", "lstart"])));
}

/** A second listing: `lstart` and `comm` both hold spaces, so each needs the end of a line. */
function listUsage(): Array<ProcessUsage> {
	return parseUsage(read("ps", psFields(["pid", "time", "comm"])));
}

function listFootprints(): Map<number, number> {
	return parseFootprints(read("top", ["-l", "1", "-stats", "pid,mem"]));
}

const round = (value: number) => Math.round(value * 1000) / 1000;

async function measure(options: ReturnType<typeof parseArgs>): Promise<number> {
	const { label, maxRssGib, command } = options;
	const started = performance.now();
	// Before the spawn: a command may print at once, and whoever reads that line may signal this
	// process, which must not then die and leave the tree running. A handler runs from the event
	// loop, after this synchronous setup. Not `once`: a second signal in the grace must not end this
	// process before its SIGKILL.
	for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
		process.on(signal, () => {
			if (child.pid !== undefined) {
				stop(child.pid, `interrupted by ${signal}`);
			}
		});
	}
	// A session and a process group of its own, so the tree can be stopped without touching this
	// process. A measured run takes no input.
	const child = spawn(command[0]!, command.slice(1), {
		detached: true,
		stdio: ["ignore", "inherit", "inherit"],
	});
	const exited = new Promise<number>((resolve) => {
		child.once("error", (error) => {
			console.error(`[uf] Could not start ${command[0]}: ${error.message}`);
			resolve(127);
		});
		child.once("exit", (code, signal) => {
			resolve(code ?? 128 + (signal ? constants.signals[signal] : 0));
		});
	});

	const root = child.pid;
	const observe = treeObserver();

	let peakKib = 0;
	let samples = 0;
	let peakFootprintKib: number | null = null;
	let peakChromium: number | null = null;
	let otherCpu = 0;
	let previousCpu: Map<string, number> | undefined;
	let cpuFrom = 0;
	let cpuTo = 0;
	let extrasFailed = false;
	/** The report's other figures. None sets the ceiling, so a failed read only leaves it out. */
	const sampleExtras = (processes: ReadonlyArray<ProcessInfo>, members: Array<ProcessInfo>) => {
		try {
			const usage = listUsage();
			const now = performance.now();
			const startedOf = new Map(processes.map((entry) => [entry.pid, entry.started]));
			const cpu = new Map<string, number>();
			for (const entry of usage) {
				const started = startedOf.get(entry.pid);
				if (started !== undefined) {
					cpu.set(identityOf({ pid: entry.pid, started }), entry.cpuSeconds);
				}
			}
			if (previousCpu) {
				otherCpu += otherCpuSeconds(previousCpu, cpu, new Set(members.map(identityOf)));
			} else {
				cpuFrom = now;
			}
			previousCpu = cpu;
			cpuTo = now;
			if (MACOS) {
				peakChromium = Math.max(peakChromium ?? 0, countExecutable(members, usage, CHROMIUM));
				peakFootprintKib = Math.max(peakFootprintKib ?? 0, footprintOf(members, listFootprints()));
			}
		} catch (error) {
			if (!extrasFailed) {
				console.error(
					`[uf] ${label}: cannot read the footprint, the executables or the CPU time (${(error as Error).message}). The report leaves out each sample that misses them.`,
				);
			}
			extrasFailed = true;
		}
	};
	let stopping: Promise<void> | undefined;
	let timer: NodeJS.Timeout | undefined;
	const stop = (pid: number, reason: string) => {
		if (stopping) {
			return;
		}
		console.error(`[uf] ${label}: ${reason}: stopping its process tree.`);
		clearInterval(timer);
		stopping = stopTree(pid, observe);
	};
	const sample = (pid: number) => {
		let processes: Array<ProcessInfo>;
		let members: Array<ProcessInfo>;
		try {
			processes = listProcesses();
			members = observe(pid, processes);
		} catch (error) {
			// No sample means no ceiling, so the run must not go on.
			stop(pid, `cannot sample its memory (${(error as Error).message})`);
			return;
		}
		const kib = members.reduce((sum, member) => sum + member.rssKib, 0);
		peakKib = Math.max(peakKib, kib);
		samples += 1;
		if (kib >= maxRssGib * KIB_PER_GIB) {
			const gib = (kib / KIB_PER_GIB).toFixed(1);
			stop(pid, `${gib} GiB reached the ${maxRssGib} GiB ceiling`);
		}
		sampleExtras(processes, members);
	};

	if (root !== undefined) {
		sample(root);
		if (!stopping) {
			timer = setInterval(() => sample(root), SAMPLE_MS);
		}
	}

	const exitStatus = await exited;
	const wallSeconds = (performance.now() - started) / 1000;
	clearInterval(timer);
	await stopping;

	let leftover: number | null = 0;
	if (root !== undefined) {
		const count = (pid: number) => {
			try {
				return observe(pid).length;
			} catch {
				return null;
			}
		};
		const deadline = performance.now() + LEFTOVER_GRACE_MS;
		leftover = count(root);
		while (leftover !== 0 && performance.now() < deadline) {
			await delay(POLL_MS);
			leftover = count(root);
		}
	}

	const completed = root !== undefined && !stopping;
	const report: MeasureReport = {
		label,
		command,
		outcome: completed ? "completed" : "did-not-complete",
		exitStatus,
		wallSeconds: round(wallSeconds),
		peakRssGib: round(peakKib / KIB_PER_GIB),
		peakFootprintGib: peakFootprintKib === null ? null : round(peakFootprintKib / KIB_PER_GIB),
		peakChromiumProcesses: peakChromium,
		otherCpuCores: cpuTo > cpuFrom ? round(otherCpu / ((cpuTo - cpuFrom) / 1000)) : null,
		maxRssGib,
		samples,
		leftover,
	};
	const directory = join(REPORTS_DIR, "measure");
	mkdirSync(directory, { recursive: true });
	writeFileSync(join(directory, `${label}.json`), `${JSON.stringify(report, null, 2)}\n`);
	// A command that exits 0 on SIGTERM still did not finish its work.
	return completed ? exitStatus : exitStatus || 1;
}

/** Reads a tree now. What it finds stays known, so an orphan is still found once it reparents. */
function treeObserver(): (pid: number, processes?: Array<ProcessInfo>) => Array<ProcessInfo> {
	const seen = new Set<string>();
	return (pid, processes = listProcesses()) => {
		const members = membersOf(processes, pid, seen);
		for (const member of members) {
			seen.add(identityOf(member));
		}
		return members;
	};
}

/**
 * Stops a command started in a process group of its own (`detached`), with everything it started:
 * `stopTree`, for a script that did not watch the tree.
 */
export function stopProcessTree(root: number): Promise<void> {
	return stopTree(root, treeObserver());
}

/**
 * SIGTERM, then SIGKILL for what is still alive after the grace. Only the group and the processes
 * of the tree are signalled, each by its identity at that moment. If `ps` cannot run, only the
 * group can be stopped.
 */
async function stopTree(root: number, observe: (pid: number) => Array<ProcessInfo>): Promise<void> {
	const signalTree = (signal: NodeJS.Signals): number => {
		let members: Array<ProcessInfo> | undefined;
		try {
			members = observe(root);
		} catch {
			members = undefined;
		}
		const inGroup = members === undefined || members.some((member) => member.pgid === root);
		const outside = (members ?? []).filter((member) => member.pgid !== root);
		for (const pid of [...(inGroup ? [-root] : []), ...outside.map((member) => member.pid)]) {
			try {
				process.kill(pid, signal);
			} catch {
				// It exited between the listing and the signal.
			}
		}
		return members?.length ?? 1;
	};
	signalTree("SIGTERM");
	const deadline = performance.now() + STOP_GRACE_MS;
	while (performance.now() < deadline) {
		await delay(POLL_MS);
		try {
			if (observe(root).length === 0) {
				return;
			}
		} catch {
			// Keep waiting: SIGKILL follows.
		}
	}
	signalTree("SIGKILL");
	await delay(POLL_MS);
}

async function main(argv: ReadonlyArray<string>): Promise<number> {
	let options: ReturnType<typeof parseArgs>;
	try {
		options = parseArgs(argv);
	} catch (error) {
		console.error(`[uf] ${(error as Error).message}`);
		return 2;
	}
	return measure(options);
}

if (import.meta.main) {
	process.exitCode = await main(process.argv.slice(2));
}
