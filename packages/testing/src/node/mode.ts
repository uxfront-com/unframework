// The run's mode (ADR-0019, ADR-0029), resolved once at config time from the environment, and
// the project ordering it needs. Every refusal throws while the config loads, before anything
// runs or writes.
import { existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import { BROWSER_ENGINES, FRAME_MODES } from "../harness.ts";
import type {
	BrowserEngine,
	CaseConfig,
	FrameMode,
	HarnessContext,
	PixelMode,
} from "../harness.ts";
import { BROWSER_LAYERS } from "../layers.ts";
import type { QuarantineEntry } from "../layers.ts";

/**
 * The image and platform the committed Linux baselines (`*-chromium-linux.png`, geometry) come
 * from: CI's browser jobs run in it, and `pnpm test:baselines` exports it as
 * `UF_BASELINE_ENVIRONMENT`. Only a run in it writes them. The image follows the playwright
 * version of the catalog, which ships its browsers.
 */
export const BASELINE_ENVIRONMENT = "mcr.microsoft.com/playwright:v1.65.1-noble linux/amd64";

/** How this run treats artefacts. */
export interface HarnessMode {
	/** `UF_UPDATE=1`: owners and the reference write. */
	update: boolean;
	/**
	 * `baseline` in CI and in the baseline environment, `live` elsewhere; `UF_PIXELS` overrides.
	 * Another host's Chromium and system libraries render differently from the image's, so a
	 * plain Linux host compares live too.
	 */
	pixels: PixelMode;
	/** `UF_CANARY=<id>`: the canary compiler plugin to install. */
	canary: string | null;
	/** `CI` is set: check mode only, against committed baselines. */
	ci: boolean;
	/**
	 * `UF_BASELINE_ENVIRONMENT`: the image and platform the run says it is in, if any. Only
	 * {@link BASELINE_ENVIRONMENT} may write the committed visual baselines.
	 */
	baselineEnvironment?: string | null;
	/** `UF_BROWSER`: the engine the browser projects run in; Chromium when absent. */
	browser?: BrowserEngine;
	/** `UF_FRAMES`: how the browser pages run their animation frames; the clock when absent (ADR-0159). */
	frames?: FrameMode;
}

/** What {@link resolveHarnessMode} reads. */
export interface ModeInput {
	env: Readonly<Record<string, string | undefined>>;
	platform: NodeJS.Platform;
	/** The CPU architecture, `process.arch` by default: the baseline environment is x64. */
	arch?: NodeJS.Architecture;
	argv: ReadonlyArray<string>;
	/**
	 * The run has no committed visual baselines (the testing package's own fixture, whose one
	 * target is its own reference): pixels are always live, in CI too, and `UF_PIXELS` is refused.
	 * It runs in Chromium alone, so another `UF_BROWSER` is refused too.
	 */
	liveOnly?: boolean;
	/**
	 * A project's own tests (`defineTestConfig`, ADR-0086), not the corpus. Pixels compare as the
	 * project chose, live by default, in CI too: a project has no committed baselines unless it
	 * opts into them with `baseline`, and then only {@link BASELINE_ENVIRONMENT} writes them.
	 * `UF_PIXELS` still overrides.
	 */
	project?: { pixels: PixelMode };
}

/** Resolves the run's mode, refusing combinations that would write the wrong thing. */
export function resolveHarnessMode(input: ModeInput): HarnessMode {
	const { env } = input;
	const ci = isCI(env);
	if (input.argv.some((arg) => arg === "-u" || arg === "--update" || arg.startsWith("--update="))) {
		throw new Error(
			`[uf] Vitest's -u does not update the harness's artefacts, and would let every project write the shared ones. Run ${input.project ? "`unframework test --update`" : "`pnpm test:update` (UF_UPDATE=1)"} instead.`,
		);
	}
	const update = flag(env, "UF_UPDATE");
	if (update && ci) {
		throw new Error("[uf] CI never writes artefacts: refusing UF_UPDATE while CI is set.");
	}
	const canary = env.UF_CANARY?.trim() || null;
	if (canary && update) {
		throw new Error(
			`[uf] A canary run never writes artefacts: refusing UF_UPDATE with UF_CANARY=${canary}.`,
		);
	}
	const baselineEnvironment = env.UF_BASELINE_ENVIRONMENT?.trim() || null;
	const here = `${input.platform}/${input.arch ?? process.arch}`;
	if (baselineEnvironment === BASELINE_ENVIRONMENT && here !== "linux/x64") {
		throw new Error(
			`[uf] UF_BASELINE_ENVIRONMENT says ${baselineEnvironment}, but this run is on ${here}.`,
		);
	}
	const forced = env.UF_PIXELS?.trim();
	if (forced && forced !== "baseline" && forced !== "live") {
		throw new Error(`[uf] UF_PIXELS must be "baseline" or "live", not "${forced}".`);
	}
	const browser = resolveBrowser(env);
	const frames = resolveFrames(env);
	if (input.liveOnly) {
		if (forced) {
			throw new Error(
				`[uf] This run has no committed baselines: UF_PIXELS=${forced} cannot apply.`,
			);
		}
		// The testing package's own fixture launches Chromium alone: its stubs test the font audit
		// and Chromium's switches, so a harness that believed another engine would skip them.
		if (browser !== "chromium") {
			throw new Error(
				`[uf] This run has no committed baselines and runs in Chromium alone: UF_BROWSER=${browser} cannot apply.`,
			);
		}
		return { update, pixels: "live", canary, ci, baselineEnvironment, browser, frames };
	}
	if (browser !== "chromium") {
		// Every expectation, screenshot and geometry file was written by Chromium: another engine
		// neither writes them nor compares pixels with them, in CI too (the nightly ADR).
		if (update) {
			throw new Error(
				`[uf] Every committed artefact is Chromium's: refusing UF_UPDATE with UF_BROWSER=${browser}.`,
			);
		}
		if (forced === "baseline") {
			throw new Error(
				`[uf] The committed baselines are Chromium's: ${browser} compares live, with the reference's capture in the same run. Unset UF_PIXELS.`,
			);
		}
		return { update, pixels: "live", canary, ci, baselineEnvironment, browser, frames };
	}
	const pixels: PixelMode =
		(forced as PixelMode | undefined) ??
		input.project?.pixels ??
		(ci || baselineEnvironment ? "baseline" : "live");
	// The corpus has committed Linux baselines for every case, so its CI compares with them. A
	// project compares live in CI unless it chose baselines (ADR-0086).
	if (ci && pixels === "live" && !input.project) {
		throw new Error("[uf] CI compares pixels against the committed Linux baselines, never live.");
	}
	if (ci && pixels === "baseline" && input.platform !== "linux") {
		throw new Error(
			`[uf] CI compares pixels against the committed Linux baselines, so it runs on Linux, not ${input.platform}.`,
		);
	}
	if (update && pixels === "baseline" && baselineEnvironment !== BASELINE_ENVIRONMENT) {
		if (input.project) {
			// A project chose baselines in its config, so the way out is the run's, not the config's.
			throw new Error(
				`[uf] \`unframework test --update\` with \`pixels: "baseline"\` would write the committed Linux baselines, which only ${BASELINE_ENVIRONMENT} writes; this run is ${baselineEnvironment ?? `on ${here}, outside it`}. Run \`UF_PIXELS=live unframework test --update\` to update every other expectation.`,
			);
		}
		throw new Error(
			`[uf] UF_UPDATE with baseline pixels would write the committed Linux baselines, which only ${BASELINE_ENVIRONMENT} writes (\`pnpm test:baselines\`); this run is ${baselineEnvironment ?? `on ${here}, outside it`}. Unset UF_PIXELS (or set it to live) to update everything else.`,
		);
	}
	return { update, pixels, canary, ci, baselineEnvironment, browser, frames };
}

/** The engine `UF_BROWSER` names, Chromium when it is unset. */
export function resolveBrowser(env: Readonly<Record<string, string | undefined>>): BrowserEngine {
	const value = env.UF_BROWSER?.trim() || "chromium";
	const browser = BROWSER_ENGINES.find((engine) => engine === value);
	if (!browser) {
		throw new Error(`[uf] UF_BROWSER must be chromium, firefox or webkit, not "${value}".`);
	}
	return browser;
}

/** The frame mode `UF_FRAMES` names, the clock when it is unset (ADR-0159). */
export function resolveFrames(env: Readonly<Record<string, string | undefined>>): FrameMode {
	const value = env.UF_FRAMES?.trim() || "clock";
	const frames = FRAME_MODES.find((mode) => mode === value);
	if (!frames) {
		throw new Error(`[uf] UF_FRAMES must be clock or real, not "${value}".`);
	}
	return frames;
}

/** Whether `CI` is set to anything but `0` or `false`, as CI providers set it. */
export function isCI(env: Readonly<Record<string, string | undefined>>): boolean {
	return flag(env, "CI", { allowAny: true });
}

function flag(
	env: Readonly<Record<string, string | undefined>>,
	name: string,
	options: { allowAny?: boolean } = {},
): boolean {
	const value = env[name]?.trim();
	if (!value || value === "0" || value === "false") {
		return false;
	}
	if (value === "1" || value === "true" || options.allowAny) {
		return true;
	}
	throw new Error(`[uf] ${name} must be 1 or 0, not "${value}".`);
}

/** The kinds of project the harness runs (plan §7.3). */
export type ProjectKind =
	| "compile"
	| "harness"
	| "toolchain"
	| "ssr"
	| "browser"
	| "hydrate"
	| "bench";

/**
 * A project's `sequence.groupOrder`. Groups run one after another, so a project that reads what
 * another writes in the same run must sit in a later group:
 *
 * - update: compile (and the harness's own tests, and the budgets) 0, then the toolchains and the reference's
 *   ssr and browser projects 1, then every follower 2; where a case names its own reference
 *   (`caseReferences`, ADR-0057), that target's projects run at 2 alone, as they follow the
 *   reference everywhere else, and the other followers at 3;
 * - check with live pixels: the reference browser project 0, the other browser projects 1; the
 *   browser projects of the targets some case names at 1 alone, and the others at 2;
 * - check with live pixels in Firefox or WebKit (ADR-0081): every browser project alone, the
 *   reference at 1, then the targets some case names, then each other target in the order of
 *   `targets`. Five followers at once in one engine ran the nightly's WebKit job out of memory.
 *   Each of those projects also runs one file at a time (`fileParallelism: false`), so the
 *   reference is not at 0: Vitest moves a project at 0 that runs one file at a time after every
 *   other group, and refuses one there beside projects with another worker count;
 * - check with baselines (CI): everything 0, in parallel;
 * - the hydrate projects (L12, ADR-0095) compare the hydrated DOM with the shared expectations
 *   and write nothing, so they run in the last group of an update run, after every writer. In a
 *   check with live pixels in Chromium they run in a group of their own, after the browser
 *   followers (ADR-0120): every page project's browser commands go through Vitest's main process,
 *   and beside the hydrate projects a follower's test took 30 s or more, against 13 s after them.
 *   In Firefox and WebKit they run after the last browser project. A lane of a scheduled run
 *   holds one target's projects, so there its hydrate project runs right after its own browser
 *   project (ADR-0162).
 */
export function groupOrder(
	kind: ProjectKind,
	target: string | undefined,
	mode: Pick<HarnessMode, "update" | "pixels" | "browser">,
	reference: string,
	caseReferences: ReadonlyArray<string> = [],
	targets: ReadonlyArray<string> = [],
): number {
	const isReference = target === reference;
	// A group for the targets some case names runs only where a case names one.
	const named = caseReferences.length ? 1 : 0;
	const namedByCase = target !== undefined && caseReferences.includes(target);
	if (mode.update) {
		if (kind === "compile" || kind === "harness" || kind === "bench") {
			return 0;
		}
		if (kind === "hydrate") {
			return 2 + named;
		}
		if (kind === "toolchain" || isReference) {
			return 1;
		}
		return namedByCase ? 2 : 2 + named;
	}
	if (mode.pixels === "live" && kind === "hydrate") {
		const alone = mode.browser !== undefined && mode.browser !== "chromium";
		return alone ? 1 + new Set([reference, ...caseReferences, ...targets]).size : 2 + named;
	}
	if (mode.pixels === "live" && kind === "browser") {
		if (mode.browser !== undefined && mode.browser !== "chromium") {
			const order = [
				reference,
				...caseReferences,
				...targets.filter((name) => name !== reference && !caseReferences.includes(name)),
			];
			const index = target === undefined ? -1 : order.indexOf(target);
			if (index === -1) {
				throw new Error(
					`[uf] groupOrder: the browser project of ${target ?? "no target"} is not among the run's targets (${order.join(", ")}).`,
				);
			}
			return 1 + index;
		}
		return isReference ? 0 : namedByCase ? 1 : 1 + named;
	}
	return 0;
}

/** What a run is made of, besides the mode. */
export interface HarnessRunOptions {
	/** The integration package's directory: scratch output goes under it. */
	root: string;
	casesDir: string;
	reference: string;
	mode: HarnessMode;
	quarantine: Array<QuarantineEntry>;
	cases: Record<string, CaseConfig>;
	/** The command a failure names to write the artefacts (`HarnessContext.updateCommand`). */
	updateCommand?: string;
	/** The font families a live capture may take (`HarnessContext.liveFonts`, ADR-0105). */
	liveFonts?: ReadonlyArray<string>;
	/**
	 * The run's id, when a scheduler runs it as several processes (ADR-0160): each process takes
	 * the scheduler's, `<time>-<scheduler pid>`, so they share the scratch directories and none
	 * removes them while the scheduler runs. Each process makes its own when absent.
	 */
	runId?: string;
	/** `HarnessContext.referenceProjects`: the reference projects other processes of the run hold. */
	referenceProjects?: Readonly<Record<string, string>>;
}

/** A run id: the time in base 36, then the pid that owns the run (`removeEndedRuns`). */
const RUN_ID = /^[0-9a-z]+-(\d+)$/;

const RUN = Symbol.for("unframework.harness.run");

/**
 * Creates the run's context, once per process: Vitest evaluates the config file more than once
 * (the root, then each project), and every evaluation must agree on the run id. Each run's
 * scratch output (the ledger, live captures and diffs) is its own directory, named by the run
 * id; the first call removes the directories of runs that have ended, and never those of a run
 * still going in another process (`pnpm test:canaries` next to `pnpm test`).
 */
export function createHarnessRun(options: HarnessRunOptions): HarnessContext {
	const store = globalThis as { [RUN]?: HarnessContext };
	const existing = store[RUN];
	const quarantine = applicableQuarantine(
		options.quarantine,
		options.mode.pixels,
		options.mode.browser ?? "chromium",
	);
	if (existing && existing.casesDir === options.casesDir) {
		// A re-evaluated config (watch mode) may have new cases or quarantine entries.
		existing.cases = options.cases;
		existing.quarantine = quarantine;
		if (options.liveFonts === undefined) {
			delete existing.liveFonts;
		} else {
			existing.liveFonts = options.liveFonts;
		}
		return existing;
	}
	if (options.runId !== undefined && !RUN_ID.test(options.runId)) {
		throw new Error(
			`[uf] The run id must be <time in base 36>-<pid>, as a run's scratch directories are named, not "${options.runId}".`,
		);
	}
	const runId = options.runId ?? `${Date.now().toString(36)}-${process.pid}`;
	const scratch = {
		ledger: join(options.root, ".reports", "ledger"),
		live: join(options.root, ".live"),
		diffs: join(options.root, ".reports", "diffs"),
	};
	for (const directory of Object.values(scratch)) {
		removeEndedRuns(directory);
	}
	const run: HarnessContext = {
		runId,
		casesDir: options.casesDir,
		reference: options.reference,
		update: options.mode.update,
		pixels: options.mode.pixels,
		canary: options.mode.canary,
		baselineEnvironment: options.mode.baselineEnvironment ?? null,
		browser: options.mode.browser ?? "chromium",
		frames: options.mode.frames ?? "clock",
		ledgerDir: join(scratch.ledger, runId),
		liveDir: join(scratch.live, runId),
		diffsDir: join(scratch.diffs, runId),
		quarantine,
		cases: options.cases,
		...(options.updateCommand === undefined ? {} : { updateCommand: options.updateCommand }),
		...(options.liveFonts === undefined ? {} : { liveFonts: options.liveFonts }),
		...(options.referenceProjects === undefined
			? {}
			: { referenceProjects: options.referenceProjects }),
	};
	store[RUN] = run;
	return run;
}

/** The engines a quarantine entry may name: Chromium's failures are every pull request's. */
const NIGHTLY_BROWSERS: ReadonlySet<string> = new Set(
	BROWSER_ENGINES.filter((engine) => engine !== "chromium"),
);

/**
 * The entries a run in this pixel mode and engine applies: every entry, but an L10 entry that
 * names the other mode, and one that names another engine. Throws on an entry that names a pixel
 * mode, or an engine, for a layer that doesn't depend on it.
 */
function applicableQuarantine(
	entries: ReadonlyArray<QuarantineEntry>,
	pixels: PixelMode,
	browser: BrowserEngine,
): Array<QuarantineEntry> {
	for (const entry of entries) {
		if (
			entry.browser !== undefined &&
			!(NIGHTLY_BROWSERS.has(entry.browser) && BROWSER_LAYERS.includes(entry.layer))
		) {
			throw new Error(
				`[uf] The quarantine entry ${entry.case} › ${entry.target} › ${entry.layer} names browser: ${JSON.stringify(entry.browser)}: only ${BROWSER_LAYERS.join(", ")} depend on the browser, which is "firefox" or "webkit".`,
			);
		}
		if (entry.pixels === undefined) {
			continue;
		}
		if (entry.layer !== "L10" || (entry.pixels !== "baseline" && entry.pixels !== "live")) {
			throw new Error(
				`[uf] The quarantine entry ${entry.case} › ${entry.target} › ${entry.layer} names pixels: ${JSON.stringify(entry.pixels)}: only L10 depends on the pixel mode, which is "baseline" or "live".`,
			);
		}
	}
	return entries.filter(
		(entry) =>
			(entry.pixels === undefined || entry.pixels === pixels) &&
			(entry.browser === undefined || entry.browser === browser),
	);
}

/** Removes the run directories under `directory` whose process has ended (`<time>-<pid>`). */
function removeEndedRuns(directory: string): void {
	if (!existsSync(directory)) {
		return;
	}
	for (const name of readdirSync(directory)) {
		const pid = RUN_ID.exec(name)?.[1];
		if (pid !== undefined && isRunning(Number(pid))) {
			continue;
		}
		rmSync(join(directory, name), { recursive: true, force: true });
	}
}

function isRunning(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		// EPERM: the process exists, but belongs to someone else.
		return (error as NodeJS.ErrnoException).code === "EPERM";
	}
}
