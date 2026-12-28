// The built previews a static preview shows beside its own (ADR-0180). A reference by path is copied
// into the site, so its frames share the page's origin. One by URL stays on its host: the page reads
// its `preview.json` each time it loads and frames it there, and the build reads it only to warn
// about one the page couldn't use (ADR-0183).
import { existsSync, readFileSync } from "node:fs";
import { cp } from "node:fs/promises";
import { dirname, join } from "node:path";

import type { PreviewReference } from "@unframework.dev/compiler";

import { VisualUsageError } from "../run.ts";
import { composeKit } from "./compose.ts";
import type { PreviewSource } from "./compose.ts";
import { INDEX_TIMEOUT_SECONDS } from "./load-index.ts";
import type { RemoteReference } from "./load-index.ts";
import { NO_INDEX, PREVIEW_INDEX_FILE, readPreviewIndex } from "./preview-index.ts";
import type { PreviewIndex } from "./preview-index.ts";
import type { ShellPageData } from "./shell.ts";

/** Where a site keeps the previews it copied: `<out>/references/<name>/<target>/`. */
export const REFERENCES_DIR = "references";

/** The origin the build's request names, since some hosts allow an origin only when one asks. */
const PROBE_ORIGIN = "https://preview.invalid";

/** A reference by path, whose index was read and whose targets the build copies. */
export interface LocalReference {
	name: string;
	index: PreviewIndex;
	directory: string;
}

/** A reference by URL that the build could not use, and the sentence that says why. */
export interface UnavailableReference {
	name: string;
	url: string;
	message: string;
}

/** What the build knows of its references. */
export interface ReadReferences {
	/** Every reference, in order: a page reads each one by URL itself, one that's down included. */
	references: Array<LocalReference | RemoteReference>;
	/** The names of those the build could read. */
	usable: Array<string>;
	unavailable: Array<UnavailableReference>;
	/** What a usable reference by URL still needs before a page can read it. */
	warnings: Array<string>;
}

/**
 * Reads each reference's index, in order. A path that can't be used throws a
 * {@link VisualUsageError}, since the fix is on this machine. A URL that can't be used is
 * unavailable, and the page asks for it again each time it loads.
 */
export async function readReferences(
	references: ReadonlyArray<PreviewReference>,
): Promise<ReadReferences> {
	const local = new Map(
		references.flatMap((each) =>
			"directory" in each ? [[each.name, readDirectory(each.name, each.directory)]] : [],
		),
	);
	const read = await Promise.all(
		references.map(async (each): Promise<CheckedReference> => {
			const reference = local.get(each.name);
			return reference ? { reference } : checkUrl(each.name, (each as { url: string }).url);
		}),
	);
	return {
		references: read.map((each) => each.reference),
		usable: read.flatMap((each) => (each.unavailable ? [] : [each.reference.name])),
		unavailable: read.flatMap((each) => each.unavailable ?? []),
		warnings: read.flatMap((each) => each.warning ?? []),
	};
}

/** A reference, with why it's unavailable or what its host still needs. */
interface CheckedReference {
	reference: LocalReference | RemoteReference;
	unavailable?: UnavailableReference;
	warning?: string;
}

/** The sentence every problem with a reference is told in on stderr. */
function sentence(name: string, where: string, problem: string): string {
	return `The reference "${name}" at ${where} ${problem}`;
}

function readDirectory(name: string, directory: string): LocalReference {
	const fail = (problem: string) => new VisualUsageError(sentence(name, directory, problem));
	if (!existsSync(directory)) {
		throw fail("doesn't exist: build that preview first.");
	}
	const file = join(directory, PREVIEW_INDEX_FILE);
	const index = existsSync(file)
		? readPreviewIndex(readFileSync(file, "utf8"))
		: { problem: NO_INDEX };
	if ("problem" in index) {
		throw fail(index.problem);
	}
	const missing = index.targets.find(({ frame }) => !existsSync(join(directory, frame)));
	if (missing) {
		throw fail(`lacks ${missing.frame}, which its ${PREVIEW_INDEX_FILE} names: build it again.`);
	}
	return { name, index, directory };
}

async function checkUrl(name: string, url: string): Promise<CheckedReference> {
	const fail = (problem: string): CheckedReference => ({
		reference: { name, url },
		unavailable: { name, url, message: sentence(name, url, problem) },
	});
	const file = `${url}${PREVIEW_INDEX_FILE}`;
	try {
		const response = await fetch(file, {
			headers: { origin: PROBE_ORIGIN },
			signal: AbortSignal.timeout(INDEX_TIMEOUT_SECONDS * 1000),
		});
		if (response.status === 404) {
			return fail(NO_INDEX);
		}
		if (!response.ok) {
			return fail(
				`answered ${response.status} when this page was built: this page shows it once it answers.`,
			);
		}
		const index = readPreviewIndex(await response.text());
		if ("problem" in index) {
			return fail(index.problem);
		}
		// The page follows a redirect each time it loads, so `/latest/` stays the latest. It can't
		// follow one from `http:` to `https:`, since a browser blocks `http:` in an `https:` page.
		const secure = url.replace(/^http:/, "https:");
		return {
			reference: { name, url: response.url === `${secure}${PREVIEW_INDEX_FILE}` ? secure : url },
			...(response.headers.has("access-control-allow-origin")
				? {}
				: {
						warning: sentence(
							name,
							url,
							`sends no Access-Control-Allow-Origin header with its ${PREVIEW_INDEX_FILE}, so a page on another origin can't read it, unless that host allows the page's origin by name: send "Access-Control-Allow-Origin: *" with that file.`,
						),
					}),
		};
	} catch (error) {
		return fail(
			`${fetchProblem(error)} when this page was built: this page shows it once it answers.`,
		);
	}
}

/** Why a fetch gave no answer: the time ran out, or the network's own code for it. */
function fetchProblem(error: unknown): string {
	if (error instanceof Error && error.name === "TimeoutError") {
		return `didn't answer within ${INDEX_TIMEOUT_SECONDS} seconds`;
	}
	const { code } = ((error as Error).cause ?? {}) as { code?: unknown };
	return `couldn't be reached${typeof code === "string" ? ` (${code})` : ""}`;
}

/**
 * Copies each target of the references by path into the site, and gives each copied frame page's
 * path in it.
 */
export async function copyReferences(
	references: ReadonlyArray<LocalReference | RemoteReference>,
	out: string,
): Promise<Array<string>> {
	const pages: Array<string> = [];
	for (const reference of references) {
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

/** What a page shows, in order: the project's own preview, then each reference. */
export function pageSources(
	own: PreviewSource,
	references: ReadonlyArray<LocalReference | RemoteReference>,
): Array<PreviewSource | RemoteReference> {
	return [
		own,
		...references.map((reference) =>
			"url" in reference
				? reference
				: {
						name: reference.name,
						frames: reference.index.targets.map(({ target, frame }) => ({
							target,
							src: `./${REFERENCES_DIR}/${reference.name}/${frame}`,
						})),
						examples: reference.index.examples,
						components: reference.index.components,
					},
		),
	];
}

/**
 * The shell's data. Sources that are all known are joined here, and the own data stays as it is
 * without a reference. With a reference by URL, the page joins them itself as it loads.
 */
export function shellPageData(
	sources: ReadonlyArray<PreviewSource | RemoteReference>,
): ShellPageData {
	const known = sources.flatMap((each) => ("url" in each ? [] : [each]));
	if (known.length < sources.length) {
		return { sources: [...sources] };
	}
	return known.length === 1 ? known[0]! : composeKit().compose(known);
}
