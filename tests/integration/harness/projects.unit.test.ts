import { availableParallelism } from "node:os";

import type { HarnessContext } from "@unframework.dev/testing/node";
import { describe, expect, inject, it } from "vitest";
import type { UserWorkspaceConfig } from "vitest/config";

import { caseConfigs, listCases } from "./cases.ts";
import { noOutputCases } from "./no-output.ts";
import {
	BENCH_PROJECT,
	FRESH_PAGE_PER_FILE,
	fileParallelism,
	groupPages,
	harnessProjects,
	isolatesFiles,
	isSelected,
	LEAVES_PAGE_UNUSABLE,
	MAX_PAGES_PER_PROJECT,
	MAX_REFERENCE_PAGES,
	noErrorBroadcast,
	parityProjects,
	projectEntries,
	projectGroup,
	projectNames,
	projectPatterns,
	projectTest,
	referencePages,
	referencesOnly,
} from "./projects.ts";
import { selectTargets } from "./targets.ts";

const harness: HarnessContext = inject("ufHarness");
const mode = { update: false, pixels: "baseline", canary: null, ci: false } as const;

describe("selectTargets", () => {
	it("selects every target by default, in the documented order", () => {
		expect(selectTargets(undefined)).toEqual([
			"react",
			"vue",
			"svelte",
			"solid",
			"solid2",
			"angular",
			"qwik",
			"astro",
		]);
		expect(selectTargets(" ")).toHaveLength(8);
	});

	it("restricts the run to UF_TARGETS, in the documented order", () => {
		expect(selectTargets("vue, react")).toEqual(["react", "vue"]);
	});

	it("refuses unknown targets", () => {
		expect(() => selectTargets("vue,lit")).toThrow(/unknown target\(s\): lit/);
	});
});

describe("projects", () => {
	it("runs spec files in parallel in Chromium only (ADR-0081)", () => {
		expect(fileParallelism({})).toBe(true);
		expect(fileParallelism({ browser: "chromium" })).toBe(true);
		expect(fileParallelism({ browser: "firefox" })).toBe(false);
		expect(fileParallelism({ browser: "webkit" })).toBe(false);
	});

	it("shares each page among spec files, but in Vue's browser project, with the reason (ADR-0092)", () => {
		const targets = selectTargets(undefined);
		expect(targets.filter((target) => isolatesFiles("browser", target))).toEqual(["vue"]);
		expect(FRESH_PAGE_PER_FILE.vue).toMatch(/post-flush queue/);
	});

	it("shares each page among spec files in every hydrate project (ADR-0106)", () => {
		const targets = selectTargets(undefined);
		expect(targets).toHaveLength(8);
		for (const target of targets) {
			expect(isolatesFiles("hydrate", target)).toBe(false);
		}
	});

	it("names, for Vue alone, the case that leaves a page unusable, with the reason (ADR-0106)", () => {
		expect(Object.keys(LEAVES_PAGE_UNUSABLE)).toEqual(["vue"]);
		expect(LEAVES_PAGE_UNUSABLE.vue).toEqual({
			case: "sourcemaps/mounted-throws",
			reason: expect.stringMatching(/post-flush queue/),
		});
		const corpus = listCases();
		for (const entry of Object.values(LEAVES_PAGE_UNUSABLE)) {
			expect(corpus.find((info) => info.id === entry.case)?.spec).toBeDefined();
		}
	});

	it("names one compile and one harness project, and four projects per target", () => {
		expect(projectNames(["react", "vue"])).toEqual([
			"compile",
			"harness",
			"toolchain:react",
			"toolchain:vue",
			"ssr:react",
			"ssr:vue",
			"browser:react",
			"browser:vue",
			"hydrate:react",
			"hydrate:vue",
		]);
	});

	it("reads --project patterns from a command line, in every spelling Vitest accepts", () => {
		expect(
			projectPatterns([
				"vitest",
				"run",
				"--project",
				"ssr:*",
				"--project=compile",
				"-p",
				"browser:vue",
				"-p=toolchain:*",
				"--passWithNoTests",
			]),
		).toEqual(["ssr:*", "compile", "browser:vue", "toolchain:*"]);
	});

	it("selects projects as Vitest does: wildcards, negations, any letter case", () => {
		expect(isSelected("ssr:vue", undefined)).toBe(true);
		expect(isSelected("ssr:vue", ["ssr:*"])).toBe(true);
		expect(isSelected("browser:vue", ["ssr:*"])).toBe(false);
		expect(isSelected("browser:vue", ["!browser:react"])).toBe(true);
		expect(isSelected("browser:react", ["browser:*", "!browser:react"])).toBe(false);
		expect(isSelected("browser:vue", ["Browser:Vue"])).toBe(true);
		expect(isSelected("browser:react", ["!BROWSER:*"])).toBe(false);
		expect(isSelected("ssr:vue", ["ssr.vue"])).toBe(false);
	});
});

