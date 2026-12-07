// L15, budgets (plan §7.2, ADR-0078). It measures what a case costs and compares it with
// `budgets.json`, a generated file:
//
//   pnpm --filter @unframework.dev/integration budgets   the `bench` project, then its summary
//   pnpm test:budgets:update                         measures, and writes `budgets.json`
//   pnpm test:budgets:update -- --missing            measures only the cases with no budget
//   pnpm test:budgets:update -- --case <id>          measures only that case; repeatable
//
// A partial update writes only its cases' entries and leaves every other entry byte for byte.
//
// A compile's time is a ratio with `basics/hello` on the same machine, since an absolute time
// would measure the runner as much as the compiler. Each of a case's compiles is paired with a
// `basics/hello` compile run just before it, so both see the same core and the same load
// (ADR-0133). A size is each target's framework compile,
// bundled and minified with what its consumer already has left external.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";

import type { Toolchain, ToolchainFile } from "@unframework.dev/codegen";
import { compile, TARGET_NAMES } from "@unframework.dev/compiler";
import type { CompilerPlugin, TargetName } from "@unframework.dev/compiler";
import { rolldown } from "rolldown";
import type { Plugin } from "rolldown";

import { errorState, listCases } from "../harness/cases.ts";
import type { CaseInfo } from "../harness/cases.ts";
import { ENGINE_DECLARATIONS } from "../harness/engines.ts";
import { committedOutputFiles } from "../harness/output-files.ts";
import { ROOT, toolchainDir } from "../harness/paths.ts";
import { caseOracle, caseResolver } from "../harness/sources.ts";
import { loadToolchain, selectTargets } from "../harness/targets.ts";
import { runSummary } from "./summary.ts";
import { isCI, runVitest } from "./vitest.ts";

/** The generated file of budgets. */
export const BUDGETS_FILE: string = join(ROOT, "budgets.json");

/** The case every compile time is a ratio of. */
export const CALIBRATION = "basics/hello";

/** A size fails above its budget plus this much. */
export const SIZE_MARGIN = 0.05;

/** A compile time fails above its budget times this: the runners are noisy. */
export const TIME_MARGIN = 2;

const ITERATIONS = 20;
const WARMUP_ITERATIONS = 5;

/** A target's output size, in bytes. */
export interface OutputSize {
	raw: number;
	gzip: number;
}

/** What a case costs. */
export interface CaseCost {
	/** Its compile on all seven targets, as a ratio of {@link CALIBRATION}'s. */
	time: number;
	/** Its size on each target it has output for. */
	sizes: Partial<Record<TargetName, OutputSize>>;
}

/** The contents of `budgets.json`. */
export interface Budgets {
	cases: Record<string, CaseCost>;
}

/** The budgets on disk. A missing file fails each cell that reads it, with what to run. */
export function readBudgets(file: string = BUDGETS_FILE): Budgets {
	try {
		return JSON.parse(readFileSync(file, "utf8")) as Budgets;
	} catch (cause) {
		throw new Error(`${file} cannot be read. Run \`pnpm test:budgets:update\` to write it.`, {
			cause,
		});
	}
}

/** Every way a compile time and a target's size break their budgets. */
export function budgetProblems(
	budget: CaseCost | undefined,
	target: TargetName,
	time: number,
	size: OutputSize,
): Array<string> {
	const limit = budget?.sizes[target];
	if (!budget || !limit) {
		return ["No budget for this cell. Run `pnpm test:budgets:update -- --missing`."];
	}
	const update = "Run `pnpm test:budgets:update` if the change is intended.";
	const problems: Array<string> = [];
	if (time > budget.time * TIME_MARGIN) {
		problems.push(
			`compile time ${time.toFixed(2)} × ${CALIBRATION} is above ${TIME_MARGIN} × its budget of ${budget.time}. ${update}`,
		);
	}
	for (const kind of ["raw", "gzip"] as const) {
		if (size[kind] > limit[kind] * (1 + SIZE_MARGIN)) {
			problems.push(
				`${kind} size ${size[kind]} B is above its budget of ${limit[kind]} B plus ${SIZE_MARGIN * 100}%. ${update}`,
			);
		}
	}
	return problems;
}

