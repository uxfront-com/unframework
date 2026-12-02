// scripts/measure.ts: which processes a sampled tree holds, on fake `ps` output, and how it reads
// its arguments. The script itself, on real commands, is tested in `measure-report`,
// `measure-tree` and `measure-interrupt.unit.test.ts` (ADR-0093).
import { describe, expect, it } from "vitest";

import {
	countExecutable,
	footprintOf,
	identityOf,
	membersOf,
	otherCpuSeconds,
	parseArgs,
	parseCpuTime,
	parseFootprints,
	parseProcesses,
	parseUsage,
} from "../scripts/measure.ts";
import type { ProcessInfo } from "../scripts/measure.ts";

const STARTED = "Fri Nov  6 21:42:00 2026";

const proc = (pid: number, ppid: number, pgid: number, rssKib = 1024): ProcessInfo => ({
	pid,
	ppid,
	pgid,
	rssKib,
	started: STARTED,
});
const pids = (members: ReadonlyArray<ProcessInfo>) => members.map((member) => member.pid);

describe("parseProcesses", () => {
	it("reads each process, with its start time, and leaves out zombies", () => {
		const output = [
			`  100     1   100   2048 Ss   ${STARTED}`,
			`  101   100   100      0 Z+   ${STARTED}`,
			`  102   100   100    512 R+   ${STARTED}`,
			"",
		].join("\n");
		expect(parseProcesses(output)).toEqual([
			{ pid: 100, ppid: 1, pgid: 100, rssKib: 2048, started: STARTED },
			{ pid: 102, ppid: 100, pgid: 100, rssKib: 512, started: STARTED },
		]);
	});

	it("throws on a line it cannot read, so a broken sampler is loud", () => {
		expect(() => parseProcesses("not a process\n")).toThrow(/ps/);
	});
});

describe("membersOf, on a sampled fake tree", () => {
	const ROOT = 500;
	const elsewhere = [proc(1, 0, 1), proc(90, 1, 90), proc(91, 90, 90)];

	it("walks the root's descendants, across process groups", () => {
		// A browser the runner launched leads its own group: the walk still reaches it.
		const tree = [
			proc(ROOT, 90, ROOT),
			proc(501, ROOT, ROOT),
			proc(600, 501, 600),
			proc(601, 600, 600),
		];
		expect(pids(membersOf([...elsewhere, ...tree], ROOT, new Set()))).toEqual([500, 501, 600, 601]);
	});

	it("holds an orphan of its process group, reparented to PID 1, which a PPID walk misses", () => {
		const processes = [...elsewhere, proc(ROOT, 90, ROOT), proc(502, 1, ROOT)];
		expect(pids(membersOf(processes, ROOT, new Set()))).toEqual([500, 502]);
	});

	it("holds a process it saw, reparented to PID 1 in a group of its own, and that process's children", () => {
		const orphan = proc(700, 1, 700);
		const seen = new Set([identityOf(orphan)]);
		const processes = [...elsewhere, proc(ROOT, 90, ROOT), orphan, proc(701, 700, 700)];
		expect(pids(membersOf(processes, ROOT, seen))).toEqual([500, 700, 701]);
	});

	it("does not mistake a new process on a PID it saw for that process", () => {
		const seen = new Set([identityOf(proc(700, 1, 700))]);
		const reused = { ...proc(700, 1, 700), started: "Fri Nov  6 22:00:00 2026" };
		expect(pids(membersOf([...elsewhere, reused], ROOT, seen))).toEqual([]);
	});

	it("holds what is left of the group and the seen PIDs once the root has gone", () => {
		const seen = new Set([identityOf(proc(700, 1, 700))]);
		const processes = [...elsewhere, proc(502, 1, ROOT), proc(700, 1, 700)];
		expect(pids(membersOf(processes, ROOT, seen))).toEqual([502, 700]);
	});

	it("holds nothing when no process of the tree is left", () => {
		expect(membersOf(elsewhere, ROOT, new Set())).toEqual([]);
	});
});

describe("parseCpuTime", () => {
	it.each([
		["0:00.03", 0.03],
		["21:12.82", 1272.82],
		["123:45.67", 7425.67],
		["01:02:03", 3723],
		["2-01:02:03", 176_523],
	])("reads %s as %f seconds", (text, seconds) => {
		expect(parseCpuTime(text)).toBeCloseTo(seconds, 6);
	});

	it.each([[""], ["12"], ["1:2:3:4"], ["a:00.00"]])("throws on %j", (text) => {
		expect(() => parseCpuTime(text)).toThrow(/CPU time/);
	});
});