describe("the bench project", () => {
	const names = (projectFilter?: Array<string>) =>
		harnessProjects({ harness, mode, targets: ["vue"], projectFilter })
			.filter((project) => typeof project === "object")
			.map((project) => (project as UserWorkspaceConfig).test?.name);

	it("stays out of the default run, and of a wildcard that selects everything", () => {
		expect(names()).toEqual(["compile", "harness", "toolchain:vue"]);
		expect(names(["*"])).toEqual(["compile", "harness", "toolchain:vue"]);
		expect(names(["compile"])).toEqual(["compile", "harness", "toolchain:vue"]);
		expect(projectNames(["vue"])).not.toContain(BENCH_PROJECT);
	});

	it("runs when a run names it", () => {
		expect(names(["bench"])).toEqual(["compile", "harness", "bench", "toolchain:vue"]);
		expect(names(projectPatterns(["vitest", "run", "--project=bench"]))).toContain("bench");
	});

	it("is what CI's parity job adds to the default run", () => {
		expect(parityProjects(["vue"])).toEqual([...projectNames(["vue"]), "bench"]);
	});
});

describe("projectTest", () => {
	const owned = {
		name: "browser:vue",
		include: ["cases/**/*.test.ts"],
		setupFiles: ["/setup.ts"],
	};

	it("keeps the toolchain's own options over the harness's defaults", () => {
		const test = projectTest(
			"vue",
			{ pool: "threads", setupFiles: "/framework.ts", server: { deps: { inline: ["vue"] } } },
			{ pool: "forks", testTimeout: 60_000 },
			owned,
		);
		expect(test).toEqual({
			...owned,
			pool: "threads",
			testTimeout: 60_000,
			server: { deps: { inline: ["vue"] } },
			// The harness's setup (determinism, the console capture) runs first.
			setupFiles: ["/setup.ts", "/framework.ts"],
			fsModuleCache: false,
		});
	});

	it("refuses a toolchain option that the harness owns, rather than dropping it", () => {
		expect(() => projectTest("vue", { include: ["src/**"], name: "mine" }, {}, owned)).toThrow(
			"The vue toolchain's Vite configuration sets test.include, test.name, which the harness owns in its projects.",
		);
		expect(() => projectTest("vue", { fsModuleCache: true }, {}, owned)).toThrow(
			"The vue toolchain's Vite configuration sets test.fsModuleCache, which the harness owns in its projects.",
		);
	});
});

describe("Vitest's module cache", () => {
	// A run must compile each case again: the cache's key leaves out the compiler's sources and
	// UF_CANARY, so a canary run judged the modules the previous canary corrupted.
	it("is off in every project, the toolchain's, the unavailable and the unselected ones too", async () => {
		const projects = [
			...harnessProjects({ harness, mode, targets: ["vue", "missing"] }),
			...harnessProjects({ harness, mode, targets: ["vue"], projectFilter: ["compile"] }),
		];
		const tests = await Promise.all(
			projects.map(async (project) =>
				typeof project === "function"
					? (await (project as () => Promise<UserWorkspaceConfig>)()).test
					: (project as UserWorkspaceConfig).test,
			),
		);
		expect(tests.length).toBeGreaterThan(10);
		expect(tests.filter((test) => test?.fsModuleCache !== false).map((test) => test?.name)).toEqual(
			[],
		);
	});
});

