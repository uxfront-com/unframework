// The canaries' corruptions, on components of their own: each one must change every target's
// output of every case it is judged on (a canary that changes nothing would pass and prove
// nothing), keep the IR valid (a plugin whose IR breaks an invariant is a UF8001, and the targets
// emit the uncorrupted module instead), and change only what its layer is meant to catch. The
// same on the corpus is `canaries-corpus.ts`, in shard files (ADR-0093). The runner
// (`pnpm test:canaries`) then proves each layer catches it on every case of the corpus, and the
// verdict tests (canary-verdict.unit.test.ts) how it judges a run.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { originalPositionFor, TraceMap } from "@jridgewell/trace-mapping";
import { compile, TARGET_NAMES } from "@unframework.dev/compiler";
import type { CompileResult, OutputFile, TargetName } from "@unframework.dev/compiler";
import type { ElementNode, RenderNode, UfModule } from "@unframework.dev/ir";
import { cellOf } from "@unframework.dev/testing/node";
import type { ProjectKind } from "@unframework.dev/testing/node";
import { describe, expect, it } from "vitest";

// The unplugin's join, by path: it is internal to the package, and the canary must survive it.
import { joinModules } from "../../../packages/unplugin/src/assemble.ts";
import { bundleSize } from "../scripts/budgets.ts";
import {
	canaryRuns,
	combineRuns,
	judgeShard,
	outOfTimeReport,
	parseArguments,
	selectCanaries,
	shardCases,
	shardFilters,
	withoutNode,
} from "../scripts/canaries.ts";
import { canarySteps, SAMPLE_JOBS } from "../scripts/canary-matrix.ts";
import { corruptedTargets } from "./canaries-corpus.ts";
import {
	addRootAttribute,
	anyExportedTypes,
	CANARIES,
	canaryCase,
	dropFirstRule,
	canaryFixes,
	canaryFormats,
	canaryPlugins,
	canaryProjects,
	canaryServePlugin,
	canarySource,
	corrupts,
	findCanary,
	guardsGoldens,
	injectScript,
	linesShifted,
	mismatchClosingTag,
	withQwikImports,
} from "./canaries.ts";
import type { CanaryCase } from "./canaries.ts";
import { projectOf } from "./canary-verdict.ts";
import { listCases } from "./cases.ts";
import { checkFixes, formattingProblems, nondeterminism } from "./compile-checks.ts";
import { CASES_DIR, REPO_ROOT } from "./paths.ts";
import { LIVE_LAYERS } from "./quarantine.ts";
import { caseResolver } from "./sources.ts";
import { REFERENCE } from "./targets.ts";

/** The canary jobs, in ci.yml and nightly.yml alike: with the container, and without (ADR-0188). */
const CANARY_JOBS = ["canaries", "canaries-node"] as const;

/**
 * How many canaries a canary job of each workflow has steps for (ADR-0192): the gate's sample is
 * packed, and the nightly runs one canary in each job.
 */
const CANARY_STEPS: Readonly<
	Record<string, Readonly<Record<(typeof CANARY_JOBS)[number], number>>>
> = {
	"ci.yml": { canaries: SAMPLE_JOBS.page.steps, "canaries-node": SAMPLE_JOBS.node.steps },
	"nightly.yml": { canaries: 1, "canaries-node": 1 },
};

/**
 * The step of a job's canary at <index>: ten minutes for each, whatever the others take (ADR-0185).
 * Every one but the first runs whatever the ones before it returned, and only where there is one.
 */
function canaryStep(index: number): string {
	return [
		`      - name: Canary \${{ matrix.canaries[${index}].name || '(none)' }}`,
		...(index
			? [
					`        if: \${{ !cancelled() && steps.install.conclusion == 'success' && matrix.canaries[${index}] }}`,
				]
			: []),
		"        timeout-minutes: 10",
		`        run: pnpm test:canaries \${{ matrix.canaries[${index}].args }} --time-limit 570\n`,
	].join("\n");
}

/** The canary jobs' own limit, in ci.yml and nightly.yml alike (ADR-0185). */
const CANARIES_JOB_LIMIT = /^ {4}timeout-minutes: 20$/m;
/**
 * The least a canary's own limit leaves of its step's, in seconds: the script starts 2 to 3 s into
 * the step, and stopping Vitest takes up to about 4 s (ADR-0187).
 */
const CANARIES_STOP_SECONDS = 20;

/** A job's block in a workflow, from its id's line. */
function workflowJob(file: string, id: string): string {
	const workflow = readFileSync(join(REPO_ROOT, ".github", "workflows", file), "utf8");
	const job = workflow
		.slice(workflow.indexOf("\njobs:\n"))
		.split(/^ {2}(?=[a-z0-9-]+:\n)/m)
		.find((block) => block.startsWith(`${id}:\n`));
	if (!job) {
		throw new Error(`${file} has no ${id} job.`);
	}
	return job;
}

/** A workflow's job ids, in order. */
function workflowJobIds(file: string): Array<string> {
	const workflow = readFileSync(join(REPO_ROOT, ".github", "workflows", file), "utf8");
	return [...workflow.slice(workflow.indexOf("\njobs:\n")).matchAll(/^ {2}([a-z0-9-]+):\n/gm)].map(
		([, id]) => id!,
	);
}

/** A workflow's `on:` block. */
function workflowTriggers(file: string): string {
	const workflow = readFileSync(join(REPO_ROOT, ".github", "workflows", file), "utf8");
	return workflow.slice(workflow.indexOf("\non:\n"), workflow.indexOf("\nconcurrency:"));
}

/**
 * A job's steps, without the one that only a run of ci.yml by hand takes, the steps of a packed
 * job's other canaries, and its artifact's days.
 */