/**
 * What `budgets.json` holds that no cell reads: a case the corpus has left or that has output on
 * no target, and a target of a case that has no output there.
 */
export function staleBudgets(budgets: Budgets, cases: ReadonlyArray<CaseInfo>): Array<string> {
	const known = new Map(cases.map((info) => [info.id, info]));
	return Object.entries(budgets.cases).flatMap(([id, budget]) => {
		const info = known.get(id);
		if (!info) {
			return [id];
		}
		return Object.keys(budget.sizes)
			.filter((target) => errorState(info, target) !== false)
			.map((target) => `${id} › ${target}`);
	});
}

/** The cases a budget can judge: a case with output on no target has no cell to fail. */
export function budgetedCases(cases: ReadonlyArray<CaseInfo>): Array<CaseInfo> {
	return cases.filter((info) => TARGET_NAMES.some((target) => errorState(info, target) === false));
}

/**
 * The budgeted cases with no entry in `budgets`, or with a target they have output for and no
 * size: what `--missing` measures.
 */
export function missingBudgets(budgets: Budgets, cases: ReadonlyArray<CaseInfo>): Array<CaseInfo> {
	return budgetedCases(cases).filter((info) => {
		const budget = budgets.cases[info.id];
		return (
			!budget ||
			TARGET_NAMES.some((target) => errorState(info, target) === false && !budget.sizes[target])
		);
	});
}

/**
 * The cases `--case` names, once each. An id the corpus doesn't hold, or a case with output on no
 * target, throws before anything is measured.
 */
export function namedCases(
	ids: ReadonlyArray<string>,
	cases: ReadonlyArray<CaseInfo>,
): Array<CaseInfo> {
	const known = new Map(cases.map((info) => [info.id, info]));
	return [...new Set(ids)].map((id) => {
		const info = known.get(id);
		if (!info) {
			throw new Error(`\`--case ${id}\` names no case of the corpus.`);
		}
		if (!budgetedCases([info]).length) {
			throw new Error(`\`--case ${id}\` has output on no target, so it has no budget.`);
		}
		return info;
	});
}

/**
 * `budgets` with each of `measured`'s entries in place of its own, and every other entry as it
 * was. A new case goes before the first entry that comes after it in `order`, the corpus's, so
 * the file keeps the order a full update writes.
 */
export function mergeBudgets(
	budgets: Budgets,
	measured: Budgets["cases"],
	order: ReadonlyArray<string>,
): Budgets {
	const rank = new Map(order.map((id, index) => [id, index]));
	const ids = Object.keys(budgets.cases);
	for (const id of Object.keys(measured)) {
		if (Object.hasOwn(budgets.cases, id)) {
			continue;
		}
		const own = rank.get(id) ?? Infinity;
		const after = ids.findIndex((other) => (rank.get(other) ?? -1) > own);
		ids.splice(after === -1 ? ids.length : after, 0, id);
	}
	return {
		cases: Object.fromEntries(
			ids.map((id) => [id, Object.hasOwn(measured, id) ? measured[id]! : budgets.cases[id]!]),
		),
	};
}

/** One timed iteration of a case: a {@link CALIBRATION} compile, then the case's, back to back. */
export interface TimedPair {
	calibration: number;
	time: number;
}

/**
 * A case's ratio from its timed pairs: the median of each pair's time over its calibration. A pair
 * runs within milliseconds on one core, so a machine that slows down slows both alike, and the
 * median leaves out the pair that straddled a change of core (ADR-0133).
 */
export function pairedRatio(pairs: ReadonlyArray<TimedPair>): number {
	if (!pairs.length) {
		throw new Error("A ratio needs at least one timed pair, and there are no timed pairs.");
	}
	const ratios = pairs.map((pair) => pair.time / pair.calibration).toSorted((a, b) => a - b);
	const middle = ratios.length >> 1;
	return ratios.length % 2 ? ratios[middle]! : (ratios[middle - 1]! + ratios[middle]!) / 2;
}