describe("project factories", () => {
	it("turn a project whose toolchain cannot load into one that fails every case, with the reason", async () => {
		const [, , , ssr, browser] = harnessProjects({ harness, mode, targets: ["missing"] });
		for (const [factory, layers] of [
			[ssr, ["L6", "L13"]],
			[browser, ["L7", "L8", "L9", "L10", "L11", "L13", "L14"]],
		] as const) {
			const project = await (factory as () => Promise<UserWorkspaceConfig>)();
			expect(project.test?.include).toEqual(["harness/unavailable.test.ts"]);
			const provided = project.test?.provide as
				| { ufUnavailable: { layers: Array<string>; message: string } }
				| undefined;
			const unavailable = provided?.ufUnavailable;
			if (!unavailable) {
				throw new Error("The project provides no ufUnavailable.");
			}
			expect(unavailable.layers).toEqual(layers);
			expect(unavailable.message).toMatch(
				/^The missing toolchain \(@unframework\.dev\/target-missing\/toolchain\) could not be loaded\.\ncaused by: /,
			);
		}
	});

	it("load no toolchain for a project that --project does not select", async () => {
		const [, , , ssr] = harnessProjects({
			harness,
			mode,
			targets: ["missing"],
			projectFilter: ["compile"],
		});
		const project = await (ssr as () => Promise<UserWorkspaceConfig>)();
		expect(project.test).toMatchObject({ name: "ssr:missing", include: [] });
	});
});

/** The browser instances of Vue's browser project, in the engine a mode names. */
async function instances(browser?: "firefox" | "webkit") {
	const [, , , , project] = harnessProjects({
		harness,
		mode: browser ? { ...mode, pixels: "live", browser } : mode,
		targets: ["vue"],
	});
	return (await (project as () => Promise<UserWorkspaceConfig>)()).test?.browser?.instances;
}

describe("browser projects", () => {
	it("serve stand-ins for the cases their target has no output for, before the styling engines' plugins and the unplugin", async () => {
		const [, , , , browser] = harnessProjects({ harness, mode, targets: ["qwik"] });
		const project = await (browser as () => Promise<UserWorkspaceConfig>)();
		expect(project.test?.include).toEqual(["cases/**/*.test.ts"]);
		const provided = project.test?.provide;
		expect(provided?.ufNoOutput).toEqual(noOutputCases(listCases(harness.casesDir), "qwik"));
		const names = (project.plugins ?? [])
			.flat()
			.map((plugin) => (plugin as { name?: string }).name);
		expect(names.slice(0, 5)).toEqual([
			"uf-harness:no-output",
			"uf-harness:no-error-broadcast",
			"styleframe",
			"fixture-engine",
			"unframework",
		]);
	});

	it("launch the engine the mode names, Chromium by default (ADR-0066)", async () => {
		expect(await instances()).toEqual([{ browser: "chromium", name: "browser:vue" }]);
		expect(await instances("firefox")).toEqual([{ browser: "firefox", name: "browser:vue" }]);
		expect(await instances("webkit")).toEqual([{ browser: "webkit", name: "browser:vue" }]);
	});

	it("send no compile error to the pages, whose overlay would cover every later spec", () => {
		const sent: Array<Array<unknown>> = [];
		const hot = { send: (...args: Array<unknown>) => void sent.push(args) };
		const server = { environments: { client: { hot } } };
		const plugin = noErrorBroadcast();
		(plugin.configureServer as (server: unknown) => void)(server);
		hot.send({ type: "error", err: { message: "error[UF4001]" } });
		hot.send({ type: "full-reload", path: "*" });
		hot.send("vitest:custom", { data: 1 });
		expect(sent).toEqual([[{ type: "full-reload", path: "*" }], ["vitest:custom", { data: 1 }]]);
	});
});

