import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import type { BrowserEngine } from "../src/harness.ts";
import type { QuarantineEntry } from "../src/layers.ts";
import {
	BASELINE_ENVIRONMENT,
	createHarnessRun,
	groupOrder,
	resolveHarnessMode,
} from "../src/node/mode.ts";
import type { HarnessMode } from "../src/node/mode.ts";

const resolve = (
	env: Record<string, string>,
	platform: NodeJS.Platform = "darwin",
	argv: Array<string> = [],
	arch: NodeJS.Architecture = "x64",
) => resolveHarnessMode({ env, platform, argv, arch });

const container = { UF_BASELINE_ENVIRONMENT: BASELINE_ENVIRONMENT };

describe("resolveHarnessMode", () => {
	describe("in a project's tests (ADR-0086)", () => {
		const project = (
			env: Record<string, string>,
			pixels: "live" | "baseline" = "live",
			platform: NodeJS.Platform = "darwin",
			argv: Array<string> = [],
		) => resolveHarnessMode({ env, platform, argv, arch: "x64", project: { pixels } });

		it("compares live by default, in CI too, on any platform", () => {
			expect(project({}).pixels).toBe("live");
			expect(project({ CI: "true" })).toMatchObject({ ci: true, pixels: "live" });
			expect(project({ CI: "true" }, "live", "win32").pixels).toBe("live");
		});

		it("compares with baselines when the project chooses them, on Linux in CI", () => {
			expect(project({}, "baseline").pixels).toBe("baseline");
			expect(project({ CI: "true" }, "baseline", "linux").pixels).toBe("baseline");
			expect(() => project({ CI: "true" }, "baseline", "darwin")).toThrow(/runs on Linux/);
		});

		it("lets UF_PIXELS override the project's choice", () => {
			expect(project({ UF_PIXELS: "baseline" }).pixels).toBe("baseline");
			expect(project({ UF_PIXELS: "live" }, "baseline").pixels).toBe("live");
		});

		it("updates live, and writes baselines only in the baseline environment", () => {
			expect(project({ UF_UPDATE: "1" })).toMatchObject({ update: true, pixels: "live" });
			expect(() => project({ UF_UPDATE: "1" }, "baseline")).toThrow(
				/only mcr.microsoft.com\/playwright.*Run `UF_PIXELS=live unframework test --update` to update every other expectation\.$/,
			);
			expect(project({ UF_UPDATE: "1", UF_PIXELS: "live" }, "baseline")).toMatchObject({
				update: true,
				pixels: "live",
			});
			expect(() => project({ UF_UPDATE: "1", CI: "1" })).toThrow(/CI never writes/);
		});

		it("refuses Vitest's -u, naming the project's command", () => {
			expect(() => project({}, "live", "darwin", ["vitest", "-u"])).toThrow(
				"Run `unframework test --update` instead.",
			);
		});

		it("keeps the corpus's rule that CI never compares live", () => {
			expect(() => resolve({ CI: "true", UF_PIXELS: "live" }, "linux")).toThrow(/never live/);
		});
	});

	it("checks with live pixels by default, on macOS and on a Linux host alike", () => {
		expect(resolve({})).toEqual({
			update: false,
			pixels: "live",
			canary: null,
			ci: false,
			baselineEnvironment: null,
			browser: "chromium",
			frames: "clock",
		});
		expect(resolve({}, "linux").pixels).toBe("live");
	});

	it("compares with the committed baselines in the baseline environment", () => {
		expect(resolve(container, "linux")).toMatchObject({
			pixels: "baseline",
			baselineEnvironment: BASELINE_ENVIRONMENT,
		});
	});

	it("reads UF_UPDATE, UF_PIXELS and UF_CANARY", () => {
		expect(resolve({ UF_UPDATE: "1" }).update).toBe(true);
		expect(resolve({ UF_UPDATE: "true" }).update).toBe(true);
		expect(resolve({ UF_UPDATE: "0" }).update).toBe(false);
		expect(resolve({ UF_PIXELS: "baseline" }).pixels).toBe("baseline");
		expect(resolve({ ...container, UF_PIXELS: "live" }, "linux").pixels).toBe("live");
		expect(resolve({ UF_CANARY: "L7-wrong-text" }).canary).toBe("L7-wrong-text");
	});

	it("checks against committed baselines in CI", () => {
		expect(resolve({ CI: "true" }, "linux")).toEqual({
			update: false,
			pixels: "baseline",
			canary: null,
			ci: true,
			baselineEnvironment: null,
			browser: "chromium",
			frames: "clock",
		});
	});

	it("refuses to write in CI, to compare live pixels there, or to run it off Linux", () => {
		expect(() => resolve({ CI: "1", UF_UPDATE: "1" }, "linux")).toThrow(/CI never writes/);
		expect(() => resolve({ CI: "1", UF_PIXELS: "live" }, "linux")).toThrow(/never live/);
		expect(() => resolve({ CI: "1" }, "darwin")).toThrow(/runs on Linux, not darwin/);
	});

	it("writes the committed visual baselines only in the baseline environment", () => {
		expect(resolve({ ...container, UF_UPDATE: "1", UF_PIXELS: "baseline" }, "linux")).toMatchObject(
			{ update: true, pixels: "baseline" },
		);
		for (const [env, platform, arch] of [
			[{ UF_UPDATE: "1", UF_PIXELS: "baseline" }, "darwin", "arm64"],
			[{ UF_UPDATE: "1", UF_PIXELS: "baseline" }, "linux", "x64"],
			[
				{
					UF_UPDATE: "1",
					UF_BASELINE_ENVIRONMENT: "mcr.microsoft.com/playwright:v1.65.1-noble linux/arm64",
				},
				"linux",
				"arm64",
			],
		] as const) {
			expect(() => resolve(env, platform, [], arch)).toThrow(
				/would write the committed Linux baselines, which only mcr\.microsoft\.com\/playwright:v1\.65\.1-noble linux\/amd64 writes/,
			);
		}
		// A plain update elsewhere writes everything but the visual baselines.
		expect(resolve({ UF_UPDATE: "1" }, "linux")).toMatchObject({ update: true, pixels: "live" });
	});

	it("refuses a baseline environment the platform contradicts", () => {
		expect(() => resolve(container, "darwin", [], "arm64")).toThrow(
			/says mcr\.microsoft\.com\/playwright:v1\.65\.1-noble linux\/amd64, but this run is on darwin\/arm64/,
		);
	});

	it("is always live for a run without baselines, in CI too", () => {
		const live = (env: Record<string, string>) =>
			resolveHarnessMode({ env, platform: "linux", argv: [], liveOnly: true });
		expect(live({ CI: "1" })).toMatchObject({ ci: true, pixels: "live" });
		expect(live({ UF_UPDATE: "1" })).toMatchObject({ update: true, pixels: "live" });
		expect(() => live({ CI: "1", UF_UPDATE: "1" })).toThrow(/CI never writes/);
		expect(() => live({ UF_PIXELS: "baseline" })).toThrow(/no committed baselines/);
		// The testing package's own fixture launches Chromium alone: its stubs test Chromium's font
		// audit and switches, so another engine is refused rather than believed (ADR-0066).
		expect(live({ UF_BROWSER: "chromium" })).toMatchObject({ browser: "chromium" });
		const others: Array<Record<string, string>> = [
			{ UF_BROWSER: "firefox" },
			{ UF_BROWSER: "webkit", UF_UPDATE: "1" },
		];
		for (const env of others) {
			expect(() => live(env)).toThrow(
				new RegExp(`runs in Chromium alone: UF_BROWSER=${env.UF_BROWSER} cannot apply`),
			);
		}
	});

	it("runs Chromium unless UF_BROWSER names Firefox or WebKit", () => {
		expect(resolve({ UF_BROWSER: "chromium" }).browser).toBe("chromium");
		expect(resolve({ UF_BROWSER: "firefox" }).browser).toBe("firefox");
		expect(resolve({ UF_BROWSER: " webkit " }).browser).toBe("webkit");
		expect(() => resolve({ UF_BROWSER: "edge" })).toThrow(
			/UF_BROWSER must be chromium, firefox or webkit, not "edge"/,
		);
	});

	it("runs the frame clock unless UF_FRAMES keeps the browser's frames (ADR-0159)", () => {
		expect(resolve({}).frames).toBe("clock");
		expect(resolve({ UF_FRAMES: "clock" }).frames).toBe("clock");
		expect(resolve({ UF_FRAMES: " real " }).frames).toBe("real");
		expect(resolve({ CI: "true", UF_FRAMES: "real" }, "linux").frames).toBe("real");
		expect(resolve({ UF_BROWSER: "webkit", UF_FRAMES: "real" }).frames).toBe("real");
		expect(
			resolveHarnessMode({
				env: { UF_FRAMES: "real" },
				platform: "darwin",
				argv: [],
				liveOnly: true,
			}).frames,
		).toBe("real");
		expect(() => resolve({ UF_FRAMES: "fake" })).toThrow(
			/UF_FRAMES must be clock or real, not "fake"/,
		);
	});

	it("compares live outside Chromium, in CI and in the baseline environment too", () => {
		// The committed baselines are Chromium's: another engine compares with Vue in the same run.
		for (const browser of ["firefox", "webkit"]) {
			expect(resolve({ CI: "true", UF_BROWSER: browser }, "linux")).toEqual({
				update: false,
				pixels: "live",
				canary: null,
				ci: true,
				baselineEnvironment: null,
				browser,
				frames: "clock",
			});
			expect(resolve({ ...container, UF_BROWSER: browser }, "linux").pixels).toBe("live");
			expect(() => resolve({ UF_BROWSER: browser, UF_PIXELS: "baseline" })).toThrow(
				new RegExp(`The committed baselines are Chromium's: ${browser} compares live`),
			);
		}
	});

	it("never writes artefacts outside Chromium", () => {
		expect(() => resolve({ UF_BROWSER: "webkit", UF_UPDATE: "1" })).toThrow(
			/Every committed artefact is Chromium's: refusing UF_UPDATE with UF_BROWSER=webkit/,
		);
	});

	it("refuses a canary that would write", () => {
		expect(() => resolve({ UF_CANARY: "L2-drop-attribute", UF_UPDATE: "1" })).toThrow(
			/canary run never writes/,
		);
	});

	it("refuses Vitest's -u, which would let every project write", () => {
		for (const flag of ["-u", "--update", "--update=all"]) {
			expect(() => resolve({}, "darwin", ["vitest", "run", flag])).toThrow(/pnpm test:update/);
		}
	});

	it("refuses values it does not understand", () => {
		expect(() => resolve({ UF_UPDATE: "yes" })).toThrow(/UF_UPDATE must be 1 or 0/);
		expect(() => resolve({ UF_PIXELS: "sometimes" })).toThrow(/UF_PIXELS/);
	});
});