describe("parseUsage", () => {
	it("reads each process's CPU time and executable, spaces in its path included", () => {
		const output = [
			"    1   3:37.19 /sbin/launchd",
			"  640   0:01.50 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
			"",
		].join("\n");
		expect(parseUsage(output)).toEqual([
			{ pid: 1, cpuSeconds: 217.19, command: "/sbin/launchd" },
			{
				pid: 640,
				cpuSeconds: 1.5,
				command: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
			},
		]);
	});

	it("throws on a line it cannot read", () => {
		expect(() => parseUsage("  1   3:37.19\n")).toThrow(/ps/);
	});
});

describe("parseFootprints", () => {
	const top = (...rows: Array<string>) =>
		["Processes: 786 total", "PhysMem: 32G used", "", "PID    MEM  ", ...rows, ""].join("\n");

	it("reads each process's footprint in KiB, in every unit and with a trend mark", () => {
		const footprints = parseFootprints(
			top("85903  40M  ", "85226  2976K", "700    1.5G+", "701    512B-", "702    2T"),
		);
		expect([...footprints]).toEqual([
			[85_903, 40 * 1024],
			[85_226, 2976],
			[700, 1.5 * 1024 * 1024],
			[701, 0.5],
			[702, 2 * 1024 * 1024 * 1024],
		]);
	});

	it("throws on a line it cannot read, and on output with no PID and MEM columns", () => {
		expect(() => parseFootprints(top("85903  N/A"))).toThrow(/top/);
		expect(() => parseFootprints("PID    COMMAND\n1      launchd\n")).toThrow(/PID and MEM/);
	});
});

describe("the figures of one sample", () => {
	const members = [proc(500, 90, 500), proc(501, 500, 500), proc(600, 501, 600)];

	it("sums the footprint of the members only, a member top missed counting 0", () => {
		const footprints = new Map([
			[500, 1024],
			[501, 2048],
			[90, 1_000_000],
		]);
		expect(footprintOf(members, footprints)).toBe(3072);
	});

	it("counts the members that run an executable, by its name in any directory", () => {
		const usage = [
			{ pid: 501, cpuSeconds: 0, command: "/ms-playwright/chromium/chrome-headless-shell" },
			{ pid: 600, cpuSeconds: 0, command: "chrome-headless-shell" },
			{ pid: 601, cpuSeconds: 0, command: "/elsewhere/chrome-headless-shell" },
			{ pid: 500, cpuSeconds: 0, command: "/bin/chrome-headless-shell-helper" },
		];
		expect(countExecutable(members, usage, "chrome-headless-shell")).toBe(2);
	});

	it("sums the CPU time processes outside the tree used, leaving out new and gone processes", () => {
		const previous = new Map([
			["90 a", 10],
			["91 a", 5],
			["500 a", 100],
			["92 a", 7],
		]);
		const current = new Map([
			["90 a", 12.5],
			["91 a", 5.25],
			["500 a", 160],
			["93 a", 50],
		]);
		expect(otherCpuSeconds(previous, current, new Set(["500 a"]))).toBe(2.75);
	});
});

describe("parseArgs", () => {
	it("reads the label, the ceiling and the command, which keeps its own flags", () => {
		expect(parseArgs(["vue", "--", "pnpm", "--max-rss-gib", "1", "--", "x"])).toEqual({
			label: "vue",
			maxRssGib: 32,
			command: ["pnpm", "--max-rss-gib", "1", "--", "x"],
		});
		expect(parseArgs(["browser:vue-1", "--max-rss-gib", "0.5", "--", "sleep", "1"])).toEqual({
			label: "browser:vue-1",
			maxRssGib: 0.5,
			command: ["sleep", "1"],
		});
	});

	it.each([
		[[]],
		[["vue"]],
		[["vue", "--"]],
		[["vue", "--", ""]],
		[["--", "sleep", "1"]],
		[["vue", "extra", "--", "sleep", "1"]],
		[["vue", "--max-rss-gib", "--", "sleep", "1"]],
		[["vue", "--max-rss-gib", "0", "--", "sleep", "1"]],
		[["vue", "--max-rss-gib", "-1", "--", "sleep", "1"]],
		[["vue", "--max-rss-gib", "lots", "--", "sleep", "1"]],
		[["vue", "--unknown", "--", "sleep", "1"]],
		[["vue", "--unknown", "1", "--", "sleep", "1"]],
		[["vue", "--max-rss-gib", "1", "extra", "--", "sleep", "1"]],
		[["../out", "--", "sleep", "1"]],
		[["..", "--", "sleep", "1"]],
		[["a/b", "--", "sleep", "1"]],
	])("refuses %j", (args) => {
		expect(() => parseArgs(args)).toThrow(/Usage/);
	});
});