describe("a case's own reference outside UF_TARGETS (ADR-0057)", () => {
	const configs = caseConfigs(listCases(harness.casesDir));

	it("adds the reference a case names where the run's targets leave it out", () => {
		expect(referencesOnly(configs, ["vue"])).toEqual({ react: ["semantics/listbox"] });
		expect(referencesOnly(configs, ["vue", "svelte"])).toEqual({ react: ["semantics/listbox"] });
		expect(referencesOnly(configs, ["react", "vue"])).toEqual({});
	});

	it("runs its ssr and browser projects alone, on those cases", async () => {
		const only = { react: ["semantics/listbox"] };
		const projects = harnessProjects({ harness, mode, targets: ["vue"], referencesOnly: only });
		// compile, harness, then vue's four (the hydrate project among them), then react's two: a
		// hydrate project compares with the expectations and writes none, so the reference needs none.
		expect(projects).toHaveLength(8);
		const [ssr, browser] = await Promise.all(
			projects.slice(6).map((project) => (project as () => Promise<UserWorkspaceConfig>)()),
		);
		expect(ssr!.test?.name).toBe("ssr:react");
		const provided = ssr!.test?.provide;
		expect(provided?.ufOnly).toEqual(["semantics/listbox"]);
		expect(browser!.test?.name).toBe("browser:react");
		expect(browser!.test?.include).toEqual(["cases/semantics/listbox/listbox.test.ts"]);
		const full = harnessProjects({ harness, mode, targets: ["react", "vue"] });
		expect(full).toHaveLength(10);
	});

	it("keeps the reference to those cases in the baseline script's pass (UF_REFERENCE_PASS)", async () => {
		const only = referencesOnly(configs, ["react", "vue"], true);
		expect(only).toEqual({ react: ["semantics/listbox"] });
		const projects = harnessProjects({
			harness,
			mode,
			targets: ["react", "vue"],
			referencesOnly: only,
		});
		expect(projects).toHaveLength(10);
		const browser = await (projects[6] as () => Promise<UserWorkspaceConfig>)();
		expect(browser.test?.name).toBe("browser:react");
		expect(browser.test?.include).toEqual(["cases/semantics/listbox/listbox.test.ts"]);
	});
});