/**
 * Each case's compile time as a ratio of {@link CALIBRATION}'s: every source of the case, to all
 * seven targets with formatting. Each iteration compiles the calibration case, then the case, and
 * the ratio is the {@link pairedRatio} of {@link ITERATIONS} pairs after a warm-up. A divisor taken
 * across the whole run would read a case measured while the machine was slow up to 3 × too high
 * (ADR-0133).
 */
export async function measureTimes(
	cases: ReadonlyArray<CaseInfo>,
	casesDir: string,
	plugins: () => ReadonlyArray<CompilerPlugin> = () => [],
): Promise<Map<string, number>> {
	const calibration = cases.find((info) => info.id === CALIBRATION);
	if (!calibration) {
		throw new Error(`The corpus has no ${CALIBRATION}, which every time divides.`);
	}
	const compileCalibration = compileCase(calibration, casesDir, plugins);
	const times = new Map([[CALIBRATION, 1]]);
	for (const info of cases) {
		if (info === calibration) {
			continue;
		}
		const compileMeasured = compileCase(info, casesDir, plugins);
		const pairs: Array<TimedPair> = [];
		for (let iteration = 0; iteration < WARMUP_ITERATIONS + ITERATIONS; iteration++) {
			const pair = {
				calibration: await timed(compileCalibration),
				time: await timed(compileMeasured),
			};
			if (iteration >= WARMUP_ITERATIONS) {
				pairs.push(pair);
			}
		}
		times.set(info.id, pairedRatio(pairs));
	}
	return times;
}

/** The {@link cpuTime} one run of a compile takes. */
async function timed(run: () => Promise<void>): Promise<number> {
	const start = cpuTime();
	await run();
	return cpuTime() - start;
}

/**
 * This thread's CPU time, in milliseconds. The clock on the wall would charge a compile for
 * whatever else the machine runs: on a loaded machine, two runs' ratios differed tenfold. The
 * process's CPU time would charge it for V8's background GC and JIT, which land on whichever
 * case is running: `types/imported-interface` measured 2 to 5.4 × `basics/hello` from run to run.
 * oxfmt formats on a native thread, so this clock counts almost none of it (ADR-0078).
 */
export function cpuTime(): number {
	const { user, system } = process.threadCpuUsage();
	return (user + system) / 1000;
}

/** One compile of every source of a case, to all seven targets with formatting. */
function compileCase(
	info: CaseInfo,
	casesDir: string,
	plugins: () => ReadonlyArray<CompilerPlugin>,
): () => Promise<void> {
	const sources = info.sources.map((source) => ({
		source,
		text: readFileSync(source.source, "utf8"),
	}));
	return async () => {
		for (const { source, text } of sources) {
			const typeOracle = caseOracle(info, casesDir, { filename: source.filename, text });
			try {
				await compile(text, {
					filename: source.filename,
					targets: TARGET_NAMES,
					plugins: plugins(),
					resolve: caseResolver(info, casesDir, typeOracle),
					typeOracle,
				});
			} finally {
				await typeOracle.dispose();
			}
		}
	};
}

/**
 * A target's size for a case's output files: its framework's compile, then a minified rolldown
 * bundle of every file, with the framework, each stylesheet and each `passThrough` import left
 * external. A size doesn't depend on where the checkout lives, so it holds on any machine.
 */
export async function measureSize(
	toolchain: Toolchain,
	target: string,
	files: ReadonlyArray<string>,
): Promise<OutputSize> {
	if (!files.length) {
		throw new Error(`There's no ${target} output to measure. Run \`pnpm test:update\`.`);
	}
	const contents: Array<ToolchainFile> = files.map((path) => ({
		path,
		contents: readFileSync(path, "utf8"),
	}));
	const emitted = await toolchain.frameworkEmit(contents, {
		toolchainDir: toolchainDir(target),
		root: ROOT,
		declarations: ENGINE_DECLARATIONS,
	});
	return bundleSize(files.map((path) => emitted.get(path) ?? []));
}

/** A shared helper module's path (ADR-0121), which no case's bundle takes as an entry. */
const HELPER_MODULE = /(?:^|\/)_unframework\/[^/]+$/;

