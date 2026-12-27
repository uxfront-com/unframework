// The built previews a static preview shows beside its own (ADR-0180). A reference by path is copied
// into the site, so its frames share the page's origin. One by URL stays on its host, and the page
// frames it there. Both are read through their `preview.json` when the page is built.
import { existsSync, readFileSync } from "node:fs";
import { cp } from "node:fs/promises";
import { dirname, join } from "node:path";

import type { PreviewReference } from "@unframework.dev/compiler";

import { VisualUsageError } from "../run.ts";
import { compareComponents, compareExamples } from "./catalogue.ts";
import { NO_INDEX, PREVIEW_INDEX_FILE, readPreviewIndex } from "./preview-index.ts";
import type { PreviewIndex } from "./preview-index.ts";
import type { ShellData } from "./shell.ts";

/** Where a site keeps the previews it copied: `<out>/references/<name>/<target>/`. */
export const REFERENCES_DIR = "references";

/** How long a reference's host may take to answer with its index. */
const FETCH_TIMEOUT_SECONDS = 10;

/** A reference whose index was read: its directory to copy, or the URL its frames load from. */
export type LoadedReference = { name: string; index: PreviewIndex } & (
	| { directory: string }
	| { url: string }
);

/** A reference by URL that the build could not use, and the sentence that says why. */
export interface UnavailableReference {
	name: string;
	url: string;
	message: string;
}

/**
 * Reads each reference's index, in order. A path that can't be used throws a
 * {@link VisualUsageError}, since the fix is on this machine. A URL that can't be used is
 * unavailable, and the page says so and shows the others.
 */
export async function readReferences(
	references: ReadonlyArray<PreviewReference>,
): Promise<{ loaded: Array<LoadedReference>; unavailable: Array<UnavailableReference> }> {
	const local = new Map(
		references.flatMap((each) =>
			"directory" in each ? [[each.name, readDirectory(each.name, each.directory)]] : [],
		),
	);
	const read = await Promise.all(
		references.map(
			(each) => local.get(each.name) ?? readUrl(each.name, (each as { url: string }).url),
		),
	);
	return {
		loaded: read.filter((each) => "index" in each),
		unavailable: read.filter((each) => "message" in each),
	};
}

/** The sentence every problem with a reference is told in, on stderr and in the page. */
function sentence(name: string, where: string, problem: string): string {
	return `The reference "${name}" at ${where} ${problem}`;
}

/** The index in a text, or why the reference can't be shown: a composed preview may have no target. */
function usableIndex(text: string): PreviewIndex | { problem: string } {
	const index = readPreviewIndex(text);
	return "problem" in index || index.targets.length
		? index
		: {
				problem:
					"has no target of its own, only references: reference the previews it shows instead.",
			};
}

function readDirectory(name: string, directory: string): LoadedReference {
	const fail = (problem: string) => new VisualUsageError(sentence(name, directory, problem));
	if (!existsSync(directory)) {
		throw fail("doesn't exist: build that preview first.");
	}
	const file = join(directory, PREVIEW_INDEX_FILE);
	const index = existsSync(file) ? usableIndex(readFileSync(file, "utf8")) : { problem: NO_INDEX };
	if ("problem" in index) {
		throw fail(index.problem);
	}
	const missing = index.targets.find(({ frame }) => !existsSync(join(directory, frame)));
	if (missing) {
		throw fail(`lacks ${missing.frame}, which its ${PREVIEW_INDEX_FILE} names: build it again.`);
	}
	return { name, index, directory };
}

async function readUrl(name: string, url: string): Promise<LoadedReference | UnavailableReference> {
	const fail = (problem: string) => ({ name, url, message: sentence(name, url, problem) });
	try {
		const response = await fetch(`${url}${PREVIEW_INDEX_FILE}`, {
			signal: AbortSignal.timeout(FETCH_TIMEOUT_SECONDS * 1000),
		});
		if (response.status === 404) {
			return fail(NO_INDEX);
		}
		if (!response.ok) {
			return fail(
				`answered ${response.status} when this page was built: build this page again once it answers.`,
			);
		}
		const index = usableIndex(await response.text());
		// Where a redirect led, as from `http:` to `https:`: a frame there answers from that origin.
		return "problem" in index
			? fail(index.problem)
			: { name, index, url: new URL(".", response.url).href };
	} catch (error) {
		return fail(
			`${fetchProblem(error)} when this page was built: build this page again once it answers.`,
		);
	}
}