describe("the reference's own page count (ADR-0092)", () => {
	const targets = selectTargets(undefined);
	const live = { ...mode, pixels: "live" } as const;
	const modes = { live, update: { ...live, update: true }, baseline: mode } as const;
	const filters: Record<string, Array<string> | undefined> = {
		"no filter": undefined,
		"browser:*": ["browser:*"],
		"harness and browser:vue": ["harness", "browser:vue"],
	};

	for (const [modeName, runMode] of Object.entries(modes)) {
		for (const [filterName, projectFilter] of Object.entries(filters)) {
			it(`gives every group one maxWorkers: ${modeName}, ${filterName}`, () => {
				const setup = { harness, mode: runMode, targets, projectFilter };
				const pages = referencePages(setup, 14, [], {});
				const groups = new Map<number, Set<number | undefined>>();
				for (const entry of projectEntries(setup)) {
					if (!isSelected(entry.name, projectFilter)) {
						continue;
					}
					const group = projectGroup(setup, entry.kind, entry.target);
					const workers = entry.name === "browser:vue" ? pages : undefined;
					groups.set(group, (groups.get(group) ?? new Set()).add(workers));
				}
				for (const workers of groups.values()) {
					expect(workers.size).toBe(1);
				}
				// Only a live run of the browser projects leaves the reference alone in its group.
				const alone = modeName === "live" && filterName === "browser:*";
				expect(pages).toBe(alone ? 28 : undefined);
			});
		}
	}

	it("leaves the page count to a caller's --maxWorkers, and to the engines outside Chromium", () => {
		const setup = { harness, mode: live, targets, projectFilter: ["browser:*"] };
		expect(referencePages(setup, 14, ["--maxWorkers=1"], {})).toBeUndefined();
		expect(referencePages(setup, 14, ["--maxWorkers", "1"], {})).toBeUndefined();
		expect(referencePages(setup, 14, [], { VITEST_MAX_WORKERS: "1" })).toBeUndefined();
		const firefox = { ...setup, mode: { ...live, browser: "firefox" as const } };
		expect(referencePages(firefox, 14, [], {})).toBeUndefined();
		expect(referencePages(setup, 1, [], {})).toBe(2);
		// At most the count measured best, however many CPUs the machine has.
		expect(referencePages(setup, 32, [], {})).toBe(28);
	});

	it("lists the projects harnessProjects makes, in its order", async () => {
		const only = { react: ["semantics/listbox"] };
		for (const setup of [
			{ harness, mode, targets, projectFilter: ["none"] },
			{ harness, mode, targets: ["vue"], referencesOnly: only, projectFilter: ["none", "bench"] },
		]) {
			const projects = await Promise.all(
				harnessProjects(setup).map(async (project) =>
					typeof project === "function"
						? await (project as () => Promise<UserWorkspaceConfig>)()
						: (project as UserWorkspaceConfig),
				),
			);
			expect(projects.map((project) => project.test?.name)).toEqual(
				projectEntries(setup).map((entry) => entry.name),
			);
		}
	});
});