/** The path a module is found by, with no script extension: imports name either kind. */
const moduleKey = (path: string) => path.replace(/\.[cm]?[jt]sx?$/, "");

/**
 * What the bundle of some modules weighs: each list's first module is an entry, but for a shared
 * helper module in `_unframework/` (ADR-0121), which only the modules that import it reach, as
 * in an app: inlined where one entry imports it, and a shared chunk where several do. Every
 * import outside the lists is external. A relative import of nothing in the lists, but for a
 * stylesheet, rejects: the bundle would be missing what the module needs.
 */
export async function bundleSize(
	lists: ReadonlyArray<ReadonlyArray<ToolchainFile>>,
): Promise<OutputSize> {
	const modules = new Map(lists.flat().map((module) => [moduleKey(module.path), module] as const));
	const memory: Plugin = {
		name: "uf-budgets:memory",
		resolveId(source, importer) {
			if (!importer && modules.has(moduleKey(source))) {
				return moduleKey(source);
			}
			if (!/^\.\.?\//.test(source) || /\.css(?:\?|$)/.test(source)) {
				return { id: source, external: true };
			}
			const key = moduleKey(posix.join(dirname(importer ?? ""), source));
			if (modules.has(key)) {
				return key;
			}
			throw new Error(`${importer ?? ""} imports ${source}, which no module of the case provides.`);
		},
		load(id) {
			const module = modules.get(id);
			if (!module) {
				return undefined;
			}
			const moduleType = /\.[jt]sx$/.test(module.path) ? "tsx" : "ts";
			return { code: module.contents, moduleType };
		},
	};
	const bundle = await rolldown({
		input: lists.flatMap((list) =>
			list[0] && !HELPER_MODULE.test(list[0].path) ? [list[0].path] : [],
		),
		plugins: [memory],
		logLevel: "silent",
		tsconfig: false,
		transform: {
			jsx: { runtime: "automatic" },
			// What a production build of the frameworks replaces, whose branches then drop out.
			define: { "process.env.NODE_ENV": '"production"', ngDevMode: "false" },
		},
	});
	try {
		const { output } = await bundle.generate({ format: "es", minify: true });
		const chunks = output.flatMap((file) => (file.type === "chunk" ? [file.code] : []));
		return {
			raw: chunks.reduce((sum, code) => sum + Buffer.byteLength(code), 0),
			gzip: chunks.reduce((sum, code) => sum + gzipSync(code, { level: 9 }).length, 0),
		};
	} finally {
		await bundle.close();
	}
}

/**
 * Each case's budget: its time, paired with a {@link CALIBRATION} compile as in a full run
 * (ADR-0133), and its size on each target it has output for.
 */
async function measureBudgets(
	cases: ReadonlyArray<CaseInfo>,
	calibration: CaseInfo,
): Promise<Budgets["cases"]> {
	const times = await measureTimes(
		[calibration, ...cases.filter((info) => info !== calibration)],
		join(ROOT, "cases"),
	);
	const budgets: Budgets["cases"] = {};
	for (const info of cases) {
		// Two decimals, rounded up: more would only record the noise.
		const time = Math.ceil(times.get(info.id)! * 100) / 100;
		budgets[info.id] = { time, sizes: {} };
	}
	for (const target of TARGET_NAMES) {
		const toolchain = await loadToolchain(target);
		for (const info of cases) {
			if (errorState(info, target) !== false) {
				continue;
			}
			const files = committedOutputFiles(info, target);
			budgets[info.id]!.sizes[target] = await measureSize(toolchain, target, files);
		}
	}
	return budgets;
}

/** Which cases a partial update measures: `--case`'s, and with `--missing` each with no budget. */
export interface PartialUpdate {
	cases: ReadonlyArray<string>;
	missing: boolean;
}

/** What a partial update measures, and the budgets it writes over. */
interface Selection {
	recorded: Budgets;
	cases: ReadonlyArray<CaseInfo>;
	missing: ReadonlyArray<CaseInfo>;
}