describe("groupOrder", () => {
	it("runs the budgets in the first group, in every mode", () => {
		for (const pixels of ["live", "baseline"] as const) {
			for (const update of [false, true]) {
				expect(groupOrder("bench", undefined, { update, pixels }, "vue")).toBe(0);
			}
		}
	});

	const check: Pick<HarnessMode, "update" | "pixels"> = { update: false, pixels: "baseline" };
	const live: Pick<HarnessMode, "update" | "pixels"> = { update: false, pixels: "live" };
	const update: Pick<HarnessMode, "update" | "pixels"> = { update: true, pixels: "live" };

	it("runs everything in parallel in check mode with baselines", () => {
		for (const kind of ["compile", "toolchain", "ssr", "browser"] as const) {
			expect(groupOrder(kind, "react", check, "vue")).toBe(0);
			expect(groupOrder(kind, "vue", check, "vue")).toBe(0);
		}
	});

	it("runs the reference browser project first with live pixels", () => {
		expect(groupOrder("browser", "vue", live, "vue")).toBe(0);
		expect(groupOrder("browser", "react", live, "vue")).toBe(1);
		expect(groupOrder("ssr", "react", live, "vue")).toBe(0);
	});

	it("orders compile, then the reference, then the followers in update mode", () => {
		expect(groupOrder("compile", undefined, update, "vue")).toBe(0);
		expect(groupOrder("harness", undefined, update, "vue")).toBe(0);
		expect(groupOrder("toolchain", "react", update, "vue")).toBe(1);
		expect(groupOrder("ssr", "vue", update, "vue")).toBe(1);
		expect(groupOrder("browser", "vue", update, "vue")).toBe(1);
		expect(groupOrder("ssr", "react", update, "vue")).toBe(2);
		expect(groupOrder("browser", "astro", update, "vue")).toBe(2);
	});

	it("runs a target a case names as its reference after the reference and before the rest", () => {
		// ADR-0057: React writes such a case's artefacts, and follows Vue everywhere else.
		expect(groupOrder("browser", "vue", update, "vue", ["react"])).toBe(1);
		expect(groupOrder("ssr", "react", update, "vue", ["react"])).toBe(2);
		expect(groupOrder("browser", "react", update, "vue", ["react"])).toBe(2);
		expect(groupOrder("browser", "astro", update, "vue", ["react"])).toBe(3);
		expect(groupOrder("browser", "vue", live, "vue", ["react"])).toBe(0);
		expect(groupOrder("browser", "react", live, "vue", ["react"])).toBe(1);
		expect(groupOrder("browser", "astro", live, "vue", ["react"])).toBe(2);
		expect(groupOrder("browser", "astro", check, "vue", ["react"])).toBe(0);
	});

	const targets = ["react", "vue", "svelte", "solid", "angular", "qwik", "astro"];

	it("runs the hydrate projects after every browser project with live pixels in Chromium", () => {
		// ADR-0120: beside the browser followers, they slowed them through Vitest's main process.
		for (const engine of [live, { ...live, browser: "chromium" as const }]) {
			for (const named of [[], ["react"]]) {
				const browsers = targets.map((target) =>
					groupOrder("browser", target, engine, "vue", named, targets),
				);
				for (const target of targets) {
					const hydrate = groupOrder("hydrate", target, engine, "vue", named, targets);
					expect(hydrate).toBeGreaterThan(Math.max(...browsers));
				}
			}
			expect(groupOrder("browser", "svelte", engine, "vue", [], targets)).toBe(1);
			expect(groupOrder("hydrate", "vue", engine, "vue", [], targets)).toBe(2);
			expect(groupOrder("hydrate", "svelte", engine, "vue", [], targets)).toBe(2);
			expect(groupOrder("browser", "svelte", engine, "vue", ["react"], targets)).toBe(2);
			expect(groupOrder("hydrate", "react", engine, "vue", ["react"], targets)).toBe(3);
			expect(groupOrder("hydrate", "vue", engine, "vue", ["react"], targets)).toBe(3);
		}
	});

	it("keeps the hydrate projects' groups in update runs, with baselines and outside Chromium", () => {
		for (const target of targets) {
			expect(groupOrder("hydrate", target, update, "vue", [], targets)).toBe(2);
			expect(groupOrder("hydrate", target, update, "vue", ["react"], targets)).toBe(3);
			// CI: every project at 0, one project per job.
			expect(groupOrder("hydrate", target, check, "vue", ["react"], targets)).toBe(0);
			expect(groupOrder("browser", target, check, "vue", ["react"], targets)).toBe(0);
			for (const browser of ["firefox", "webkit"] as const) {
				const engine = { ...live, browser };
				expect(groupOrder("hydrate", target, engine, "vue", ["react"], targets)).toBe(8);
				expect(groupOrder("hydrate", target, engine, "vue", [], targets)).toBe(8);
			}
		}
	});

	it("runs each browser project alone outside Chromium, in the order of the targets", () => {
		for (const browser of ["firefox", "webkit"] as const) {
			const engine: Pick<HarnessMode, "update" | "pixels" | "browser"> = {
				...live,
				browser,
			};
			const order = (target: string) =>
				groupOrder("browser", target, engine, "vue", ["react"], targets);
			expect(order("vue")).toBe(1);
			expect(order("react")).toBe(2);
			expect(["svelte", "solid", "angular", "qwik", "astro"].map(order)).toEqual([3, 4, 5, 6, 7]);
			expect(groupOrder("browser", "astro", engine, "vue", [], targets)).toBe(7);
			expect(groupOrder("browser", "react", engine, "vue", [], targets)).toBe(2);
			expect(groupOrder("browser", "svelte", engine, "vue", [], targets)).toBe(3);
			// The node projects keep their groups, so they never share one with a browser project.
			expect(groupOrder("ssr", "react", engine, "vue", ["react"], targets)).toBe(0);
			expect(groupOrder("compile", undefined, engine, "vue", ["react"], targets)).toBe(0);
		}
	});

	it("refuses a browser project outside the run's targets in Firefox or WebKit", () => {
		const engine = { ...live, browser: "firefox" as const };
		expect(() => groupOrder("browser", "astro", engine, "vue", [], ["vue", "react"])).toThrow(
			/astro is not among the run's targets/,
		);
	});

	it("gives Chromium the same groups as no engine, in every mode", () => {
		for (const mode of [check, live, update]) {
			const chromium = { ...mode, browser: "chromium" as const };
			for (const kind of ["compile", "harness", "toolchain", "ssr", "browser"] as const) {
				for (const target of [undefined, ...targets]) {
					for (const named of [[], ["react"]]) {
						expect(groupOrder(kind, target, chromium, "vue", named, targets)).toBe(
							groupOrder(kind, target, mode, "vue", named),
						);
					}
				}
			}
		}
	});
});