describe("the pages of a group of page projects (ADR-0129)", () => {
	const targets = selectTargets(undefined);
	const live = { ...mode, pixels: "live" } as const;
	const modes = { live, update: { ...live, update: true }, baseline: mode } as const;
	const filters: Record<string, Array<string> | undefined> = {
		"no filter": undefined,
		"browser:*": ["browser:*"],
		"hydrate:*": ["hydrate:*"],
		"browser:* and hydrate:*": ["browser:*", "hydrate:*"],
		"harness and browser:vue": ["harness", "browser:vue"],
		"ssr:* and browser:*": ["ssr:*", "browser:*"],
	};

	/** Every selected project's `maxWorkers`, as `pageProject` sets it, by group. */
	function workersByGroup(setup: Parameters<typeof groupPages>[0], cpus: number) {
		const groups = new Map<number, Map<string, number | undefined>>();
		for (const entry of projectEntries(setup)) {
			if (!isSelected(entry.name, setup.projectFilter)) {
				continue;
			}
			const page = entry.kind === "browser" || entry.kind === "hydrate";
			const workers = page
				? ((entry.kind === "browser" && entry.target === "vue"
						? referencePages(setup, cpus, [], {})
						: undefined) ?? groupPages(setup, entry.kind, entry.target!, cpus, [], {}))
				: undefined;
			const group = projectGroup(setup, entry.kind, entry.target);
			groups.set(group, (groups.get(group) ?? new Map()).set(entry.name, workers));
		}
		return groups;
	}

	for (const [modeName, runMode] of Object.entries(modes)) {
		for (const [filterName, projectFilter] of Object.entries(filters)) {
			it(`gives every group one maxWorkers: ${modeName}, ${filterName}`, () => {
				for (const workers of workersByGroup(
					{ harness, mode: runMode, targets, projectFilter },
					14,
				).values()) {
					expect(new Set(workers.values()).size).toBe(1);
				}
			});
		}
	}

	it("gives each project of a canary run the pages Vitest 5.0 gave it alone", () => {
		// CI's baseline mode, on its 4 vCPUs: every browser project in group 0, with 3 pages each.
		const setup = { harness, mode, targets, projectFilter: ["browser:*"] };
		const browsers = targets.map((target) => groupPages(setup, "browser", target, 4, [], {}));
		expect(browsers).toEqual(targets.map(() => targets.length * 3));
		const hydrate = { ...setup, projectFilter: ["hydrate:*"] };
		expect(groupPages(hydrate, "hydrate", "react", 4, [], {})).toBe(targets.length * 3);
		// At most the pages measured best in all, however many CPUs the machine has.
		expect(groupPages(setup, "browser", "react", 32, [], {})).toBe(MAX_REFERENCE_PAGES);
		expect(
			groupPages({ ...setup, targets: ["react", "vue"] }, "browser", "react", 32, [], {}),
		).toBe(2 * MAX_PAGES_PER_PROJECT);
		expect(groupPages(setup, "browser", "react", 1, [], {})).toBe(targets.length);
	});

	it("sizes a local live run's followers and hydrate projects together", () => {
		const setup = { harness, mode: live, targets, projectFilter: undefined };
		const groups = workersByGroup(setup, 14);
		const sized = [...groups.values()].filter((workers) =>
			[...workers.values()].some((count) => count !== undefined),
		);
		// The reference alone keeps its own count (ADR-0092), and each group of page projects is sized.
		expect(sized.length).toBeGreaterThan(0);
		for (const workers of sized) {
			const counts = new Set(workers.values());
			expect(counts).toEqual(new Set([Math.min(MAX_REFERENCE_PAGES, workers.size * 12)]));
			expect([...workers.keys()].every((name) => /^(browser|hydrate):/.test(name))).toBe(true);
		}
	});

	it("keeps Vitest's default in a group with a node project, and for a page project alone", () => {
		const full = { harness, mode, targets, projectFilter: undefined };
		expect(groupPages(full, "browser", "react", 14, [], {})).toBeUndefined();
		const mixed = { ...full, projectFilter: ["ssr:*", "browser:*"] };
		expect(groupPages(mixed, "browser", "react", 14, [], {})).toBeUndefined();
		const alone = { ...full, projectFilter: ["browser:react"] };
		expect(groupPages(alone, "browser", "react", 14, [], {})).toBeUndefined();
		// The reference alone in its group: its own count, not this one.
		const reference = { ...full, mode: live, projectFilter: ["browser:*"] };
		expect(groupPages(reference, "browser", "vue", 14, [], {})).toBeUndefined();
	});

	it("leaves the page count to a caller's --maxWorkers, and to the engines outside Chromium", () => {
		const setup = { harness, mode, targets, projectFilter: ["browser:*"] };
		expect(groupPages(setup, "browser", "react", 14, ["--maxWorkers=1"], {})).toBeUndefined();
		expect(groupPages(setup, "browser", "react", 14, ["--maxWorkers", "1"], {})).toBeUndefined();
		expect(
			groupPages(setup, "browser", "react", 14, [], { VITEST_MAX_WORKERS: "1" }),
		).toBeUndefined();
		const firefox = { ...setup, mode: { ...live, browser: "firefox" as const } };
		expect(groupPages(firefox, "browser", "react", 14, [], {})).toBeUndefined();
	});

	it("gives a page project whose toolchain cannot load its group's count", async () => {
		const setup = { harness, mode, targets: ["vue", "missing"], projectFilter: ["browser:*"] };
		// compile, harness, then each kind once per target: toolchain, ssr, browser.
		const [, , , , , , vue, missing] = harnessProjects(setup);
		const counts = await Promise.all(
			[vue, missing].map(
				async (project) => (await (project as () => Promise<UserWorkspaceConfig>)()).test,
			),
		);
		expect(counts.map((test) => test?.include)).toEqual([
			["cases/**/*.test.ts"],
			["harness/unavailable.test.ts"],
		]);
		expect(counts.map((test) => test?.maxWorkers)).toEqual([
			groupPages(setup, "browser", "vue", availableParallelism()),
			groupPages(setup, "browser", "vue", availableParallelism()),
		]);
		expect(counts[0]?.maxWorkers).toBeGreaterThan(0);
	});
});