/** Why a fetch gave no answer: the time ran out, or the network's own code for it. */
function fetchProblem(error: unknown): string {
	if (error instanceof Error && error.name === "TimeoutError") {
		return `didn't answer within ${FETCH_TIMEOUT_SECONDS} seconds`;
	}
	const { code } = ((error as Error).cause ?? {}) as { code?: unknown };
	return `couldn't be reached${typeof code === "string" ? ` (${code})` : ""}`;
}

/**
 * Copies each target of the references by path into the site, and gives each copied frame page's
 * path in it.
 */
export async function copyReferences(
	loaded: ReadonlyArray<LoadedReference>,
	out: string,
): Promise<Array<string>> {
	const pages: Array<string> = [];
	for (const reference of loaded) {
		if (!("directory" in reference)) {
			continue;
		}
		for (const { frame } of reference.index.targets) {
			const target = dirname(frame);
			// The site is moved as a whole, so it holds files, never links to this machine's. `cpSync`
			// follows the target's own link alone, and leaves those inside it.
			await cp(
				join(reference.directory, target),
				join(out, REFERENCES_DIR, reference.name, target),
				{
					recursive: true,
					dereference: true,
				},
			);
			pages.push(join(REFERENCES_DIR, reference.name, frame));
		}
	}
	return pages;
}

/**
 * The page's data with the references beside the project's own: their entries joined by key and
 * sorted as `readCatalogue` sorts them, the first source of an entry giving its title and controls,
 * and a frame for each source's target. The own data as it is without a reference.
 */
export function composeShell(
	own: ShellData,
	loaded: ReadonlyArray<LoadedReference>,
	unavailable: ReadonlyArray<UnavailableReference>,
): ShellData {
	if (!loaded.length && !unavailable.length) {
		return own;
	}
	const sources = [
		{ name: undefined, frames: own.frames, ...entriesOf(own) },
		...loaded.map((reference) => ({
			name: reference.name,
			frames: reference.index.targets.map(({ target, frame }) => ({
				target,
				...("url" in reference
					? { src: `${reference.url}${frame}`, reference: reference.name }
					: { src: `./${REFERENCES_DIR}/${reference.name}/${frame}` }),
			})),
			...entriesOf(reference.index),
		})),
	];
	const examples = joined(sources.map((each) => each.examples)).toSorted(compareExamples);
	const components = joined(sources.map((each) => each.components)).toSorted(compareComponents);
	const count = examples.length + components.length;
	const targets = sources.flatMap((each) => each.frames.map(({ target }) => target));
	const isShared = (target: string) => targets.indexOf(target) !== targets.lastIndexOf(target);
	return {
		frames: sources.flatMap(({ name, frames, ...source }) => {
			const keys = [
				...new Set([...source.examples, ...source.components].map((entry) => entry.key)),
			];
			return frames.map((frame) => ({
				...frame,
				...(name !== undefined && isShared(frame.target)
					? { label: `${frame.target} · ${name}` }
					: {}),
				...(keys.length === count ? {} : { entries: keys }),
			}));
		}),
		examples,
		components,
		references: [
			...loaded.flatMap((each) =>
				"url" in each ? [{ name: each.name, url: each.url, shells: each.index.shells }] : [],
			),
			...unavailable,
		],
	};
}

const entriesOf = ({ examples, components }: Pick<ShellData, "examples" | "components">) => ({
	examples,
	components,
});

/** The entries of every source, the first with each key. */
function joined<T extends { key: string }>(sources: ReadonlyArray<ReadonlyArray<T>>): Array<T> {
	const entries = new Map<string, T>();
	for (const entry of sources.flat()) {
		if (!entries.has(entry.key)) {
			entries.set(entry.key, entry);
		}
	}
	return [...entries.values()];
}