/** The cases a partial update measures, in the corpus's order. Throws on a bad `--case`. */
function select(partial: PartialUpdate, corpus: ReadonlyArray<CaseInfo>): Selection {
	const recorded = readBudgets();
	const named = namedCases(partial.cases, corpus);
	const missing = partial.missing ? missingBudgets(recorded, corpus) : [];
	const cases = budgetedCases(corpus).filter(
		(info) => named.includes(info) || missing.includes(info),
	);
	return { recorded, cases, missing };
}

/**
 * Measures every cell and writes `budgets.json`: the baseline, which the margins sit on. A partial
 * update measures only its cases, and writes their entries over the recorded ones.
 */
async function update(
	corpus: ReadonlyArray<CaseInfo>,
	selection: Selection | undefined,
): Promise<void> {
	const budgeted = budgetedCases(corpus);
	const calibration = corpus.find((info) => info.id === CALIBRATION);
	if (!calibration) {
		throw new Error(`The corpus has no ${CALIBRATION}, which every time divides.`);
	}
	if (!selection) {
		writeBudgets({ cases: await measureBudgets(budgeted, calibration) });
		process.stdout.write(`[uf:budgets] ${budgeted.length} case(s) measured → ${BUDGETS_FILE}\n`);
		return;
	}
	const { recorded, cases, missing } = selection;
	if (!cases.length) {
		process.stdout.write("[uf:budgets] Every budgeted case has its budgets: nothing to write.\n");
		return;
	}
	const budgets = mergeBudgets(
		recorded,
		await measureBudgets(cases, calibration),
		corpus.map((info) => info.id),
	);
	writeBudgets(budgets);
	const ids = (list: ReadonlyArray<CaseInfo>) => list.map((info) => info.id).join(", ");
	process.stdout.write(`[uf:budgets] Measured ${ids(cases)} → ${BUDGETS_FILE}\n`);
	if (missing.length) {
		process.stdout.write(`[uf:budgets] Added the missing budgets of ${ids(missing)}.\n`);
	}
	const stale = staleBudgets(budgets, budgeted);
	const dropped = staleBudgets(recorded, budgeted).filter((entry) => !stale.includes(entry));
	if (dropped.length) {
		process.stdout.write(`[uf:budgets] Dropped the stale budgets of ${dropped.join(", ")}.\n`);
	}
	if (stale.length) {
		process.stdout.write(
			`[uf:budgets] Stale budgets left: ${stale.join(", ")}. A plain \`pnpm test:budgets:update\` drops them.\n`,
		);
	}
}

function writeBudgets(budgets: Budgets): void {
	writeFileSync(BUDGETS_FILE, `${JSON.stringify(budgets, null, 2)}\n`);
}

/** The partial update the flags ask for, if any. pnpm may pass on the `--` before them. */
export function parseUpdateArgs(argv: ReadonlyArray<string>): PartialUpdate | undefined {
	const { values } = parseArgs({
		args: argv.filter((arg) => arg !== "--"),
		options: {
			update: { type: "boolean" },
			case: { type: "string", multiple: true },
			missing: { type: "boolean" },
		},
	});
	const cases = values.case ?? [];
	return cases.length || values.missing ? { cases, missing: values.missing ?? false } : undefined;
}

async function main(): Promise<number> {
	if (!process.argv.includes("--update")) {
		const started = new Date();
		const { status } = runVitest(["--project", "bench"], process.env);
		const summary = runSummary(process.env, { since: started, requireComplete: false });
		return status || summary;
	}
	if (isCI(process.env) || process.env.UF_CANARY) {
		console.error("[uf] `pnpm test:budgets:update` refuses to run in CI or under a canary.");
		return 1;
	}
	if (selectTargets(process.env.UF_TARGETS).length !== TARGET_NAMES.length) {
		console.error("[uf] `pnpm test:budgets:update` measures every target: unset UF_TARGETS.");
		return 1;
	}
	const corpus = listCases();
	let selection: Selection | undefined;
	try {
		const partial = parseUpdateArgs(process.argv.slice(2));
		selection = partial && select(partial, corpus);
	} catch (error) {
		console.error(`[uf] \`pnpm test:budgets:update\`: ${(error as Error).message}`);
		return 1;
	}
	await update(corpus, selection);
	return 0;
}

if (import.meta.main) {
	process.exitCode = await main();
}
