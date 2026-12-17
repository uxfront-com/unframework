// The harness's test sequencer: Vitest's own order, with two changes. Each page takes its next file
// from its project's queue, in this order, so a file held back to the end never runs before
// another kind of file on its page.
//
// - The hydrate projects share their pages, so the spec file that leaves a target's page unusable
//   (`LEAVES_PAGE_UNUSABLE`) runs after every other file of that target's hydrate project (ADR-0106).
// - Svelte's page projects run the specs that load an async component after every other file: one
//   turns on Svelte's async runtime for the rest of the page's life, which reorders the effects
//   of a later file's components (ADR-0151).
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { BaseSequencer } from "vitest/node";
import type { TestSpecification } from "vitest/node";

import type { CaseInfo } from "./cases.ts";
import { committedOutputFiles } from "./output-files.ts";
import { LEAVES_PAGE_UNUSABLE } from "./projects.ts";

/** The projects whose pages run Svelte's client, where its async runtime can be on. */
const SVELTE_PAGE_PROJECTS: ReadonlyArray<string> = ["browser:svelte", "hydrate:svelte"];

/** What `runLast` reads of a spec: its project's name and its file. */
export interface SequencedSpec {
	project: { name: string };
	moduleId: string;
}

/**
 * The spec file each hydrate project runs last, by project name: the spec of the case
 * `LEAVES_PAGE_UNUSABLE` names for the project's target. A listed case that is not in the corpus,
 * or has no spec, throws: the list would otherwise keep nothing last, silently.
 */
export function lastSpecs(
	cases: ReadonlyArray<Pick<CaseInfo, "id" | "spec">>,
	leaves: Readonly<Record<string, { case: string }>> = LEAVES_PAGE_UNUSABLE,
): Map<string, Set<string>> {
	const last = new Map<string, Set<string>>();
	for (const [target, entry] of Object.entries(leaves)) {
		const spec = cases.find((info) => info.id === entry.case)?.spec;
		if (!spec) {
			throw new Error(
				`[uf] LEAVES_PAGE_UNUSABLE names ${entry.case} for ${target}, which is not a case with a spec.`,
			);
		}
		last.set(`hydrate:${target}`, new Set([resolve(spec)]));
	}
	return last;
}

/**
 * The spec files of the cases that load an async component on Svelte: a `.svelte` file of the
 * case's committed output awaits at its top. It is the rule the toolchain sets
 * `experimental.async` by, so the order and the compile option cannot disagree.
 */
export async function asyncRuntimeSpecs(
	cases: ReadonlyArray<Pick<CaseInfo, "dir" | "spec">>,
): Promise<Set<string>> {
	// Loaded on demand: a run with no Svelte page project needs neither.
	const [{ awaitsAtTop }, { parse }] = await Promise.all([
		import("@unframework.dev/target-svelte/toolchain"),
		import("svelte/compiler"),
	]);
	const specs = new Set<string>();
	for (const info of cases) {
		if (!info.spec) {
			continue;
		}
		const components = committedOutputFiles(info, "svelte").filter((file) =>
			file.endsWith(".svelte"),
		);
		const sources = await Promise.all(components.map((file) => readFile(file, "utf8")));
		if (sources.some((code) => awaitsAtTop(parse, code))) {
			specs.add(resolve(info.spec));
		}
	}
	return specs;
}

/**
 * `specs` in the same order, but each project's files that `last` names moved after that project's
 * other files, in their own order. Every other file keeps its place. A project with no other file
 * keeps the named ones where they are.
 */
export function runLast<T extends SequencedSpec>(
	specs: ReadonlyArray<T>,
	last: ReadonlyMap<string, ReadonlySet<string>>,
): Array<T> {
	const runsLast = (spec: T): boolean =>
		last.get(spec.project.name)?.has(resolve(spec.moduleId)) ?? false;
	// Where each project's last file that is not held back sits.
	const end = new Map<string, number>();
	specs.forEach((spec, index) => {
		if (!runsLast(spec)) {
			end.set(spec.project.name, index);
		}
	});
	const held = new Map<string, Array<T>>();
	const sorted: Array<T> = [];
	specs.forEach((spec, index) => {
		const project = spec.project.name;
		const projectEnd = end.get(project);
		if (runsLast(spec) && projectEnd !== undefined && projectEnd > index) {
			held.set(project, [...(held.get(project) ?? []), spec]);
		} else {
			sorted.push(spec);
		}
		if (index === projectEnd) {
			sorted.push(...(held.get(project) ?? []));
		}
	});
	return sorted;
}

/**
 * The sequencer `vitest.config.ts` sets: `BaseSequencer`'s order, then `runLast` for Svelte's
 * async-runtime specs, then for the specs that leave a page unusable, which run after them.
 */
export function harnessSequencer(
	cases: ReadonlyArray<Pick<CaseInfo, "id" | "dir" | "spec">>,
): typeof BaseSequencer {
	const last = lastSpecs(cases);
	return class HarnessSequencer extends BaseSequencer {
		override async sort(files: Array<TestSpecification>): Promise<Array<TestSpecification>> {
			const sorted = await super.sort(files);
			const onSveltePages = new Set(
				files
					.filter((file) => SVELTE_PAGE_PROJECTS.includes(file.project.name))
					.map((file) => resolve(file.moduleId)),
			);
			const svelteCases = cases.filter(
				(info) => info.spec && onSveltePages.has(resolve(info.spec)),
			);
			// A toolchain that cannot load leaves its projects no case's spec to order, and they
			// fail with the reason (`harness/unavailable.test.ts`): nothing loads it here either.
			if (!svelteCases.length) {
				return runLast(sorted, last);
			}
			const asyncRuntime = await asyncRuntimeSpecs(svelteCases);
			const asyncLast = new Map(SVELTE_PAGE_PROJECTS.map((name) => [name, asyncRuntime]));
			return runLast(runLast(sorted, asyncLast), last);
		}
	};
}