function stepsOfCanaryJob(job: string): string {
	return job
		.slice(job.indexOf("    steps:\n"))
		.replace(/(?: {6}#.*\n)* {6}- name: Set the workers\n(?: {8}.*\n)+\n/, "")
		.replaceAll(/ {6}- name: Canary \$\{\{ matrix\.canaries\[[1-9]\](?:.*\n)(?: {8}.*\n)+\n/g, "")
		.replace(/^( {10}retention-days:) \d+$/m, "$1 n")
		.replace(/\n+(?: {2}#.*\n)*$/, "\n");
}

const filename = "fixture/task-list/TaskList.uf.tsx";
/**
 * An M1-shaped component: local types (one generic, which Svelte's script keeps), props with
 * defaults (one with parentheses in it), a class binding, a conditional and a list.
 */
const source = `export interface Task {
  id: string;
  label: string;
}

export interface TaskListProps {
  title?: string;
  tasks: Array<Task>;
  done: boolean;
  tone?: "info" | "warning";
}

export default function TaskList({ title = "Tasks (today)", tasks, done, tone = "info" }: TaskListProps) {
  return (
    <section class={["task-list", tone]} aria-label={title}>
      <h2>{title}</h2>
      {done ? <p>All done.</p> : <p>Some left.</p>}
      <ul>
        {tasks.map((task) => (
          <li key={task.id}>{task.label}</li>
        ))}
      </ul>
    </section>
  );
}
`;

/** A compile as the compile project runs it under a canary: its source, plugins and format. */
function compileWith(
	id: string | null,
	target?: TargetName,
	input: string = source,
	targets: ReadonlyArray<TargetName> = target ? [target] : TARGET_NAMES,
): Promise<CompileResult> {
	return compile(canarySource(id, input), {
		filename,
		targets,
		plugins: canaryPlugins(id, target),
		format: canaryFormats(id),
	});
}

/** Code's lines without their indentation, and without blank ones. */
function trimmedLines(code: string): Array<string> {
	return code
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean);
}

/** The kinds of project that verify each live layer (plan §7.3). */
const VERIFIED_BY: Record<string, ReadonlyArray<ProjectKind>> = {
	L1: ["compile"],
	L2: ["compile"],
	L3: ["toolchain"],
	L4: ["toolchain"],
	L5: ["toolchain"],
	L6: ["ssr"],
	L7: ["browser"],
	L8: ["browser"],
	L9: ["browser"],
	L10: ["browser"],
	L11: ["browser"],
	L12: ["hydrate"],
	L13: ["ssr", "browser"],
	L14: ["compile", "ssr", "browser"],
	L15: ["bench"],
};

/** A case as the verdict sees it, for the fix canary. */
const fixture = (hasFixes: boolean): CanaryCase => ({
	id: "fixture/badge",
	hasOutput: () => true,
	spec: undefined,
	hasFixes: () => hasFixes,
	runs: () => true,
	interacts: () => false,
	rerenders: () => false,
	throws: () => false,
	ssrThrows: false,
	listens: false,
	styled: false,
	reference: REFERENCE,
});

/** The elements of a render tree, in document order, through branches and list bodies. */
function elementsOf(nodes: ReadonlyArray<RenderNode>): Array<ElementNode> {
	return nodes.flatMap((node): Array<ElementNode> => {
		if (node.kind === "Element") {
			return [node, ...elementsOf(node.children)];
		}
		if (node.kind === "If") {
			return node.branches.flatMap((branch) => elementsOf(branch.children));
		}
		if (node.kind === "For") {
			return elementsOf([node.body]);
		}
		return [];
	});
}

/** The root element of a module's first component. */
function rootElement(ir: UfModule | undefined): ElementNode {
	const render = ir?.components[0]?.render;
	if (render?.kind !== "Element") {
		throw new Error("The component's root is no element.");
	}
	return render;
}

/** The root element of a source's component, compiled clean under a canary. */
async function corruptedRoot(id: string, input: string): Promise<ElementNode> {
	const result = await compileWith(id, "react", input);
	expect(result.diagnostics).toEqual([]);
	return rootElement(result.ir);
}

/** An element's style declarations, as `property: value` (`…` for a bound value). */
function declarationsOf(element: ElementNode): Array<string> {
	return element.attributes.flatMap((attribute) =>
		attribute.kind === "Style"
			? attribute.declarations.map(
					(declaration) =>
						`${declaration.property}: ${declaration.kind === "Static" ? declaration.value : "…"}`,
				)
			: [],
	);
}

/** The tags of the elements that hold the text canaries' marker, under L7-wrong-text. */
async function markedElements(input: string): Promise<Array<string>> {
	const render = (await compileWith("L7-wrong-text", "vue", input)).ir!.components[0]!.render;
	return elementsOf(render.kind === "Element" ? [render] : render.children)
		.filter(({ children }) =>
			children.some((child) => child.kind === "Text" && child.value.endsWith("(canary)")),
		)
		.map(({ tag }) => tag);
}

describe("canaries", () => {
	it("cover every live layer, with unique ids", () => {
		expect(new Set(CANARIES.map((canary) => canary.layer))).toEqual(new Set(LIVE_LAYERS));
		expect(new Set(CANARIES.map((canary) => canary.id)).size).toBe(CANARIES.length);
	});

	it.each(CANARIES)("$id names projects of its layer, each with a sub-check", (canary) => {
		// A canary of one framework's own code (Qwik's handlers) proves the projects where that code
		// runs; the layer's other canaries prove the rest (below).
		for (const kind of Object.keys(canary.evidence)) {
			expect(VERIFIED_BY[canary.layer]).toContain(kind);
		}
		for (const checks of [
			...Object.values(canary.evidence),
			...Object.values(canary.loadEvidence ?? {}),
		]) {
			expect(Object.keys(checks).length).toBeGreaterThan(0);
		}
		expect(canaryProjects(canary)).toEqual([
			...new Set([...Object.keys(canary.evidence), ...Object.keys(canary.loadEvidence ?? {})]),
		]);
	});

	it("prove every project of each live layer", () => {
		for (const layer of LIVE_LAYERS) {
			const proven = CANARIES.filter((canary) => canary.layer === layer).flatMap((canary) =>
				Object.keys(canary.evidence),
			);
			expect(new Set(proven), layer).toEqual(new Set(VERIFIED_BY[layer]));
		}
	});

	it("prove the golden guard where it fails a spec's import, in the browser projects", () => {
		expect(canaryProjects(findCanary("L6-golden-guard"))).toEqual(["ssr", "browser"]);
	});

	it("corrupt a source, the fixes or a map, or skip the format step, only for the compile project", () => {
		const compileOnly = CANARIES.filter(
			(canary) =>
				canary.source !== undefined ||
				canary.fixes !== undefined ||
				canary.map !== undefined ||
				canary.format === false,
		);
		expect(compileOnly.map((canary) => canary.id)).toEqual([
			"L1-diagnostic-added",
			"L1-fix-no-op",
			"L2-unformatted",
			"L14-map-shifted",
		]);
		for (const canary of compileOnly) {
			expect(canaryProjects(canary)).toEqual(["compile"]);
		}
		expect(canarySource(null, source)).toBe(source);
		expect(canaryFormats(null)).toBe(true);
		expect(canaryFormats("L2-output-edited")).toBe(true);
	});

	it("refuse an unknown canary", () => {
		expect(() => findCanary("L5-lint")).toThrow(/Unknown canary "L5-lint"/);
		expect(canaryPlugins(null)).toEqual([]);
	});

	it("corrupt each output of a joined module apart with L6-golden-guard, so the join keeps it", async () => {
		// Two components of one `.uf.tsx`, whose outputs the unplugin joins into one module.
		const path = "components/local-sibling/Card.uf.tsx";
		const input = readFileSync(join(CASES_DIR, path), "utf8");
		const compiled = (id: string | null) =>
			compile(canarySource(id, input), {
				filename: path,
				targets: ["solid"],
				plugins: canaryPlugins(id, "solid"),
				format: canaryFormats(id),
			});
		const [clean, guarded] = await Promise.all([compiled(null), compiled("L6-golden-guard")]);
		const files = guarded.outputs.solid!;
		expect(files).toHaveLength(2);
		for (const [index, file] of files.entries()) {
			expect(file.contents).not.toBe(clean.outputs.solid![index]!.contents);
		}
		expect(
			joinModules(
				files,
				path,
				files.map((file) => file.path),
			),
		).not.toHaveProperty("error");
	});

	it("keep the golden guard on, except under a canary that changes outputs on purpose", () => {
		expect(guardsGoldens(null)).toBe(true);
		expect(guardsGoldens("L7-wrong-text")).toBe(false);
		expect(guardsGoldens("L6-golden-guard")).toBe(true);
	});

	it("run in CI as a matrix: every canary once or in every shard, at most one browser canary per step, and shards for each whose browser or hydrate specs run", () => {
		for (const [file, counts] of Object.entries(CANARY_STEPS)) {
			for (const id of CANARY_JOBS) {
				const job = workflowJob(file, id);
				// Each canary the matrix can give a job has its step, in order, and no step is more.
				const steps = Array.from({ length: counts[id] }, (_, index) => canaryStep(index));
				expect(job, `${file}: ${id}`).toContain(steps.join("\n"));
				expect(job.match(/pnpm test:canaries/g), `${file}: ${id}`).toHaveLength(steps.length);
				expect(job, `${file}: ${id}`).toMatch(CANARIES_JOB_LIMIT);
			}
		}
		// A step's canaries, and its shard if it has one, from the arguments it passes.
		const { page, node } = canarySteps("schedule", undefined);
		const entries = [...node, ...page].map(({ args }) => {
			const { names, shard } = parseArguments(args.split(" "));
			return { name: args, canaries: selectCanaries(names), shard };
		});
		// Each canary runs once on every case, or in shards 1 to n of one count.
		const runs = new Map<string, Array<string>>();
		for (const { canaries, shard } of entries) {
			const part = shard ? `${shard.index}/${shard.count}` : "all";
			for (const { id } of canaries) {
				runs.set(id, [...(runs.get(id) ?? []), part]);
			}
		}
		expect([...runs.keys()].toSorted()).toEqual(CANARIES.map(({ id }) => id).toSorted());
		for (const [id, parts] of runs) {
			const { length } = parts;
			const whole = length === 1 ? ["all"] : parts.map((_, index) => `${index + 1}/${length}`);
			expect(parts.toSorted(), id).toEqual(whole.toSorted());
		}
		// L7-wrong-text's two shards took 376 to 593 s of the 600, and GitHub cancelled one at 603 s
		// with its canary still running: it runs in three.
		expect(runs.get("L7-wrong-text")).toHaveLength(3);
		// L8's specs wait out a timeout on the most cases: each of three shards took 499 to 578 s of
		// the 600. A shard is every nth case, and with four, one drew 228 tests to the others' 173 to
		// 198 and took 488 s. Five hold 150 to 160 each, so it runs in five.
		expect(runs.get("L8-render-nothing")).toHaveLength(5);
		// L10-root-hidden's two shards passed within a minute of the ten, and a cold pnpm cache takes
		// about 40 s to save after the last step, so GitHub cancelled a job whose steps had passed.
		expect(runs.get("L10-root-hidden")).toHaveLength(3);
		// L10-root-inverted's two shards took 277 to 554 s of the 600, and GitHub cancelled one at
		// 605 s with its canary still running: it runs in three.
		expect(runs.get("L10-root-inverted")).toHaveLength(3);
		// L9-rerender-text's two shards took 311 to 501 s of the 600, and GitHub cancelled one whose
		// container took 155 s to start (ADR-0052): it runs in three.
		expect(runs.get("L9-rerender-text")).toHaveLength(3);
		// One job of L12-unwired-listener's whole corpus took 470 to 540 s of the 600 (ADR-0115).
		expect(runs.get("L12-unwired-listener")).toHaveLength(2);
		// L13-console-warn's two shards took 300 to 535 s of the 600 with 389 cases, and a shard that
		// runs the ssr projects runs them whole (ADR-0052), in a run before the browser projects'
		// (ADR-0129), which adds about 110 s: it runs in four.
		expect(runs.get("L13-console-warn")).toHaveLength(4);
		// L6's two canaries, one after the other in one job, took up to all of the 600 s, and GitHub
		// cancelled a job whose canaries had passed: each runs in a step of its own.
		const l6 = entries.filter(({ canaries }) => canaries.some(({ layer }) => layer === "L6"));
		expect(l6.map(({ name }) => name)).toEqual(["L6-wrong-text", "L6-golden-guard"]);
		// A canary whose specs run, in the browser or the hydrate projects, waits out a timeout at
		// most of their failures, on every target: one job of the whole corpus outgrew the ten
		// minutes (ADR-0052, ADR-0115). The golden guard's specs fail to load, so they run no test
		// and wait for nothing.
		for (const { name, canaries, shard } of entries) {
			const browser = canaries.filter((canary) => canaryProjects(canary).includes("browser"));
			expect(browser.length, name).toBeLessThanOrEqual(1);
			// Over the entry's own canaries, since the browser list never holds a hydrate one.
			if (canaries.some(({ evidence }) => "browser" in evidence || "hydrate" in evidence)) {
				expect(shard?.count ?? 1, name).toBeGreaterThanOrEqual(2);
			}
		}
	});

	it("run an L15 canary in the bench project, which holds every target", () => {
		expect(canaryRuns(findCanary("L15-slow-compile"), ["vue", "react"], [], undefined)).toEqual([
			{ name: "bench", args: ["--project", "bench"] },
		]);
		expect(projectOf("bench", "vue")).toBe("bench");
	});

	it("run in CI only when the changes job says so, and that job fails loud (ADR-0073)", () => {
		// A release-only change skips them too (ADR-0134), a failed filter still does, and so does a
		// matrix with no entry, which GitHub refuses (ADR-0188).
		for (const [id, output] of [
			["canaries", "matrix"],
			["canaries-node", "node-matrix"],
		] as const) {
			const job = workflowJob("ci.yml", id);
			expect(job, id).toMatch(/^ {4}needs: changes$/m);
			expect(job, id).toContain(
				`    if: \${{ needs.changes.outputs.canaries == 'true' && needs.changes.outputs.source != 'false' && needs.changes.outputs.${output} != '' }}\n`,
			);
			expect(job, id).toContain(
				`      matrix: \${{ fromJSON(needs.changes.outputs.${output}) }}\n`,
			);
			expect(workflowJob("ci.yml", "changes")).toContain(
				`      ${output}: \${{ steps.filter.outputs.${output} }}\n`,
			);
		}
		const changes = workflowJob("ci.yml", "changes");
		expect(changes).toContain("canaries: ${{ steps.filter.outputs.canaries }}\n");
		// The shared action compares commits that can sit far below the head, and so does the
		// merge queue's diff, so the job checks out the whole history.
		expect(changes).toMatch(/^ {10}fetch-depth: 0$/m);
		// A step with no `shell` has no pipefail: a failed diff would read as an empty list.
		expect(changes).toMatch(/^ {8}shell: bash$/m);
		expect(changes).toContain(
			'git diff --no-renames --name-only HEAD^1 HEAD | node tests/integration/scripts/canary-paths.ts --event "$EVENT_NAME" >> "$GITHUB_OUTPUT"\n',
		);
		expect(changes).toContain('if [ "$EVENT_NAME" = "pull_request" ]; then\n');
		expect(changes).not.toMatch(/\|\| true|continue-on-error/);
	});

	// ADR-0188: the script samples a pull request and the merge queue by the run's number, which a
	// run that is run again keeps, and has no rule for a push, which runs no canary.
	it("print the canary jobs' matrices in the changes job, on every event but a push (ADR-0188)", () => {
		const changes = workflowJob("ci.yml", "changes");
		expect(changes).toContain("RUN_NUMBER: ${{ github.run_number }}\n");
		expect(changes).toContain("CANARIES: ${{ inputs.canaries }}\n");
		expect(changes).toContain(
			[
				'          if [ "$EVENT_NAME" != "push" ]; then',
				'            node tests/integration/scripts/canary-matrix.ts --event "$EVENT_NAME" --turn "$RUN_NUMBER" --canaries "$CANARIES" >> "$GITHUB_OUTPUT"',
				"          fi\n",
			].join("\n"),
		);
		// The job installs nothing, so the script runs on Node alone.
		expect(changes).not.toContain("actions/setup@");
	});

	// An empty VITEST_MAX_WORKERS counts as the caller's (`callerWorkers`), which would drop the page
	// budget of ADR-0129 from every canary run. So a step sets it, and only when a run by hand asks.
	it("set VITEST_MAX_WORKERS only on a run by hand that gives it (ADR-0188)", () => {
		expect(workflowJob("ci.yml", "canaries")).toContain(
			[
				"      - name: Set the workers",
				"        if: ${{ inputs.max-workers != '' }}",
				"        env:",
				"          MAX_WORKERS: ${{ inputs.max-workers }}",
				'        run: echo "VITEST_MAX_WORKERS=$MAX_WORKERS" >> "$GITHUB_ENV"\n',
			].join("\n"),
		);
		for (const file of ["ci.yml", "nightly.yml"]) {
			for (const id of CANARY_JOBS) {
				expect(workflowJob(file, id), `${file}: ${id}`).not.toContain("VITEST_MAX_WORKERS:");
			}
		}
	});

	it("start a container for the canaries that run in a page alone (ADR-0188)", () => {
		for (const file of ["ci.yml", "nightly.yml"]) {
			expect(workflowJob(file, "canaries"), file).toMatch(/^ {4}container:\n {6}image: /m);
			expect(workflowJob(file, "canaries-node"), file).not.toContain("container:");
		}
	});

	// ADR-0123: a merge group's base can sit several commits below its head, which the full
	// checkout holds. The diff is the group's net change. A `--depth` fetch would make the clone
	// shallow again, so the job fetches nothing more.
	it("diff a merge group's base against its head (ADR-0123)", () => {
		const changes = workflowJob("ci.yml", "changes");
		expect(changes).toContain("BASE_SHA: ${{ github.event.merge_group.base_sha }}\n");
		expect(changes).toContain(
			[
				'          elif [ "$EVENT_NAME" = "merge_group" ]; then',
				'            git diff --no-renames --name-only "$BASE_SHA" HEAD | node tests/integration/scripts/canary-paths.ts --event "$EVENT_NAME" >> "$GITHUB_OUTPUT"',
			].join("\n"),
		);
		expect(changes).not.toContain("git fetch");
		expect(workflowTriggers("ci.yml")).toContain("  merge_group:\n    types: [checks_requested]\n");
	});

	// ADR-0134: a push to main is judged by its own diff, from `before`, since the merge queue can
	// land several PRs in one push. A push that creates the branch has an all-zero `before` and
	// passes no diff, which runs every test job.
	it("diff a push from its before, and pass no diff when it has none (ADR-0134)", () => {
		const changes = workflowJob("ci.yml", "changes");
		expect(changes).toContain("BEFORE_SHA: ${{ github.event.before }}\n");
		expect(changes).toContain(
			[
				'          elif [ "$EVENT_NAME" = "push" ] && [[ ! "$BEFORE_SHA" =~ ^0+$ ]]; then',
				'            git diff --no-renames --name-only "$BEFORE_SHA" HEAD | node tests/integration/scripts/canary-paths.ts --event "$EVENT_NAME" >> "$GITHUB_OUTPUT"',
			].join("\n"),
		);
	});

	// ADR-0134: the shared action, pinned to a commit on main like `setup`, decides whether the
	// change is release-only. Dependabot moves the pin, so this holds its shape, not one commit.
	// Its `source` reaches the jobs only when Filter succeeded, so a failed filter skips nothing as
	// release-only.
	it("ask the shared changes action whether the change is release-only (ADR-0134)", () => {
		const changes = workflowJob("ci.yml", "changes");
		expect(changes).toMatch(
			/^ {6}- name: Release-only change\n {8}id: shared\n {8}uses: uxfront-com\/\.github\/\.github\/actions\/changes@[0-9a-f]{40} # main\n {8}with:\n {10}paths: "\*\*"\n/m,
		);
		expect(changes.indexOf("id: shared")).toBeGreaterThan(changes.indexOf("fetch-depth: 0"));
		expect(changes).toContain(
			"source: ${{ steps.filter.outcome == 'success' && steps.shared.outputs.source || '' }}\n",
		);
		expect(changes).toContain("build: ${{ steps.filter.outputs.build }}\n");
	});

	// The script decides for every event (resolveOutputs, canary-paths.unit.test.ts): a push to
	// main runs every test job and no canary, workflow_dispatch runs them all (ADR-0084), and an
	// event it has no rule for fails the job.
	it("decide every event in the script, so a push to main and a run by hand follow its rules", () => {
		const changes = workflowJob("ci.yml", "changes");
		expect(changes).toContain("tests: ${{ steps.filter.outputs.tests }}\n");
		expect(changes).toContain(
			[
				"          else",
				'            node tests/integration/scripts/canary-paths.ts --event "$EVENT_NAME" < /dev/null >> "$GITHUB_OUTPUT"',
				"          fi\n",
			].join("\n"),
		);
		expect(changes).not.toMatch(/echo "(?:canaries|tests)=/);
		expect(changes.match(/canary-paths\.ts --event "\$EVENT_NAME"/g)).toHaveLength(4);
	});

	// ADR-0123: the merge queue requires this one job, which carries every other job's result. A
	// job added to ci.yml and left out of its `needs` fails here, so nothing escapes the merge rule.
	it("fail Merge gate unless `changes` succeeded and every other job passed or was skipped (ADR-0123)", () => {
		const gate = workflowJob("ci.yml", "gate");
		expect(gate).toMatch(/^ {4}name: Merge gate$/m);
		expect(gate).toMatch(/^ {4}if: \$\{\{ !cancelled\(\) \}\}$/m);
		const needs = /^ {4}needs:\s*\[([^\]]*)\]/m.exec(gate)?.[1] ?? "";
		const others = workflowJobIds("ci.yml").filter((id) => id !== "gate");
		expect(needs.replaceAll(/\s/g, "").split(",").filter(Boolean).toSorted()).toEqual(
			others.toSorted(),
		);
		expect(others).toEqual(expect.arrayContaining(["changes", ...CANARY_JOBS]));
		expect(gate).toContain("NEEDS: ${{ toJSON(needs) }}\n");
		expect(gate).toContain(
			`jq -e '.changes.result == "success" and all(.[]; .result == "success" or .result == "skipped")' <<< "$NEEDS" > /dev/null\n`,
		);
		expect(gate).toMatch(/^ {8}shell: bash$/m);
		expect(gate).not.toMatch(/\|\| true|continue-on-error/);
	});

	it("run the parity matrix in the merge queue, in Merge gate itself (ADR-0123, ADR-0192)", () => {
		// No condition of the job or of a step reads the event. Its scope does, for the ref a pull
		// request's lanes ran by (ADR-0178), and the merge queue names none.
		const gate = workflowJob("ci.yml", "gate");
		expect(gate.split("\n").filter((line) => line.includes("event_name"))).toEqual([
			"          UF_SCOPE: ${{ github.event_name == 'pull_request' && 'HEAD^1' || '' }}",
		]);
		// It is skipped only where the tests are, and the results are read whatever it returned.
		expect(gate).toContain(
			"      TESTS: ${{ needs.changes.outputs.source != 'false' && needs.changes.outputs.tests != 'false' }}\n",
		);
		expect(gate).toContain(
			[
				"      - name: Parity matrix",
				"        id: parity",
				"        if: ${{ env.TESTS == 'true' }}",
				"        env:\n",
			].join("\n"),
		);
		expect(gate).toContain("        run: pnpm --filter @unframework.dev/integration summary\n");
		expect(gate).toContain(
			"      - name: Check every job's result\n        if: ${{ !cancelled() }}\n",
		);
		for (const id of CANARY_JOBS) {
			expect(workflowJob("ci.yml", id), id).not.toContain("event_name");
		}
	});

	// ADR-0084, ADR-0134: a docs-only or release-only change skips the test jobs. Every job but
	// Checks, the filter itself and the canaries, which keep ADR-0073's gate,
	// needs `changes` and runs unless it says `source=false` or `tests=false`, so a failed filter,
	// whose outputs are empty, still runs them. A new job that doesn't opt out fails here.
	it("leave out the test jobs only when the changes job says so, and run them if it fails (ADR-0084, ADR-0134)", () => {
		const ids = workflowJobIds("ci.yml");
		// Merge gate reports on a docs-only pull request too, or the required check stays pending.
		const ungated = new Set(["changes", "check", ...CANARY_JOBS, "gate"]);
		expect(ids).toEqual(expect.arrayContaining([...ungated]));
		const gated = ids.filter((id) => !ungated.has(id));
		expect(gated.length).toBeGreaterThan(0);
		for (const id of gated) {
			const job = workflowJob("ci.yml", id);
			const needs = /^ {4}needs:\s*(\[[^\]]*\]|\S+)/m.exec(job)?.[1] ?? "";
			expect(needs.replaceAll(/[[\]\s]/g, "").split(","), id).toContain("changes");
			const condition = /^ {4}if: \$\{\{ (.*) \}\}$/m.exec(job)?.[1] ?? "";
			expect(condition, id).toMatch(/^!cancelled\(\) && /);
			expect(condition, id).toContain(
				"needs.changes.outputs.source != 'false' && needs.changes.outputs.tests != 'false'",
			);
		}
	});

	// ADR-0134, ADR-0192: Checks runs on every change, since oxfmt checks every Markdown file and
	// package.json, which are what a skipped change touches. Its corpus and its build are skipped as
	// a job of their own would be, and a failed filter, whose outputs are empty, runs them.
	it("always run Checks, and leave out its corpus and its build only when the changes job says so (ADR-0134)", () => {
		const check = workflowJob("ci.yml", "check");
		expect(check).toMatch(/^ {4}needs: changes\n {4}if: \$\{\{ !cancelled\(\) \}\}$/m);
		const condition = (run: string) => {
			const step = check.split(/^ {6}- (?=name: )/m).find((each) => each.includes(`run: ${run}`));
			expect(step, run).toBeDefined();
			return /^ {8}if: \$\{\{ (.*) \}\}$/m.exec(step!)?.[1];
		};
		const installed = "!cancelled() && steps.install.conclusion == 'success'";
		expect(condition("pnpm format:check")).toBeUndefined();
		expect(condition("pnpm lint")).toBe(installed);
		expect(condition("pnpm check-types")).toBe(installed);
		const source = `${installed} && needs.changes.outputs.source != 'false'`;
		expect(condition("pnpm --filter @unframework.dev/integration exec vitest run")).toBe(
			`${source} && needs.changes.outputs.tests != 'false'`,
		);
		expect(condition("pnpm build")).toBe(`${source} && needs.changes.outputs.build != 'false'`);
		expect(condition("pnpm --filter web check:seo")).toBe(
			"!cancelled() && steps.build.outcome == 'success'",
		);
	});

	it("run every shard every night, with CI's steps and time limits (ADR-0073, ADR-0188)", () => {
		const matrix = workflowJob("nightly.yml", "matrix");
		expect(matrix).toContain(
			'run: node tests/integration/scripts/canary-matrix.ts --event schedule >> "$GITHUB_OUTPUT"\n',
		);
		expect(matrix).not.toContain("actions/setup@");
		for (const [id, output] of [
			["canaries", "matrix"],
			["canaries-node", "node-matrix"],
		] as const) {
			const nightly = workflowJob("nightly.yml", id);
			expect(matrix, id).toContain(`      ${output}: \${{ steps.matrix.outputs.${output} }}\n`);
			expect(nightly, id).toContain(
				`      matrix: \${{ fromJSON(needs.matrix.outputs.${output}) }}\n`,
			);
			expect(stepsOfCanaryJob(nightly), `${id}'s steps in ci.yml and nightly.yml`).toBe(
				stepsOfCanaryJob(workflowJob("ci.yml", id)),
			);
			expect(nightly, id).toMatch(/^ {6}fail-fast: false$/m);
			// The nightly's run is Chromium's, and it waits for its matrix alone, never for a filter.
			expect(nightly, id).not.toContain("UF_BROWSER");
			expect(nightly, id).toMatch(/^ {4}needs: matrix$/m);
			expect(nightly, id).not.toMatch(/^ {4}if:/m);
		}
		expect(stepsOfCanaryJob(workflowJob("ci.yml", "canaries-node"))).toBe(
			stepsOfCanaryJob(workflowJob("ci.yml", "canaries")),
		);
	});

	it("stop themselves before their step's limit, in ci.yml and nightly.yml alike (ADR-0187)", () => {
		for (const file of ["ci.yml", "nightly.yml"]) {
			for (const id of CANARY_JOBS) {
				const where = `${file}: ${id}`;
				const steps = [
					...workflowJob(file, id).matchAll(
						/^ {8}timeout-minutes: (\d+)\n {8}run: pnpm test:canaries .* --time-limit (\d+)$/gm,
					),
				];
				expect(steps, where).toHaveLength(CANARY_STEPS[file]![id]);
				for (const [, minutes, limit] of steps) {
					const [stepSeconds, ownSeconds] = [Number(minutes) * 60, Number(limit)];
					expect(ownSeconds, where).toBeLessThanOrEqual(stepSeconds - CANARIES_STOP_SECONDS);
					expect(parseArguments(["--time-limit", limit!]).timeLimit, where).toBe(ownSeconds);
				}
			}
		}
	});

	it("take a time limit in seconds, and none by default", () => {
		expect(parseArguments(["L8", "--shard", "1/2", "--time-limit", "570"])).toEqual({
			names: ["L8"],
			shard: { index: 1, count: 2 },
			timeLimit: 570,
			skipNode: false,
		});
		expect(parseArguments(["--time-limit=0.5", "L5"]).timeLimit).toBe(0.5);
		expect(parseArguments(["L5"]).timeLimit).toBeUndefined();
		for (const value of ["0", "-5", "ten", "", "Infinity", "NaN", "570s"]) {
			expect(() => parseArguments(["L8", "--time-limit", value]), value).toThrow(
				/--time-limit takes/,
			);
		}
		expect(() => parseArguments(["L8", "--time-limit"])).toThrow(/--time-limit takes/);
		expect(() => parseArguments(["--time-limit", "5", "--time-limit=6"])).toThrow(/given twice/);
	});

	it("say where a canary that ran out of time stopped, and never that it was not caught", () => {
		const report = outOfTimeReport({
			canary: "L7-wrong-text",
			shard: { index: 5, count: 20 },
			run: "browser",
			specs: {
				finished: 13,
				open: [
					{
						project: "browser:vue",
						file: "cases/async-setup/rerun/rerun.test.ts",
						lastTest: undefined,
					},
					{ project: "ssr:vue", file: "harness/ssr.0.test.ts", lastTest: "a/b > default" },
				],
			},
			log: ".canary/L7-wrong-text/vitest.log",
			notStarted: ["L7-renders-nothing", "L7-other"],
		});
		expect(report).toEqual([
			"[uf:canaries] L7-wrong-text, shard 5/20: OUT OF TIME, no verdict. Its browser run had finished 13 spec(s), and these had not finished:",
			"    browser:vue cases/async-setup/rerun/rerun.test.ts",
			'    ssr:vue harness/ssr.0.test.ts (last test reported: "a/b > default")',
			"    log: .canary/L7-wrong-text/vitest.log",
			"    not started, no verdict: L7-renders-nothing, L7-other",
		]);
		expect(report.join("\n")).not.toContain("NOT CAUGHT");

		// No shard, no open spec and no canary left: Vitest was between specs.
		expect(
			outOfTimeReport({
				canary: "L6-wrong-text",
				shard: undefined,
				run: "ssr",
				specs: { finished: 0, open: [] },
				log: ".canary/L6-wrong-text/vitest.log",
				notStarted: [],
			}),
		).toEqual([
			"[uf:canaries] L6-wrong-text: OUT OF TIME, no verdict. Its ssr run had finished 0 spec(s), and none was running: Vitest was starting or closing.",
			"    log: .canary/L6-wrong-text/vitest.log",
		]);
	});

	it("take a shard, and run each case in exactly one of its parts", () => {
		expect(parseArguments(["--", "L8", "--shard", "1/2"])).toEqual({
			names: ["L8"],
			shard: { index: 1, count: 2 },
			skipNode: false,
		});
		expect(parseArguments(["--shard=3/3", "L7", "L11"])).toEqual({
			names: ["L7", "L11"],
			shard: { index: 3, count: 3 },
			skipNode: false,
		});
		expect(parseArguments(["L5"])).toEqual({ names: ["L5"], shard: undefined, skipNode: false });
		for (const value of ["0/2", "3/2", "1", "a/b", ""]) {
			expect(() => parseArguments(["L8", "--shard", value]), value).toThrow(/--shard takes/);
		}
		expect(() => parseArguments(["L8", "--shard"])).toThrow(/--shard takes/);
		expect(() => parseArguments(["--shard", "1/2", "--shard=2/2"])).toThrow(/given twice/);

		// Every count-th case: an area's cases, and the specs among them, spread over the shards.
		expect(shardCases(["a/1", "a/2", "a/3", "b/1", "b/2"], { index: 2, count: 2 })).toEqual([
			"a/2",
			"b/1",
		]);
		const cases = listCases().map(({ id }) => id);
		for (const count of [2, 3]) {
			const shards = Array.from({ length: count }, (_, index) =>
				shardCases(cases, { index: index + 1, count }),
			);
			expect(shards.flat().toSorted()).toEqual(cases.toSorted());
			const sizes = shards.map((shard) => shard.length);
			expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
		}
		expect(shardCases(cases, undefined)).toEqual(cases);
	});

	it("filter a shard's run to its cases' specs, and run every other project whole", () => {
		const cases = listCases().slice(0, 4).map(canaryCase);
		const shard = { index: 2, count: 2 };
		const specs = shardCases(cases, shard).flatMap((info) => (info.spec ? [info.spec] : []));
		expect(specs.length).toBeGreaterThan(0);
		expect(shardFilters(shardCases(cases, shard), shard)).toEqual(["harness/", ...specs]);
		expect(shardFilters(cases, undefined)).toEqual([]);
		// No spec path holds the filter the other projects' files match.
		for (const info of listCases().map(canaryCase)) {
			expect(info.spec ?? "").not.toContain("harness/");
		}
	});

	it("run each project whose specs fail to load in a Vitest run of its own, named for it", () => {
		const shard = { index: 2, count: 2 };
		const cases = shardCases(listCases().slice(0, 4).map(canaryCase), shard);
		const filters = shardFilters(cases, shard);
		expect(canaryRuns(findCanary("L6-golden-guard"), TARGET_NAMES, cases, shard)).toEqual([
			{ name: "ssr", args: ["--project", "ssr:*", ...filters] },
			...TARGET_NAMES.map((target) => ({
				name: `browser-${target}`,
				args: ["--project", `browser:${target}`, ...filters],
			})),
		]);
		expect(canaryRuns(findCanary("L6-golden-guard"), ["vue", "angular"], cases, undefined)).toEqual(
			[
				{ name: "ssr", args: ["--project", "ssr:*"] },
				{ name: "browser-vue", args: ["--project", "browser:vue"] },
				{ name: "browser-angular", args: ["--project", "browser:angular"] },
			],
		);
		// The other canaries run their projects together, the node ones before the page ones (ADR-0129),
		// and a canary of some targets theirs only, among the targets the run selects.
		expect(canaryRuns(findCanary("L13-console-warn"), TARGET_NAMES, cases, shard)).toEqual([
			{ name: "ssr", args: ["--project", "ssr:*", ...filters] },
			{ name: "browser", args: ["--project", "browser:*", ...filters] },
		]);
		expect(canaryRuns(findCanary("L7-wrong-text"), TARGET_NAMES, cases, shard)).toEqual([
			{ name: "browser", args: ["--project", "browser:*", ...filters] },
		]);
		expect(canaryRuns(findCanary("L14-ssr-map-shifted"), TARGET_NAMES, cases, undefined)).toEqual([
			{ name: "ssr", args: ["--project", "ssr:*"] },
		]);
		const qwikOnly = findCanary("L13-qwik-handler-throws");
		expect(canaryRuns(qwikOnly, TARGET_NAMES, cases, undefined)).toEqual([
			{ name: "browser-qwik", args: ["--project", "browser:qwik"] },
		]);
		expect(canaryRuns(qwikOnly, ["vue"], cases, undefined)).toEqual([]);
	});

	it("leave the node projects out with --skip-node, and refuse a canary with nothing else (ADR-0188)", () => {
		expect(parseArguments(["L13-console-warn", "--shard", "2/4", "--skip-node"])).toEqual({
			names: ["L13-console-warn"],
			shard: { index: 2, count: 4 },
			timeLimit: undefined,
			skipNode: true,
		});
		const shard = { index: 2, count: 4 };
		const cases = shardCases(listCases().map(canaryCase), shard);
		const filters = shardFilters(cases, shard);
		const pages = withoutNode(findCanary("L13-console-warn"));
		expect(canaryProjects(pages)).toEqual(["browser"]);
		expect(canaryRuns(pages, TARGET_NAMES, cases, shard)).toEqual([
			{ name: "browser", args: ["--project", "browser:*", ...filters] },
		]);
		// The golden guard's browser evidence is its specs' load failures: it stays.
		expect(canaryProjects(withoutNode(findCanary("L6-golden-guard")))).toEqual(["browser"]);
		expect(() => withoutNode(findCanary("L5-debugger"))).toThrow(/nothing to run/);
	});

	it("judge a shard's node projects on every case, and its page projects on the shard's (ADR-0188)", () => {
		const canary = findCanary("L13-console-warn");
		const corpus = listCases()
			.map(canaryCase)
			.filter((info) => info.spec && info.hasOutput("vue") && info.runs("vue"))
			.slice(0, 4);
		expect(corpus).toHaveLength(4);
		const shard = { index: 2, count: 2 };
		const [first, second, third, fourth] = corpus.map(({ id }) => id);
		const warning = (heading: string) =>
			cellOf({
				status: "fail",
				message: `1 ${heading}:\n  console.warn: [uf canary] L13 in vue`,
			});
		const server = warning("console message(s) during the server render");
		const page = warning("unexpected console message(s)");
		const cells = (ids: ReadonlyArray<string | undefined>, cell: string) =>
			Object.fromEntries(ids.map((id) => [id!, { vue: { L13: cell } }]));
		const run = (
			ssr: ReadonlyArray<string | undefined>,
			browser: ReadonlyArray<string | undefined>,
		) => ({
			status: 1,
			projects: { "ssr:vue": cells(ssr, server), "browser:vue": cells(browser, page) },
		});
		const every = [first, second, third, fourth];
		expect(judgeShard(canary, run(every, [second, fourth]), ["vue"], corpus, shard)).toEqual({
			caught: true,
			problems: [],
			notes: [],
		});
		// A server render of another shard's case is this job's to prove, since no other reads it. The
		// pages caught theirs, and that doesn't make up for it.
		expect(
			judgeShard(canary, run([second, fourth], [second, fourth]), ["vue"], corpus, shard),
		).toEqual({
			caught: false,
			problems: [first, third].map(
				(id) => `vue › ${id} › L13 (ssr:vue): no result, although the canary corrupted the case`,
			),
			notes: [],
		});
		// Nor does a server that caught every case make up for a page that missed one.
		expect(judgeShard(canary, run(every, [second]), ["vue"], corpus, shard)).toEqual({
			caught: false,
			problems: [
				`vue › ${fourth} › L13 (browser:vue): no result, although the canary corrupted the case`,
			],
			notes: [],
		});
		// Without the node projects, the page's verdict stands alone.
		expect(
			judgeShard(withoutNode(canary), run([], [second, fourth]), ["vue"], corpus, shard).caught,
		).toBe(true);
		// What is wrong with the run as a whole is said once.
		expect(judgeShard(canary, { status: 0, projects: undefined }, ["vue"], corpus, shard)).toEqual({
			caught: false,
			problems: ["the run passed", "the run wrote no parity matrix"],
			notes: [],
		});
	});

	// Vitest 5.1 shares one page budget among a group's page projects, and the harness sizes it only
	// in a group of page projects alone: in baseline mode every project is in group 0 (ADR-0129).
	it("never run node and page projects in one Vitest run", () => {
		const page = (project: string) => /^(browser|hydrate)(:|$)/.test(project);
		const shard = { index: 3, count: 3 };
		const cases = shardCases(listCases().map(canaryCase), shard);
		for (const canary of CANARIES) {
			for (const [targets, runShard] of [
				[TARGET_NAMES, undefined],
				[TARGET_NAMES, shard],
				[["vue", "react"], undefined],
			] as const) {
				for (const { name, args } of canaryRuns(canary, targets, cases, runShard)) {
					const projects = args.filter((_, index) => args[index - 1] === "--project");
					expect(new Set(projects.map(page)).size, `${canary.id}: ${name}`).toBe(1);
				}
			}
		}
	});

	it("judge a canary's runs as one: each project's cells, every load failure, a failed status", () => {
		const failure = { project: "browser:vue", file: "cases/a/b/b.test.ts", errors: ["[uf guard]"] };
		const ssr = { status: 1, projects: { "ssr:vue": {} }, loadFailures: [] };
		const browser = { status: 0, projects: { "browser:vue": {} }, loadFailures: [failure] };
		expect(combineRuns([ssr, browser])).toEqual({
			status: 1,
			projects: { "ssr:vue": {}, "browser:vue": {} },
			loadFailures: [failure],
		});
		expect(combineRuns([{ ...ssr, status: 0 }, browser]).status).toBe(0);
		// A run that wrote no matrix, or no list of load failures, leaves the canary without either.
		const unfinished = { status: 1, projects: undefined, loadFailures: undefined };
		expect(combineRuns([ssr, unfinished])).toEqual({
			status: 1,
			projects: undefined,
			loadFailures: undefined,
		});
	});

	it("are selected by id or by layer, and an unknown name or a layer without canaries throws", () => {
		expect(selectCanaries([]).length).toBe(CANARIES.length);
		expect(selectCanaries(["L5", "L13-console-warn"]).map(({ id }) => id)).toEqual([
			"L5-debugger",
			"L5-framework-rule",
			"L13-console-warn",
		]);
		expect(selectCanaries(["L8", "L8-render-nothing"]).map(({ id }) => id)).toEqual([
			"L8-render-nothing",
		]);
		expect(selectCanaries(["L9"]).map(({ id }) => id)).toEqual([
			"L9-unwired-handler",
			"L9-rerender-text",
		]);
		expect(selectCanaries(["L12"]).map(({ id }) => id)).toEqual([
			"L12-client-text",
			"L12-unwired-listener",
		]);
		expect(() => selectCanaries(["L5-lint"])).toThrow(/Unknown canary "L5-lint"/);
	});

	it("L1 turns into an unexpected UF8001 on every target", async () => {
		const result = await compileWith("L1-plugin-throws");
		expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(["UF8001"]);
		expect(result.diagnostics[0]!.target).toBeUndefined();
	});

	it("L1-diagnostic-added adds a UF1201, also to a source that has compile errors", async () => {
		const added = await compileWith("L1-diagnostic-added");
		expect(added.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(["UF1201"]);
		const rejected =
			'import { ref } from "vue";\n\nexport default function A() {\n  return <p />;\n}\n';
		const clean = await compileWith(null, undefined, rejected);
		const corrupted = await compileWith("L1-diagnostic-added", undefined, rejected);
		expect(clean.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(["UF1201"]);
		expect(corrupted.diagnostics.map((diagnostic) => diagnostic.code)).toEqual([
			"UF1201",
			"UF1201",
		]);
		// The case's own diagnostic moves a line down.
		expect(corrupted.diagnostics[1]!.span.start).toBe(
			clean.diagnostics[0]!.span.start + 'import "react";\n'.length,
		);
		// A file that does not parse reports its syntax error alone, a line down: the evidence.
		const unparsed = "export default function A() {\n  return <p>a > b</p>;\n}\n";
		const syntax = await compileWith("L1-diagnostic-added", undefined, unparsed);
		expect(syntax.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(["UF1001"]);
		const { evidence } = findCanary("L1-diagnostic-added");
		const moved =
			'cases/x/__expected__/diagnostics.json differs from this run\'s output:\n-       "line": 2,\n+       "line": 3,';
		expect(evidence.compile!.diagnostics).toSatisfy((pattern: RegExp) => pattern.test(moved));
	});

	it("L1-fix-no-op leaves a fix's diagnostic in place, on the cases whose diagnostics have a fix", async () => {
		// `className` is UF3004, with a safe fix that renames it to `class`.
		const fixable =
			'export default function Badge() {\n  return <p className="badge">New</p>;\n}\n';
		const { diagnostics } = await compileWith(null, undefined, fixable);
		const recompile = async (fixed: string) =>
			(await compileWith(null, undefined, fixed)).diagnostics;
		expect(diagnostics.map((diagnostic) => diagnostic.code)).toEqual(["UF3004"]);
		for (const target of TARGET_NAMES) {
			const corrupted = canaryFixes("L1-fix-no-op", fixture(true), target, fixable, diagnostics);
			// The diagnostics themselves are unchanged, so diagnostics.json still matches.
			expect(corrupted.map(({ fixes: _fixes, ...rest }) => rest)).toEqual(
				diagnostics.map(({ fixes: _fixes, ...rest }) => rest),
			);
			await expect(checkFixes(fixable, corrupted, target, recompile)).rejects.toThrow(
				/^Applying the fixes of UF3004 does not recompile clean:\n[\s\S]*\+ UF3004 /,
			);
			await expect(
				checkFixes(fixable, diagnostics, target, recompile),
				"the fix the canary corrupts works",
			).resolves.toBeUndefined();
		}
		expect(canaryFixes("L1-fix-no-op", fixture(false), "vue", fixable, diagnostics)).toBe(
			diagnostics,
		);
		expect(canaryFixes(null, fixture(true), "vue", fixable, diagnostics)).toBe(diagnostics);
		expect(canaryFixes("L7-wrong-text", fixture(true), "vue", fixable, diagnostics)).toBe(
			diagnostics,
		);
	});

	it("L2-nondeterministic gives two compiles of one source different output", async () => {
		const [first, second] = await Promise.all([
			compileWith("L2-nondeterministic"),
			compileWith("L2-nondeterministic"),
		]);
		for (const target of TARGET_NAMES) {
			expect(nondeterminism(first, second, target), target).toMatch(/^Compiling twice/);
		}
	});

	it("L2-unformatted output is not a fixed point of the formatter, on every target", async () => {
		const result = await compileWith("L2-unformatted");
		// Without the format step, Angular's shared fallthrough modules print as the target writes
		// them, whose import and type lines run past the formatter's width (ADR-0121).
		const helpers: Partial<Record<TargetName, Array<string>>> = {
			angular: ["Fallthrough.ts", "Listeners.ts"],
		};
		for (const target of TARGET_NAMES) {
			expect(await formattingProblems(target, result.outputs[target]!), target).toEqual([
				expect.stringMatching(/ is not formatted idempotently:/),
				...(helpers[target] ?? []).map(
					(file) =>
						expect.stringMatching(
							new RegExp(
								`^${target}/_unframework/${file.replace(".", String.raw`\.`)} is not formatted idempotently:`,
							),
						) as unknown,
				),
			]);
		}
	});

	// L9-unwired-handler's corruption needs a listener, and L10-stylesheet-rule-dropped's a sheet,
	// which the fixture has none of: each has a test of its own below.
	it.each(
		CANARIES.filter(
			(canary) =>
				canary.layer !== "L1" &&
				// It slows the compile and leaves the output alone: a test of its own below.
				canary.id !== "L15-slow-compile" &&
				// It corrupts a map, after the compile: a test of its own below.
				canary.id !== "L14-map-shifted" &&
				// They corrupt the maps of served modules, not the compile: tests of their own above.
				canary.servedMap === undefined &&
				canary.id !== "L9-unwired-handler" &&
				canary.id !== "L12-unwired-listener" &&
				canary.id !== "L10-stylesheet-rule-dropped",
		),
	)("$id changes the output of every target it corrupts, without plugin errors", async (canary) => {
		const clean = await compileWith(null);
		for (const target of TARGET_NAMES) {
			const corrupted = await compileWith(canary.id, target);
			expect(corrupted.diagnostics.filter((diagnostic) => diagnostic.code === "UF8001")).toEqual(
				[],
			);
			if (!corruptedTargets(canary).includes(target)) {
				expect(corrupted.outputs[target], target).toEqual(clean.outputs[target]);
			} else {
				expect(corrupted.outputs[target], target).not.toEqual(clean.outputs[target]);
			}
		}
	});

	it("L2-output-edited leaves the IR alone, so only the golden comparison can catch it", async () => {
		const clean = await compileWith(null);
		const corrupted = await compileWith("L2-output-edited");
		expect(corrupted.ir).toEqual(clean.ir);
		expect(corrupted.outputs).not.toEqual(clean.outputs);
	});

	// A styled component's files end with its scoped sheet (ADR-0063), which has no template or
	// script to corrupt: a hook that threw on it would become a UF8001, and the compiler would
	// emit the module uncorrupted.
	it("corrupt a styled component's own files and leave its emitted sheet as it was", async () => {
		const dir = join(CASES_DIR, "styles", "scoped-basics");
		const text = readFileSync(join(dir, "Badge.uf.tsx"), "utf8");
		const compileStyled = (id: string | null, target: TargetName) =>
			compile(canarySource(id, text), {
				filename: "styles/scoped-basics/Badge.uf.tsx",
				targets: [target],
				resolve: caseResolver({ dir }, CASES_DIR),
				plugins: canaryPlugins(id, target),
				format: canaryFormats(id),
			});
		const hooked = CANARIES.filter(
			(canary) => canary.plugin && "output" in canary.plugin() && !canary.sheets,
		);
		expect(hooked.length).toBeGreaterThan(0);
		for (const canary of hooked) {
			for (const target of TARGET_NAMES.filter(
				(name) => corrupts(canary, name) && !(canary.followersOnly && name === REFERENCE),
			)) {
				const where = `${canary.id} on ${target}`;
				const clean = await compileStyled(null, target);
				const corrupted = await compileStyled(canary.id, target);
				expect(
					corrupted.diagnostics.map(({ code }) => code),
					where,
				).not.toContain("UF8001");
				const sheet = (result: CompileResult) =>
					result.outputs[target]?.find(({ path }) => path === "Badge.uf.tsx.css");
				expect(sheet(corrupted), where).toEqual(sheet(clean));
				expect(sheet(clean), where).toBeDefined();
			}
		}
	});

	// ADR-0063: every target's sheet loads from the compile's output, so the hook corrupts each
	// copy, Angular's `styleUrl` included (the unplugin's `getSheet`).
	it("L10-stylesheet-rule-dropped drops a rule of each styled case's sheet, on the followers only", async () => {
		const styled = listCases().filter((info) => canaryCase(info).styled);
		// The scoping corpus, the Styleframe cases with a sheet of their own (ADR-0064), a teleport
		// root's sheet (ADR-0098), the transition cases, whose sheets declare their classes
		// (ADR-0100), and the one parent whose sheet reaches a `<component is>` root (ADR-0119).
		const areas = ["styles", "styleframe", "teleport", "transitions"];
		for (const { id } of styled) {
			const area = id.split("/")[0]!;
			expect([...areas, "fallthrough/dynamic-root"], id).toContain(
				areas.includes(area) ? area : id,
			);
		}
		expect(styled.length).toBeGreaterThanOrEqual(15);
		/** The cases a sheet of which the reference emitted. */
		const sheets = new Set<string>();
		for (const info of styled) {
			for (const { source, filename } of info.sources) {
				const text = readFileSync(source, "utf8");
				const compileStyled = (id: string | null, target: TargetName) =>
					compile(text, {
						filename,
						targets: [target],
						resolve: caseResolver(info, CASES_DIR),
						plugins: canaryPlugins(id, target),
					});
				for (const target of TARGET_NAMES) {
					const where = `${filename} on ${target}`;
					const clean = await compileStyled(null, target);
					const corrupted = await compileStyled("L10-stylesheet-rule-dropped", target);
					expect(corrupted.diagnostics, where).toEqual(clean.diagnostics);
					const part = (result: CompileResult, sheet: boolean) =>
						result.outputs[target]!.filter(({ path }) => path.endsWith(".css") === sheet);
					expect(part(corrupted, false), where).toEqual(part(clean, false));
					const [sheet, ...more] = part(clean, true);
					expect(more, where).toEqual([]);
					if (!sheet) {
						continue;
					}
					if (target === REFERENCE) {
						sheets.add(info.id);
					}
					const [dropped] = part(corrupted, true);
					if (target === REFERENCE) {
						expect(dropped, where).toEqual(sheet);
					} else {
						expect(dropped?.contents, where).toBe(dropFirstRule(sheet));
						expect(dropped?.contents, where).not.toBe(sheet.contents);
					}
				}
			}
		}
		expect(sheets.size).toBe(styled.length);
	});

	it("drops the first style rule outside @keyframes, inside an at-rule block too", () => {
		const drop = (contents: string) => dropFirstRule({ path: "A.uf.tsx.css", contents });
		expect(drop(".a { color: red; }\n\n.b { margin: 0; }\n")).toBe(".b { margin: 0; }\n");
		// Its comment stays, as a comment holding a brace or a string does.
		expect(drop('/* { */\n.a[title="}"] { content: "}"; }\n.b { margin: 0; }\n')).toBe(
			"/* { */\n.b { margin: 0; }\n",
		);
		expect(drop("@layer a, b;\n\n@layer b {\n  .a { color: red; }\n  .b { margin: 0; }\n}\n")).toBe(
			"@layer a, b;\n\n@layer b {\n  .b { margin: 0; }\n}\n",
		);
		expect(
			drop(
				"@keyframes spin {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}\n.a { color: red; }\n",
			),
		).toBe("@keyframes spin {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}\n");
		expect(() => drop("@keyframes spin {\n  to { opacity: 1; }\n}\n")).toThrow(
			/no style rule outside @keyframes/,
		);
	});

	it("needs the project's target for a canary that spares the reference", () => {
		expect(() => canaryPlugins("L10-root-hidden")).toThrow(/needs the project's target/);
		expect(canaryPlugins("L10-root-hidden", REFERENCE)).toEqual([]);
	});

	it("spares a case's own reference where a canary spares the reference (ADR-0057)", async () => {
		const compileAs = (references: Record<string, string>) =>
			compile(source, {
				filename,
				targets: ["react"],
				plugins: canaryPlugins("L10-root-hidden", "react", references),
				format: false,
			});
		const clean = await compile(source, { filename, targets: ["react"], format: false });
		const spared = await compileAs({ [filename.slice(0, filename.lastIndexOf("/"))]: "react" });
		expect(spared.outputs).toEqual(clean.outputs);
		const other = await compileAs({ "forms/elsewhere": "react" });
		expect(other.outputs).not.toEqual(clean.outputs);
	});

	it("L13 and L5-debugger put their statement in every target's render path", async () => {
		const result = await compileWith("L13-console-warn");
		const contents = (target: string) => result.outputs[target]![0]!.contents;
		expect(contents("react")).toMatch(
			/\.\.\.attributes\n\}: TaskListProps & TaskListAttributes\) \{\n {2}console\.warn\("\[uf canary\] L13 in react"\);/,
		);
		expect(contents("solid")).toMatch(
			/function TaskList\(\n {2}rawProps: TaskListProps &\n {4}Omit<ComponentProps<"section">, [^\n]*> & \{\n {6}style\?: JSX\.CSSProperties;\n {4}\},\n\) \{\n {2}console\.warn/,
		);
		expect(contents("qwik")).toMatch(
			/component\$<\n {2}TaskListProps &\n {4}Omit<PropsOf<"section">, [^\n]*> & \{\n {6}class\?: ClassList;\n {6}style\?: CSSProperties;\n {4}\}\n>\(\n {2}\(\{\n[\s\S]*?\n {4}\.\.\.attributes\n {2}\}\) => \{\n {4}console\.warn/,
		);
		expect(contents("vue")).toMatch(/<script setup lang="ts">\nconsole\.warn/);
		expect(contents("svelte")).toMatch(/<script lang="ts">\n {2}console\.warn/);
		expect(contents("angular")).toMatch(
			/export default class TaskList \{\n {2}constructor\(\) \{\n {4}console\.warn/,
		);
		expect(contents("astro")).toMatch(
			/^---\nconsole\.warn\("\[uf canary\] L13 in astro"\);\nimport type \{ HTMLAttributes \} from "astro\/types";\n\nexport interface Task \{/,
		);
		const debug = await compileWith("L5-debugger");
		for (const target of TARGET_NAMES) {
			expect(debug.outputs[target]![0]!.contents.match(/\bdebugger;/g), target).toHaveLength(1);
		}
	});

	it("L13-qwik-handler-throws gives Qwik's component a leaf with a throwing document listener, and changes no other target", async () => {
		const clean = await compileWith(null);
		const result = await compileWith("L13-qwik-handler-throws", "qwik");
		const contents = result.outputs.qwik![0]!.contents;
		const leaf = [
			"const UfCanaryLeafTaskList = component$(() => {",
			"  useOnDocument(",
			'    ["click", "pointerover", "keydown", "input", "focusin", "wheel"],',
			"    $(async () => {",
			"      await new Promise((resolve) => setTimeout(resolve));",
			'      throw new Error("[uf canary] L13 in qwik");',
			"    }),",
			"  );",
			"  return null;",
			"});",
			"",
		].join("\n");
		// The import names what the leaf calls, after the names it had; the leaf follows the
		// component, which renders it after its root, in a fragment.
		const qwikImport = /^import \{[^}]*\} from "@qwik\.dev\/core";$/m;
		const names = (code: string) =>
			qwikImport
				.exec(code)![0]
				.replaceAll(/^import \{|\} from[\s\S]*$/g, "")
				.split(",")
				.map((name) => name.trim())
				.filter(Boolean);
		const cleanQwik = clean.outputs.qwik![0]!.contents;
		expect(names(contents)).toEqual([...names(cleanQwik), "$", "useOnDocument"]);
		expect(contents.endsWith(`\n\n${leaf}`)).toBe(true);
		expect(contents).toMatch(
			/return \(\n {6}<>\n {8}<section\b[\s\S]*<\/section>\n {8}<UfCanaryLeafTaskList \/>\n {6}<\/>\n {4}\);/,
		);
		// Nothing else changed: the component's own code is as it was, a level deeper.
		expect(
			trimmedLines(
				contents
					.replace(`\n${leaf}`, "")
					.replace(qwikImport, qwikImport.exec(cleanQwik)![0])
					.replace(/\n {6}<>\n/, "\n")
					.replace(/\n {8}<UfCanaryLeafTaskList \/>\n {6}<\/>\n/, "\n"),
			),
		).toEqual(trimmedLines(cleanQwik));
		expect(canaryPlugins("L13-qwik-handler-throws", "react")).toEqual([]);
		for (const target of TARGET_NAMES.filter((name) => name !== "qwik")) {
			const other = await compileWith("L13-qwik-handler-throws", target);
			expect(other.outputs[target], target).toEqual(clean.outputs[target]);
		}
	});

	it("adds a name to Qwik's import only where it lacks it, in a multi-line import too", () => {
		const file = (contents: string) => ({ path: "A.tsx", contents });
		expect(
			withQwikImports(file('import { $, type QRL, component$ } from "@qwik.dev/core";\n'), [
				"$",
				"useOnDocument",
			]),
		).toBe('import { $, type QRL, component$, useOnDocument } from "@qwik.dev/core";\n');
		expect(
			withQwikImports(
				file('import {\n  component$,\n  useSignal,\n} from "@qwik.dev/core";\nconst a = 1;\n'),
				["$"],
			),
		).toBe('import { component$, useSignal, $ } from "@qwik.dev/core";\nconst a = 1;\n');
		expect(() => withQwikImports(file("export {};\n"), ["$"])).toThrow(
			/A\.tsx \(qwik\) has no value import from "@qwik\.dev\/core"/,
		);
	});

	it("L5-framework-rule writes its framework's forbidden idiom on the root element", async () => {
		const result = await compileWith("L5-framework-rule");
		const root = (target: string) =>
			/<section\b[^>]*>/.exec(result.outputs[target]![0]!.contents)?.[0];
		expect(root("react")).toMatch(/^<section\s+class="uf-canary"\s+className=/);
		expect(root("solid")).toMatch(/^<section\s+className="uf-canary"\s+class=/);
		// Qwik's root also takes the fallthrough `class` and `style` (ADR-0054): oxfmt breaks it.
		expect(root("qwik")).toMatch(/^<section\s+className="uf-canary"\s+class=/);
		expect(root("vue")).toMatch(/^<section :title.uf="'uf-canary'" class=/);
		// Svelte's and Astro's roots also spread their styled parents' scope attributes (ADR-0063):
		// the tag breaks.
		expect(root("svelte")).toMatch(/^<section style:uf-canary="1"\s+class=/);
		expect(root("angular")).toMatch(/^<section \*ngIf="true"\s+class=/);
		expect(root("astro")).toMatch(/^<section set:text="uf-canary"\s+class:list=/);
	});

	it("L4-consumer types each target's props `any` where its consumers' checker reads them", async () => {
		const result = await compileWith("L4-consumer");
		// The exported types are widened too, as the test of `types/exported-types` proves.
		const lines = (target: string) =>
			result.outputs[target]![0]!.contents.split("\n").filter(widenedProps);
		expect(lines("react")).toEqual(["}: any) {"]);
		expect(result.outputs.react![0]!.contents).toMatch(
			/^export default function TaskList\(\{\n[\s\S]*?\n\}: any\) \{$/m,
		);
		expect(lines("solid")).toEqual(["export default function TaskList(rawProps: any) {"]);
		expect(lines("qwik")).toEqual(["export default component$<any>("]);
		expect(lines("vue")).toEqual([
			'const { title = "Tasks (today)", tasks, done, tone = "info" } = defineProps<Record<string, any>>();',
		]);
		// The pattern runs over several lines, beside the fallthrough props (ADR-0054).
		expect(lines("svelte")).toEqual(["  }: any = $props();"]);
		expect(lines("astro")).toEqual(["type Props = any;"]);
		// The fallthrough inputs a parent binds on the host too (ADR-0118). The scope and fallthrough
		// directives are shared helper modules, apart from the component's file (ADR-0121).
		expect(lines("angular")).toEqual([
			'  readonly title = input<any>("Tasks (today)", {',
			"  readonly tasks = input.required<any>();",
			"  readonly done = input.required<any>();",
			'  readonly tone = input<any>("info", {',
			"  readonly class = input<any>();",
			"  readonly style = input<any>();",
			"  readonly ufAttributes = input<any>();",
			"  readonly ufListeners = input<any>();",
		]);
	});

	it("L4-consumer turns off the attributes Vue's checker types from the root, or a `$attrs` element", async () => {
		// vue-tsc's `fallthroughAttributes` would check a declared prop the root also takes, and a
		// misspelt one, against the root's attributes (ADR-0118).
		const vue = async (input: string) =>
			(await compileWith("L4-consumer", "vue", input)).outputs.vue![0]!.contents;
		const card = await vue(source);
		expect(card).toMatch(
			/^<script setup lang="ts">\ndefineOptions\(\{ inheritAttrs: false \}\);$/m,
		);
		expect(card.match(/defineOptions/g)).toHaveLength(1);
		// Options it already declares take it, once.
		const recursive = await vue(
			"export default function TaskList({ depth }: { depth: number }) {\n  return <ul>{depth > 0 ? <TaskList depth={depth - 1} /> : <li>Leaf</li>}</ul>;\n}\n",
		);
		expect(recursive).toContain('defineOptions({ inheritAttrs: false, name: "TaskList" });');
		expect(recursive.match(/defineOptions/g)).toHaveLength(1);
		// A rest spread on the root binds `$attrs`, which vue-tsc types from as from a root, and
		// already turns fallthrough off.
		const rest = await vue(
			'import { defineOptions } from "@uxfront/unframework";\n\nexport default function TaskList({ label, ...rest }: { label: string }) {\n  defineOptions({ inheritAttrs: false });\n  return <input aria-label={label} {...rest} />;\n}\n',
		);
		expect(rest).toContain('v-bind="{ ...$attrs }"');
		expect(rest).not.toContain('v-bind="$attrs"');
		expect(rest.match(/inheritAttrs: false/g)).toHaveLength(1);
		// An output it widens nothing in stays as it is.
		const plain = "export default function A() {\n  return <p>Hello</p>;\n}\n";
		expect(await vue(plain)).toBe(
			(await compileWith(null, "vue", plain)).outputs.vue![0]!.contents,
		);
	});

	it("L4-consumer types each target's events `any` too, on a case whose consumers misuse one", async () => {
		// The canary's evidence needs one unmet directive per cell, which the prop fixtures give
		// alone: only this test proves the events are widened.
		const info = listCases().find(({ id }) => id === "events/emit-payloads")!;
		const lines = async (target: TargetName) => {
			const { outputs } = await compile(readFileSync(info.source, "utf8"), {
				filename: info.filename,
				targets: [target],
				plugins: canaryPlugins("L4-consumer", target),
			});
			return outputs[target]![0]!.contents.split("\n").filter(widenedProps);
		};
		expect(await lines("react")).toEqual(["}: any) {"]);
		const { outputs: react } = await compile(readFileSync(info.source, "utf8"), {
			filename: info.filename,
			targets: ["react"],
			plugins: canaryPlugins("L4-consumer", "react"),
		});
		expect(react.react![0]!.contents).toMatch(
			/^export default function FileRow\(\{\n[\s\S]*?\n\}: any\) \{$/m,
		);
		expect(await lines("solid")).toEqual(["export default function FileRow(props: any) {"]);
		expect(await lines("qwik")).toEqual(["export default component$<any>("]);
		expect(await lines("vue")).toEqual([
			"const { path, size } = defineProps<Record<string, any>>();",
			"const emit = defineEmits<Record<string, any[]>>();",
		]);
		expect(await lines("svelte")).toEqual(["  }: any = $props();"]);
		expect(await lines("astro")).toEqual(["type Props = any;"]);
		expect(await lines("angular")).toEqual([
			"  readonly path = input.required<any>();",
			"  readonly size = input.required<any>();",
			"  readonly class = input<any>();",
			"  readonly style = input<any>();",
			"  readonly ufAttributes = input<any>();",
			"  readonly ufListeners = input<any>();",
			"  readonly refresh = output<any>();",
			"  readonly open = output<any>();",
			"  readonly move = output<any>();",
			"  readonly pick = output<any>();",
			"  readonly share = output<any>();",
		]);
	});

	it("L4-consumer types a Vue model `any` too, on a case whose consumers misuse one", async () => {
		// As for the events: the prop fixtures meet the evidence alone, so only this test proves
		// the models are widened.
		const info = listCases().find(({ id }) => id === "models/component")!;
		const stepper = info.sources.find(({ filename }) => filename.endsWith("/Stepper.uf.tsx"))!;
		const { outputs } = await compile(readFileSync(stepper.source, "utf8"), {
			filename: stepper.filename,
			targets: ["vue"],
			plugins: canaryPlugins("L4-consumer", "vue"),
		});
		expect(outputs.vue![0]!.contents.split("\n").filter((line) => /\bany\b/.test(line))).toEqual([
			"const { label } = defineProps<Record<string, any>>();",
			'const value = defineModel<any>("value", { default: 0 });',
		]);
	});

	it("L4-consumer types a module's exported types `any`, on a case whose consumers misuse one", async () => {
		// The type directives of `types/exported-types` (ADR-0068): the props type and a type no
		// component reaches, each declared `any` where the source declares it.
		const info = listCases().find(({ id }) => id === "types/exported-types")!;
		const { outputs } = await compile(readFileSync(info.source, "utf8"), {
			filename: info.filename,
			targets: ["vue"],
			plugins: canaryPlugins("L4-consumer", "vue"),
		});
		expect(outputs.vue![0]!.contents.split("\n").filter((line) => /\bany\b/.test(line))).toEqual([
			"export type ButtonTone = any;",
			"export type ButtonSize = any;",
			"export type ButtonProps = any;",
			'const { label, tone = "primary" } = defineProps<Record<string, any>>();',
		]);
	});

	it("finds a generic Qwik component's body and types its props `any`", async () => {
		// Qwik's generic arrow (ADR-0068): its props type is the parameter's, not a type argument.
		const info = listCases().find(({ id }) => id === "generics/list")!;
		const { outputs } = await compile(readFileSync(info.source, "utf8"), {
			filename: info.filename,
			targets: ["qwik"],
			plugins: canaryPlugins("L4-consumer", "qwik"),
		});
		expect(outputs.qwik![0]!.contents.split("\n").filter(widenedProps)).toEqual([
			"  <T,>({ label, items, selected, class: className, style, ...attributes }: any) => {",
		]);
		expect(
			mismatchClosingTag({
				path: "List.tsx",
				contents:
					"export default component$(\n  <T extends { on: () => void }>({ items }: { items: T[] }) => {\n    return <ul>{items.length}</ul>;\n  },\n);\n",
			}),
		).toBe(
			"export default component$(\n  <T extends { on: () => void }>({ items }: { items: T[] }) => {\n    return <ul>{items.length}</span>;\n  },\n);\n",
		);
	});

	it("widens an exported interface, a type alias and a type re-export, keeping type parameters", () => {
		const widened = anyExportedTypes(
			[
				'import type { Item, Tone } from "./types";',
				'export type { Tone, Size as ButtonSize } from "./types";',
				"export interface ListProps<T extends { id: string } = Item> extends Base<T> {",
				"  items: T[];",
				"  pick?: (item: T) => void;",
				"}",
				'export type Picked = Pick<Item, "id" | "label"> &',
				"  Readonly<{ select: () => void }>;",
				"type Local = string;",
			].join("\n"),
		);
		expect(widened.split("\n")).toEqual([
			'import type { Item } from "./types";',
			"export type Tone = any;",
			"export type ButtonSize = any;",
			"export type ListProps<T extends { id: string } = Item> = any;",
			"export type Picked = any;",
			"type Local = string;",
		]);
	});

	it("L4-consumer applies to the cases with consumer fixtures, on each target that has them", () => {
		const canary = findCanary("L4-consumer");
		const [withFixtures, without] = ["events/emit-payloads", "basics/hello"].map((id) =>
			canaryCase(listCases().find((info) => info.id === id)!),
		);
		for (const target of TARGET_NAMES) {
			expect(canary.appliesTo!(withFixtures!, target), target).toBe(true);
			expect(canary.appliesTo!(without!, target), target).toBe(false);
		}
	});

	it("L4-consumer's evidence is an unmet directive, declared in a .uf.tsx or a .ts module", () => {
		const evidence = findCanary("L4-consumer").evidence.toolchain!["consumer check"] as RegExp;
		const unmet = (at: string) =>
			`tests/toolchains/react/consumers/types/shared-type/MisuseType.tsx:4: expected TS2322 for Badge.type:Tone (${at}), got none`;
		expect(unmet("Badge.uf.tsx:3")).toMatch(evidence);
		// A type re-exported from the case's shared module is declared there (ADR-0068).
		expect(unmet("types.ts:2")).toMatch(evidence);
		expect(unmet("types.d.mts:2")).not.toMatch(evidence);
		expect(
			"tests/toolchains/react/consumers/types/shared-type/MisuseType.tsx:4: unexpected TS2322 Type 'number' is not assignable.",
		).not.toMatch(evidence);
	});

	it("L10-root-inverted styles the root element in each target's own syntax", async () => {
		for (const target of TARGET_NAMES.filter((name) => name !== REFERENCE)) {
			const { outputs } = await compileWith("L10-root-inverted", target);
			const contents = outputs[target]![0]!.contents;
			expect(contents.match(/invert\(0\.8\)/g), target).toHaveLength(1);
			// Angular binds the root's style, so that it can merge the consumer's (ADR-0056). React's,
			// Qwik's and Astro's roots also take a consumer's style, after their own (ADR-0054).
			const spread =
				target === "react" || target === "qwik"
					? String.raw`, \.\.\.style`
					: target === "astro"
						? String.raw`(?:, \.\.\.\w+)?`
						: "";
			expect(contents, target).toMatch(
				target === "angular"
					? /<section\b[^>]*\[style\]="\{ filter: 'invert\(0\.8\)'/
					: new RegExp(
							`<section\\b[^>]*\\bstyle=(?:"filter: invert\\(0\\.8\\)"|\\{\\{ filter: "invert\\(0\\.8\\)"${spread} \\}\\}|\\{mergeStyle\\(\\{ filter: "invert\\(0\\.8\\)" \\}, style\\)\\}|\\{\\{ \\.\\.\\.\\{ filter: "invert\\(0\\.8\\)" \\}, \\.\\.\\.props\\.style \\}\\})`,
						),
			);
		}
	});

	it("L15-slow-compile slows only its own case's compile, and changes no output", async () => {
		const compileAt = async (at: string) => {
			const started = performance.now();
			const result = await compile(source, {
				filename: at,
				targets: ["vue"],
				plugins: canaryPlugins("L15-slow-compile"),
			});
			return { result, elapsed: performance.now() - started };
		};
		const slowed = await compileAt("basics/nested-and-void/TaskList.uf.tsx");
		const spared = await compileAt("basics/hello/TaskList.uf.tsx");
		expect(slowed.elapsed).toBeGreaterThanOrEqual(500);
		expect(spared.elapsed).toBeLessThan(500);
		const clean = await compile(source, {
			filename: "basics/nested-and-void/TaskList.uf.tsx",
			targets: ["vue"],
		});
		expect(slowed.result.outputs).toEqual(clean.outputs);
		const canary = findCanary("L15-slow-compile");
		const named = (id: string) => ({ ...fixture(false), id });
		expect(canary.appliesTo!(named("basics/nested-and-void"), "vue")).toBe(true);
		expect(canary.appliesTo!(named("basics/hello"), "vue")).toBe(false);
	});

	it("L15-output-bloat keeps its string through the minifier, and grows a file by its length", async () => {
		const corrupted = await compileWith("L15-output-bloat", "react");
		const clean = await compileWith(null, "react");
		const [before] = clean.outputs.react!;
		const [after] = corrupted.outputs.react!;
		expect(after!.contents.length).toBeGreaterThan(before!.contents.length * 1.9);
		// Every file of the compile, its shared helper modules included (ADR-0121), as L15 bundles
		// a case's tree.
		const size = (files: ReadonlyArray<OutputFile>) =>
			bundleSize(files.map((file) => [{ path: `/case/${file.path}`, contents: file.contents }]));
		const [grown, base] = await Promise.all([
			size(corrupted.outputs.react!),
			size(clean.outputs.react!),
		]);
		expect(grown.raw).toBeGreaterThan(base.raw * 1.05);
		expect(grown.gzip).toBeGreaterThan(base.gzip * 1.05);
	});

	// A component's root inside another's is inverted twice: the filter must not undo itself,
	// or a child that holds all the parent's ink renders the reference's pixels.
	it("L10-root-inverted changes a pixel that a nested root inverts twice", async () => {
		const root = await corruptedRoot(
			"L10-root-inverted",
			"export default function Tag() {\n  return <span>a</span>;\n}\n",
		);
		const [filter] = declarationsOf(root);
		const amount = Number(/^filter: invert\(([\d.]+)\)$/.exec(filter!)![1]);
		// The filter's per-channel function (Filter Effects 1, `invert()`).
		const invert = (channel: number) => amount * (1 - channel) + (1 - amount) * channel;
		for (const channel of [0, 1]) {
			expect(invert(invert(channel))).not.toBeCloseTo(channel, 2);
		}
	});

	describe("on roots that already set what they set", () => {
		const styled =
			'export default function Tag({ label }: { label: string }) {\n  return (\n    <span role="note" style={{ display: "inline-block", filter: "none" }}>\n      {label}\n    </span>\n  );\n}\n';
		const icon =
			'export default function Icon({ label }: { label: string }) {\n  return (\n    <svg role="img" viewBox="0 0 24 24">\n      <title>{label}</title>\n      <circle cx="12" cy="12" r="10" />\n    </svg>\n  );\n}\n';
		it("replace the root's role, on an <svg> root too", async () => {
			for (const input of [styled, icon]) {
				const root = await corruptedRoot("L11-invalid-role", input);
				const roles = root.attributes.filter(
					(attribute) =>
						(attribute.kind === "Static" || attribute.kind === "Bound") &&
						attribute.name === "role",
				);
				expect(roles, root.tag).toEqual([
					expect.objectContaining({ kind: "Static", value: "uf-canary" }),
				]);
			}
		});

		it("replace the root's own declaration of the property they style", async () => {
			const hidden = await corruptedRoot("L10-root-hidden", styled);
			const inverted = await corruptedRoot("L10-root-inverted", styled);
			expect(declarationsOf(hidden)).toEqual(["filter: none", "display: none"]);
			expect(declarationsOf(inverted)).toEqual(["display: inline-block", "filter: invert(0.8)"]);
			// An <svg> takes no `hidden`: it is hidden by a style of its own.
			expect(declarationsOf(await corruptedRoot("L10-root-hidden", icon))).toEqual([
				"display: none",
			]);
		});
	});

	describe("the text canaries", () => {
		it("append to the root's text, where every render shows it", async () => {
			expect(await markedElements(source)).toEqual(["section"]);
		});

		it("reach the first element that holds text: an SVG <title>, a table's cell", async () => {
			const icon =
				'export default function Icon({ label }: { label: string }) {\n  return (\n    <svg role="img" viewBox="0 0 24 24">\n      <circle cx="12" cy="12" r="10" />\n      <title>{label}</title>\n    </svg>\n  );\n}\n';
			expect(await markedElements(icon)).toEqual(["title"]);
			const table =
				"export default function Scores({ score }: { score: number }) {\n  return (\n    <table>\n      <tbody>\n        <tr>\n          <td>{score}</td>\n        </tr>\n      </tbody>\n    </table>\n  );\n}\n";
			expect(await markedElements(table)).toEqual(["td"]);
		});

		it("mark every branch of a root fragment whose roots all sit in branches", async () => {
			const branches =
				"export default function State({ on }: { on: boolean }) {\n  return <>{on ? <b>On</b> : <i>Off</i>}</>;\n}\n";
			expect(await markedElements(branches)).toEqual(["b", "i"]);
		});

		it("leave a component that renders no text at all to the component that renders it", async () => {
			const field =
				"export default function Field({ label }: { label: string }) {\n  return <input aria-label={label} />;\n}\n";
			for (const id of ["L6-wrong-text", "L7-wrong-text", "L12-client-text"]) {
				const { diagnostics, outputs } = await compileWith(id, "vue", field);
				expect(diagnostics, id).toEqual([]);
				expect(outputs.vue![0]!.contents, id).not.toContain("(canary)");
			}
			// Text beside it, or in a branch, may render: the canary must find it, or fail.
			const labelled =
				"export default function Field({ label }: { label: string }) {\n  return (\n    <>\n      <input />\n      {label}\n    </>\n  );\n}\n";
			const { diagnostics } = await compileWith("L6-wrong-text", "vue", labelled);
			expect(diagnostics.map(({ code, message }) => [code, message])).toEqual([
				["UF8001", expect.stringMatching(/Field renders no element that can hold text/)],
			]);
		});

		it("merge with the text the element ends with, so no two texts are adjacent", async () => {
			const { ir, outputs } = await compileWith(
				"L6-wrong-text",
				"vue",
				"export default function A() {\n  return <p>Hello</p>;\n}\n",
			);
			expect(rootElement(ir).children).toEqual([
				expect.objectContaining({ kind: "Text", value: "Hello (canary)" }),
			]);
			expect(outputs.vue![0]!.contents).toContain("<p>Hello (canary)</p>");
		});
	});

	it("L8-render-nothing renders an empty element and keeps only the prop bindings", async () => {
		const { ir, diagnostics } = await compileWith("L8-render-nothing");
		expect(diagnostics).toEqual([]);
		const component = ir!.components[0]!;
		expect(component.render).toMatchObject({
			kind: "Element",
			tag: "div",
			attributes: [],
			children: [],
		});
		expect(component.bindings.map(({ kind }) => kind)).toEqual(["prop", "prop", "prop", "prop"]);
		expect(component.props.map(({ name }) => name)).toEqual(["title", "tasks", "done", "tone"]);
		expect(component.setup).toEqual([]);
	});

	it("L8-render-nothing drops the setup but keeps the events and their binding", () => {
		// What it does to a component with setup and events, on an IR of the shape the analyser
		// makes (the plugin reads the kinds only).
		const module = {
			irVersion: 1,
			file: "a/b/C.uf.tsx",
			exports: [],
			types: [],
			components: [
				{
					name: "C",
					span: { start: 0, end: 1 },
					props: [],
					types: [],
					emits: { binding: "emit@1", events: [] },
					bindings: [
						{ id: "label@0", name: "label", kind: "prop" },
						{ id: "emit@1", name: "emit", kind: "emit" },
						{ id: "count@2", name: "count", kind: "state" },
						{ id: "add@3", name: "add", kind: "localFn" },
					],
					setup: [{ kind: "State", binding: "count@2" }],
					render: {
						kind: "Element",
						tag: "p",
						attributes: [],
						children: [],
						span: { start: 0, end: 1 },
					},
				},
			],
		} as unknown as UfModule;
		const plugin = findCanary("L8-render-nothing").plugin!();
		const corrupted = (plugin.ir as (module: UfModule) => UfModule)(module).components[0]!;
		expect(corrupted.setup).toEqual([]);
		expect(corrupted.emits).toEqual(module.components[0]!.emits);
		expect(corrupted.bindings.map(({ id }) => id)).toEqual(["label@0", "emit@1"]);
	});

	it("L9-unwired-handler removes every element listener, in branches and lists too", () => {
		const listener = (event: string) => ({
			kind: "Event",
			event,
			handler: { kind: "Function", binding: "add@3", span: { start: 0, end: 1 } },
			span: { start: 0, end: 1 },
		});
		const element = (tag: string, attributes: Array<unknown>, children: Array<unknown> = []) => ({
			kind: "Element",
			tag,
			attributes,
			children,
			span: { start: 0, end: 1 },
		});
		const title = { kind: "Static", name: "title", value: "t", span: { start: 0, end: 1 } };
		const render = element(
			"div",
			[listener("click"), title],
			[
				element("button", [listener("keydown")]),
				{
					kind: "If",
					branches: [
						{ children: [element("input", [listener("input")])], span: { start: 0, end: 1 } },
					],
					span: { start: 0, end: 1 },
				},
				{
					kind: "For",
					body: element("li", [listener("click")]),
					span: { start: 0, end: 1 },
				},
			],
		);
		const module = {
			components: [{ name: "C", render }],
		} as unknown as UfModule;
		const plugin = findCanary("L9-unwired-handler").plugin!();
		const corrupted = (plugin.ir as (module: UfModule) => UfModule)(module);
		expect(JSON.stringify(corrupted)).not.toContain('"Event"');
		// Everything else stays: the title, every element.
		expect(JSON.stringify(corrupted)).toContain('"title"');
		expect(JSON.stringify(corrupted).match(/"Element"/g)).toHaveLength(4);
		// The module the compiler handed over is left as it was.
		expect(JSON.stringify(module).match(/"Event"/g)).toHaveLength(4);
	});

	it("L12's canaries corrupt the hydrate projects' page alone, on the targets that hydrate", () => {
		const text = findCanary("L12-client-text");
		const unwired = findCanary("L12-unwired-listener");
		for (const canary of [text, unwired]) {
			expect(canary.clientOnly, canary.id).toBe(true);
			expect(Object.keys(canary.evidence), canary.id).toEqual(["hydrate"]);
			expect(canary.targets, canary.id).toEqual([
				"react",
				"vue",
				"svelte",
				"solid",
				"solid2",
				"angular",
			]);
		}
		// A diagnostics case has no spec, so no hydrate project mounts it.
		expect(text.appliesTo!({ ...fixture(false), runs: () => false }, "react")).toBe(false);
		expect(text.appliesTo!(fixture(false), "react")).toBe(true);
		const acting = { ...fixture(false), interacts: () => true, listens: true };
		expect(unwired.appliesTo!(acting, "vue")).toBe(true);
		expect(unwired.appliesTo!({ ...acting, listens: false }, "vue")).toBe(false);
		expect(unwired.appliesTo!({ ...acting, interacts: () => false }, "vue")).toBe(false);
		expect(unwired.appliesTo!({ ...acting, runs: () => false }, "vue")).toBe(false);
		// Each target is judged on the sub-checks that catch a client-only text there.
		const check = text.evidence.hydrate!["client render"] as (target: string) => RegExp;
		expect(check("react").test("mismatch: Hydration failed")).toBe(true);
		expect(check("react").test("client agreement: differs")).toBe(false);
		expect(check("solid").test("client agreement: differs")).toBe(true);
		expect(check("solid").test("DOM: differs")).toBe(true);
		expect(check("solid2").test("client agreement: differs")).toBe(true);
		expect(check("solid2").test("DOM: differs")).toBe(true);
		expect(check("angular").test("DOM: differs")).toBe(true);
		expect(check("svelte").test("interactions: failed")).toBe(false);
	});

	it("L12-unwired-listener removes every element listener", () => {
		const span = { start: 0, end: 1 };
		const listener = {
			kind: "Event",
			event: "click",
			handler: { kind: "Function", binding: "add@3", span },
			span,
		};
		const render = {
			kind: "Element",
			tag: "div",
			attributes: [],
			children: [{ kind: "Element", tag: "button", attributes: [listener], children: [], span }],
			span,
		};
		const module = { components: [{ name: "C", render }] } as unknown as UfModule;
		const plugin = findCanary("L12-unwired-listener").plugin!();
		const corrupted = (plugin.ir as (module: UfModule) => UfModule)(module);
		expect(JSON.stringify(corrupted)).not.toContain('"Event"');
		expect(JSON.stringify(corrupted).match(/"Element"/g)).toHaveLength(2);
		// The module the compiler handed over is left as it was.
		expect(JSON.stringify(module)).toContain('"Event"');
	});

	it("L9's canaries apply to the cases whose tests act or rerender, on the targets they run on", () => {
		const unwired = findCanary("L9-unwired-handler");
		const rerender = findCanary("L9-rerender-text");
		const acting = {
			...fixture(false),
			interacts: (target: string) => target !== "astro",
			listens: true,
		};
		expect(unwired.followersOnly).toBe(true);
		expect(unwired.appliesTo!(acting, "react")).toBe(true);
		expect(unwired.appliesTo!(acting, "astro")).toBe(false);
		expect(unwired.appliesTo!({ ...acting, listens: false }, "react")).toBe(false);
		expect(unwired.appliesTo!({ ...acting, interacts: () => false }, "react")).toBe(false);
		expect(rerender.appliesTo!({ ...fixture(false), rerenders: () => true }, "astro")).toBe(true);
		expect(
			rerender.appliesTo!(
				{ ...fixture(false), rerenders: (target) => target !== "astro" },
				"astro",
			),
		).toBe(false);
		expect(rerender.appliesTo!(fixture(false), "react")).toBe(false);
	});

	it("L14's served-map canaries apply to the cases that throw, on the projects that record it", () => {
		const ssr = findCanary("L14-ssr-map-shifted");
		const browser = findCanary("L14-browser-map-shifted");
		expect(ssr.appliesTo!({ ...fixture(false), ssrThrows: true }, "astro")).toBe(true);
		expect(ssr.appliesTo!(fixture(false), "react")).toBe(false);
		const throwing = { ...fixture(false), throws: (target: string) => target !== "astro" };
		expect(browser.appliesTo!(throwing, "qwik")).toBe(true);
		expect(browser.appliesTo!(throwing, "astro")).toBe(false);
		expect(browser.targets).not.toContain("astro");
		expect(Object.keys(ssr.evidence)).toEqual(["ssr"]);
		expect(Object.keys(browser.evidence)).toEqual(["browser"]);
		// The compile and its output stay as they were: only the served map moves.
		for (const id of [ssr.id, browser.id]) {
			expect(canaryPlugins(id, "react")).toEqual([]);
		}
	});

	it("shift a served module's map down one line, column for column", () => {
		const map = linesShifted("a\nbc\nd", "x.js");
		const trace = new TraceMap(map);
		expect(originalPositionFor(trace, { line: 1, column: 0 })).toMatchObject({
			line: 2,
			column: 0,
		});
		expect(originalPositionFor(trace, { line: 2, column: 1 })).toMatchObject({
			line: 3,
			column: 1,
		});
		expect(originalPositionFor(trace, { line: 3, column: 0 }).line).toBeNull();
		expect(map).toMatchObject({ sources: ["x.js"], sourcesContent: ["a\nbc\nd"] });
	});

	it("serve the shifted map only for the cases a canary applies to, and never for a sheet", () => {
		const dir = mkdtempSync(join(tmpdir(), "uf-canary-serve-"));
		try {
			const write = (path: string, contents: string) => {
				mkdirSync(dirname(join(dir, path)), { recursive: true });
				writeFileSync(join(dir, path), contents);
			};
			write("a/thrown/Thrown.uf.tsx", "export default function Thrown() {}\n");
			write("a/thrown/case.json", '{"ssrThrows":{"props":{}}}');
			write("a/thrown/__expected__/diagnostics.json", "[]");
			write("a/plain/Plain.uf.tsx", "export default function Plain() {}\n");
			write("a/plain/__expected__/diagnostics.json", "[]");
			const cases = listCases(dir);
			expect(canaryServePlugin(null, "react", dir, cases)).toBeUndefined();
			expect(canaryServePlugin("L14-map-shifted", "react", dir, cases)).toBeUndefined();
			expect(canaryServePlugin("L14-browser-map-shifted", "astro", dir, cases)).toBeUndefined();
			const plugin = canaryServePlugin("L14-ssr-map-shifted", "astro", dir, cases)!;
			expect(plugin.enforce).toBe("post");
			const transform = plugin.transform as (code: string, id: string) => unknown;
			expect(transform("x\ny", `${dir}/a/thrown/Thrown.uf.tsx.astro`)).toMatchObject({
				code: "x\ny\n",
				map: { sources: ["Thrown.uf.tsx.astro"] },
			});
			expect(transform("x", `${dir}/a/thrown/Thrown.uf.tsx_Thrown_component_abc.js`)).toBeDefined();
			expect(transform("x", `${dir}/a/thrown/Thrown.uf.tsx.css`)).toBeUndefined();
			expect(
				transform("x", `${dir}/a/thrown/Thrown.uf.tsx.vue?vue&type=style&index=0`),
			).toBeUndefined();
			expect(transform("x", `${dir}/a/plain/Plain.uf.tsx.astro`)).toBeUndefined();
			expect(transform("x", `${dir}/../elsewhere/Thrown.uf.tsx`)).toBeUndefined();
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	it("read which tests of a case run on each target, and which of those act or rerender", () => {
		const dir = mkdtempSync(join(tmpdir(), "uf-canary-case-"));
		try {
			const write = (path: string, contents: string) => {
				mkdirSync(dirname(join(dir, path)), { recursive: true });
				writeFileSync(join(dir, path), contents);
			};
			const input = "export default function Card() {\n  return <p>Card</p>;\n}\n";
			// A static test, a rerender that requires interactivity, and an action that requires
			// event-capture too (unsupported nowhere but where interactivity is).
			write("semantics/card/Card.uf.tsx", input);
			write(
				"semantics/card/card.test.ts",
				`it("renders", async () => {
  const view = await mount(Card);
  await view.expectParity("initial");
});
it("rerenders", { requires: ["interactivity"] }, async () => {
  const view = await mount(Card);
  await view.rerender({});
  await view.expectParity("rerendered");
});
it("clicks", { requires: ["interactivity", "event-capture"] }, async () => {
  const view = await mount(Card);
  await view.user.click(view.getByRole("button"));
  await view.expectParity("clicked");
});
`,
			);
			// Every test requires interactivity (a case.json requires case).
			write("lifecycle/mounted/Mounted.uf.tsx", input);
			write(
				"lifecycle/mounted/mounted.test.ts",
				`it("renders", { requires: ["interactivity"] }, async () => {
  const view = await mount(Mounted);
  await view.expectParity("initial");
});
`,
			);
			write("lifecycle/mounted/case.json", '{ "requires": "onMounted writes the status." }');
			const [mounted, card] = listCases(dir).map(canaryCase);
			expect([card!.runs("astro"), card!.rerenders("astro"), card!.interacts("astro")]).toEqual([
				true,
				false,
				false,
			]);
			expect([card!.runs("react"), card!.rerenders("react"), card!.interacts("react")]).toEqual([
				true,
				true,
				true,
			]);
			expect([mounted!.runs("astro"), mounted!.runs("solid")]).toEqual([false, true]);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	it("rename the last closing tag of each target's template, never a script block's", async () => {
		const result = await compileWith("L3-mismatched-closing-tag");
		for (const target of TARGET_NAMES) {
			const contents = result.outputs[target]![0]!.contents;
			expect(contents.match(/<\/span>/g), target).toHaveLength(1);
			expect(contents, target).not.toContain("</section>");
		}
		for (const target of ["vue", "svelte"]) {
			expect(result.outputs[target]![0]!.contents, target).toContain("</script>");
		}
		expect(result.outputs.vue![0]!.contents).toMatch(/<\/span>\n<\/template>\n$/);
	});

	it("add an attribute to the root element of React's async component, which `<Name>Resolved` renders (ADR-0101)", () => {
		const contents = [
			"async function profileSetup({ id }: { id: string }) {",
			"  const user = await loadUser(id);",
			"  return { user };",
			"}",
			"",
			"export default function Profile(props: { id: string }) {",
			"  const [setup] = useState(() => profileSetup(props));",
			"  return (",
			"    <Suspense fallback={<SetupPending setup={setup} />}>",
			"      <ProfileResolved {...props} setup={setup} />",
			"    </Suspense>",
			"  );",
			"}",
			"",
			"function ProfileResolved({ setup }: { setup: ReturnType<typeof profileSetup> }) {",
			"  const { user } = use(setup);",
			'  return <p className="profile">{user.name}</p>;',
			"}",
			"",
			"function SetupPending({ setup }: { setup: Promise<unknown> }): null {",
			"  return null;",
			"}",
			"",
		].join("\n");
		const written = addRootAttribute({ path: "Profile.tsx", contents }, 'class="uf-canary"');
		expect(written).toContain('return <p class="uf-canary" className="profile">{user.name}</p>;');
		expect(written).toContain("<Suspense fallback={<SetupPending setup={setup} />}>");
	});

	it("add an attribute to the root element only, after any frontmatter, options or script", () => {
		const attribute = 'data-x="1"';
		expect(
			addRootAttribute(
				{
					path: "Card.astro",
					contents:
						'---\nconst a: Array<string> = ["<b>"];\n---\n<article>\n  <p>a</p>\n</article>\n',
				},
				attribute,
			),
		).toBe(
			'---\nconst a: Array<string> = ["<b>"];\n---\n<article data-x="1">\n  <p>a</p>\n</article>\n',
		);
		expect(
			addRootAttribute(
				{
					path: "Card.svelte",
					contents:
						'<svelte:options runes={true} />\n\n<script lang="ts">\n  let { a }: { a: Array<string> } = $props();\n</script>\n\n<hr />\n',
				},
				attribute,
			),
		).toMatch(/<\/script>\n\n<hr data-x="1" \/>\n$/);
		expect(
			addRootAttribute(
				{ path: "Card.svelte", contents: "<svelte:options runes={true} />\n\n<hr />\n" },
				attribute,
			),
		).toBe('<svelte:options runes={true} />\n\n<hr data-x="1" />\n');
		expect(
			addRootAttribute(
				{
					path: "Card.vue",
					contents:
						'<script setup lang="ts">\nconst a: Array<string> = [];\n</script>\n\n<template>\n  <template v-if="a.length"><p>a</p></template>\n</template>\n',
				},
				attribute,
			),
		).toContain('<template v-if="a.length"><p data-x="1">a</p></template>');
		expect(
			addRootAttribute(
				{
					path: "Card.tsx",
					contents:
						'import { component$ } from "@qwik.dev/core";\n\nexport default component$<{ a: Array<string> }>(({ a }) => {\n  return (\n    <div>\n      <p />\n    </div>\n  );\n});\n',
				},
				"data-x={1}",
			),
		).toContain("<div data-x={1}>\n      <p />");
		// A component at the root (React's context provider) is passed over for the first DOM element;
		// without one, the first element takes it.
		expect(
			addRootAttribute(
				{
					path: "Level.tsx",
					contents:
						"export default function Level() {\n  return (\n    <DepthKey value={depthValue}>\n      <section>\n        <Level />\n      </section>\n    </DepthKey>\n  );\n}\n",
				},
				"data-x={1}",
			),
		).toContain("<DepthKey value={depthValue}>\n      <section data-x={1}>");
		expect(
			addRootAttribute(
				{
					path: "Primary.tsx",
					contents: 'export default function Primary() {\n  return <Base text="Save" />;\n}\n',
				},
				"data-x={1}",
			),
		).toContain('<Base data-x={1} text="Save" />');
		expect(() =>
			addRootAttribute({ path: "Card.vue", contents: "<script setup></script>\n" }, attribute),
		).toThrow(/no template/);
		expect(() =>
			addRootAttribute({ path: "Card.vue", contents: "<template>text</template>\n" }, attribute),
		).toThrow(/no root element/);
	});

	it("injects into an existing script block rather than adding a second one", () => {
		const vue = injectScript(
			{
				path: "A.vue",
				contents: '<script setup lang="ts">\nconst a = 1;\n</script>\n<template><p /></template>\n',
			},
			"vue",
			"x();",
			"render",
		);
		expect(vue.match(/<script/g)).toHaveLength(1);
		const astro = injectScript(
			{ path: "A.astro", contents: "---\nconst a = 1;\n---\n<p />\n" },
			"astro",
			"x();",
			"render",
		);
		expect(astro).toBe("---\nx();\nconst a = 1;\n---\n<p />\n");
	});

	it("injects into a component body whose parameters hold parentheses of their own", () => {
		const react = injectScript(
			{
				path: "A.tsx",
				contents:
					'export default function A({ label = "(a)", format }: { label?: string; format: () => string }) {\n  return <p>{format()}</p>;\n}\n',
			},
			"react",
			"x();",
			"render",
		);
		expect(react).toContain("format: () => string }) {\n  x();\n  return <p>");
		// A generic component's type parameters, whose constraint holds braces (ADR-0068).
		const generic = injectScript(
			{
				path: "A.tsx",
				contents:
					"export default function A<T extends { id: string } = { id: string }>({ rows }: { rows: T[] }) {\n  return <p>{rows.length}</p>;\n}\n",
			},
			"react",
			"x();",
			"render",
		);
		expect(generic).toContain("{ rows: T[] }) {\n  x();\n  return <p>");
		const qwik = injectScript(
			{
				path: "A.tsx",
				contents:
					'import { component$ } from "@qwik.dev/core";\n\nexport default component$<{ label?: string }>(\n  ({ label = ")" }) => {\n    return <p>{label}</p>;\n  },\n);\n',
			},
			"qwik",
			"x();",
			"render",
		);
		expect(qwik).toContain('({ label = ")" }) => {\n  x();\n    return <p>');
		expect(() =>
			injectScript(
				{
					path: "A.tsx",
					contents:
						'import { component$ } from "@qwik.dev/core";\n\nexport default component$(() => <p />);\n',
				},
				"qwik",
				"x();",
				"render",
			),
		).toThrow(/no component\$ body/);
		const angular = injectScript(
			{
				path: "a.ts",
				contents: "export default class A {\n  readonly label = input.required<string>();\n}\n",
			},
			"angular",
			"x();",
			"render",
		);
		expect(angular).toBe(
			"export default class A {\n  constructor() {\n    x();\n  }\n\n  readonly label = input.required<string>();\n}\n",
		);
		// A generic component's class, whose constraint holds braces (ADR-0068).
		expect(
			injectScript(
				{
					path: "a.ts",
					contents:
						"export default class A<T extends { id: string }> implements OnInit {\n  readonly rows = input.required<T[]>();\n}\n",
				},
				"angular",
				"x();",
				"render",
			),
		).toBe(
			"export default class A<T extends { id: string }> implements OnInit {\n  constructor() {\n    x();\n  }\n\n  readonly rows = input.required<T[]>();\n}\n",
		);
		// The component's class, not a directive's declared before it (ADR-0047, ADR-0063).
		const directive =
			'@Directive({ selector: "[ufScope]" })\nexport class Scope {\n  constructor() {\n    y();\n  }\n}\n\n';
		expect(
			injectScript(
				{ path: "a.ts", contents: `${directive}@Component({})\nexport default class A {}\n` },
				"angular",
				"x();",
				"render",
			),
		).toBe(
			`${directive}@Component({})\nexport default class A {\n  constructor() {\n    x();\n  }\n}\n`,
		);
		// A class with a constructor of its own (M2's effects and hooks) gets it first in its body.
		const withConstructor = injectScript(
			{
				path: "a.ts",
				contents:
					"export default class A {\n  readonly label = input.required<string>();\n\n  constructor() {\n    effect(() => this.label());\n  }\n}\n",
			},
			"angular",
			"x();",
			"render",
		);
		expect(withConstructor).toBe(
			"export default class A {\n  readonly label = input.required<string>();\n\n  constructor() {\n    x();\n    effect(() => this.label());\n  }\n}\n",
		);
	});

	it("fails loudly when an output has no shape to corrupt", () => {
		// The template's own end is no tag of its markup.
		expect(() =>
			mismatchClosingTag({ path: "A.vue", contents: "<template><br /></template>" }),
		).toThrow(/no closing tag/);
		expect(() => mismatchClosingTag({ path: "A.svelte", contents: "<br />" })).toThrow(
			/no closing tag/,
		);
		expect(() =>
			injectScript(
				{ path: "a.ts", contents: "export const a = 1;\n" },
				"angular",
				"x();",
				"render",
			),
		).toThrow(/no component class/);
	});

	it("renames a closing tag of the markup so it no longer matches", () => {
		expect(mismatchClosingTag({ path: "A.svelte", contents: "<p>a</p>" })).toBe("<p>a</span>");
		expect(mismatchClosingTag({ path: "A.svelte", contents: "<span>a</span>" })).toBe(
			"<span>a</div>",
		);
		expect(
			mismatchClosingTag({
				path: "A.svelte",
				contents:
					'<script lang="ts">\n  let a: Array<string> = [];\n</script>\n\n<p title="</b>">a</p>\n',
			}),
		).toBe(
			'<script lang="ts">\n  let a: Array<string> = [];\n</script>\n\n<p title="</b>">a</span>\n',
		);
		expect(
			mismatchClosingTag({
				path: "a.ts",
				contents: "@Component({\n  template: `<p>a</p>`,\n})\nexport default class A {}\n// </b>\n",
			}),
		).toBe("@Component({\n  template: `<p>a</span>`,\n})\nexport default class A {}\n// </b>\n");
		// A generic component's type parameters, a constraint's arrow among them (ADR-0068).
		expect(
			mismatchClosingTag({
				path: "List.tsx",
				contents:
					"export default function List<T extends { on: () => void }>(props: { items: T[] }) {\n  return <ul>{props.items.length}</ul>;\n}\n",
			}),
		).toBe(
			"export default function List<T extends { on: () => void }>(props: { items: T[] }) {\n  return <ul>{props.items.length}</span>;\n}\n",
		);
	});
});

/** A line the L4-consumer canary widened that is not an exported type's declaration. */
function widenedProps(line: string): boolean {
	return /\bany\b/.test(line) && !/^\s*export type [\w$]+(?:<.*>)? = any;$/.test(line);
}