/** An L10 quarantine entry of the reference, for one pixel mode or both. */
const l10 = (pixels?: "baseline" | "live"): QuarantineEntry => ({
	case: "basics/hello",
	target: "vue",
	layer: "L10",
	reason: "the reference's capture differs from the Linux baseline",
	issue: "#10",
	...(pixels ? { pixels } : {}),
});

describe("createHarnessRun", () => {
	it("creates one run per process, clears ended runs' scratch output, and refreshes the cases", () => {
		const root = mkdtempSync(join(tmpdir(), "uf-run-"));
		const scratch = (...path: Array<string>) => {
			const file = join(root, ...path, "basics", "hello", "initial.png");
			mkdirSync(join(file, ".."), { recursive: true });
			writeFileSync(file, "png");
			return file;
		};
		const ended = spawnSync(process.execPath, ["-e", ""]).pid;
		const endedRun = scratch(".live", `kx1-${ended}`);
		const oldLayout = scratch(".reports", "diffs");
		const concurrent = scratch(".reports", "ledger", `kx2-${process.ppid}`);
		const options = {
			root,
			casesDir: join(root, "cases"),
			reference: "vue",
			mode: {
				update: true,
				pixels: "live",
				canary: null,
				ci: false,
				baselineEnvironment: BASELINE_ENVIRONMENT,
			} as const,
			quarantine: [],
			cases: { "basics/hello": {} },
		};
		const first = createHarnessRun(options);
		expect(existsSync(endedRun)).toBe(false);
		expect(existsSync(oldLayout)).toBe(false);
		expect(existsSync(concurrent)).toBe(true);
		expect(first).toMatchObject({
			reference: "vue",
			update: true,
			pixels: "live",
			canary: null,
			baselineEnvironment: BASELINE_ENVIRONMENT,
			casesDir: join(root, "cases"),
		});
		expect(first.runId).toMatch(new RegExp(`^[0-9a-z]+-${process.pid}$`));
		expect(first.ledgerDir).toBe(join(root, ".reports", "ledger", first.runId));
		expect(first.liveDir).toBe(join(root, ".live", first.runId));
		expect(first.diffsDir).toBe(join(root, ".reports", "diffs", first.runId));

		const second = createHarnessRun({
			...options,
			cases: { "basics/hello": {}, "basics/new": {} },
		});
		expect(second.runId).toBe(first.runId);
		expect(Object.keys(second.cases)).toEqual(["basics/hello", "basics/new"]);
	});

	it("takes a scheduler's run id, whose scratch output stays while the scheduler runs (ADR-0160)", () => {
		const root = mkdtempSync(join(tmpdir(), "uf-run-"));
		// The scheduler is this test's parent: it runs as long as the test does.
		const runId = `kx3-${process.ppid}`;
		const live = join(root, ".live", runId, ".captures", "record.json");
		mkdirSync(join(live, ".."), { recursive: true });
		writeFileSync(live, "{}");
		const run = createHarnessRun({
			root,
			casesDir: join(root, "scheduled"),
			reference: "vue",
			mode: { update: false, pixels: "live", canary: null, ci: false },
			quarantine: [],
			cases: {},
			runId,
			referenceProjects: { vue: "browser:vue" },
		});
		expect(run).toMatchObject({
			runId,
			liveDir: join(root, ".live", runId),
			referenceProjects: { vue: "browser:vue" },
		});
		expect(existsSync(live)).toBe(true);
	});

	it("refuses a run id its scratch directories could not keep", () => {
		const root = mkdtempSync(join(tmpdir(), "uf-run-"));
		for (const runId of ["", "run-x", "KX-1", "kx-1/..", "kx"]) {
			expect(() =>
				createHarnessRun({
					root,
					casesDir: join(root, `refused-${runId}`),
					reference: "vue",
					mode: { update: false, pixels: "live", canary: null, ci: false },
					quarantine: [],
					cases: {},
					runId,
				}),
			).toThrow(/The run id must be <time in base 36>-<pid>/);
		}
	});

	it("gives every project the mode's engine, Chromium when the mode names none", () => {
		const root = mkdtempSync(join(tmpdir(), "uf-run-"));
		const run = (name: string, browser?: "webkit") =>
			createHarnessRun({
				root,
				casesDir: join(root, name),
				reference: "vue",
				mode: {
					update: false,
					pixels: "live",
					canary: null,
					ci: false,
					...(browser && { browser }),
				},
				quarantine: [],
				cases: {},
			}).browser;
		expect(run("cases-default")).toBe("chromium");
		expect(run("cases-webkit", "webkit")).toBe("webkit");
	});

	it("gives every project the mode's frames, the clock when the mode names none", () => {
		const root = mkdtempSync(join(tmpdir(), "uf-run-"));
		const run = (name: string, frames?: "real") =>
			createHarnessRun({
				root,
				casesDir: join(root, name),
				reference: "vue",
				mode: { update: false, pixels: "live", canary: null, ci: false, ...(frames && { frames }) },
				quarantine: [],
				cases: {},
			}).frames;
		expect(run("frames-default")).toBe("clock");
		expect(run("frames-real", "real")).toBe("real");
	});

	it("applies an L10 entry only in the pixel mode it names", () => {
		const root = mkdtempSync(join(tmpdir(), "uf-run-"));
		const run = (pixels: "baseline" | "live", quarantine: Array<QuarantineEntry>) =>
			createHarnessRun({
				root,
				casesDir: join(root, `cases-${pixels}-${quarantine.length}`),
				reference: "vue",
				mode: { update: false, pixels, canary: null, ci: false },
				quarantine,
				cases: { "basics/hello": {} },
			}).quarantine;
		const both = [l10("baseline"), l10()];
		// Live, the reference's L10 is a skip: an entry for the baselines would go stale there.
		expect(run("live", both)).toEqual([l10()]);
		expect(run("baseline", both)).toEqual(both);
		expect(() => run("live", [{ ...l10("live"), layer: "L7" }])).toThrow(
			/names pixels: "live": only L10 depends on the pixel mode/,
		);
	});

	it("applies an entry that names a browser in that browser alone (ADR-0191)", () => {
		const root = mkdtempSync(join(tmpdir(), "uf-run-"));
		let runs = 0;
		const run = (quarantine: Array<QuarantineEntry>, browser?: BrowserEngine) =>
			createHarnessRun({
				root,
				casesDir: join(root, `browser-${(runs += 1)}`),
				reference: "vue",
				mode: {
					update: false,
					pixels: "live",
					canary: null,
					ci: false,
					...(browser && { browser }),
				},
				quarantine,
				cases: {},
			}).quarantine;
		const firefox: QuarantineEntry = { ...l10(), layer: "L8", browser: "firefox" };
		const entries = [l10(), firefox];
		expect(run(entries, "firefox")).toEqual(entries);
		for (const other of [undefined, "chromium", "webkit"] as const) {
			expect(run(entries, other)).toEqual([l10()]);
		}
		// Refused in every engine, so a pull request's run finds it.
		for (const wrong of [
			{ ...firefox, layer: "L3" },
			{ ...firefox, layer: "L12" },
			{ ...firefox, browser: "chromium" },
			{ ...firefox, browser: "gecko" },
		]) {
			expect(() => run([wrong as QuarantineEntry])).toThrow(
				/names browser: "\w+": only L7, L8, L9, L10, L11, L13, L14 depend on the browser/,
			);
		}
	});
});
