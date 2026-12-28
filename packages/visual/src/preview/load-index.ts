// Fetching the index of a reference by URL in the browser, each time a page loads (ADR-0183), and
// why it failed. Browser-safe, with no imports at run time: the shell and the embed page carry
// `loadIndex` through `toString()`, so it reads nothing from outside its body.
import { INDEX_RULES } from "./preview-index.ts";
import type { IndexReader, IndexRules, PreviewIndex } from "./preview-index.ts";
import { STATIC_RENDER_TARGET } from "./protocol.ts";

/** A preview on another host, which a page reads as it loads. */
export interface RemoteReference {
	name: string;
	/** The URL of its directory, with the final slash. */
	url: string;
}

/** How long a reference's host may take to answer with its index, for the build and for a page. */
export const INDEX_TIMEOUT_SECONDS = 10;

/** What {@link loadIndex} goes by, as data a page can be given. */
export interface LoadRules extends IndexRules {
	timeoutSeconds: number;
	/** The target whose frame, as 0.11.0 built it, can show an outdated example. */
	staticRenderTarget: string;
}

/** The rules of this version. */
export const LOAD_RULES: LoadRules = {
	...INDEX_RULES,
	timeoutSeconds: INDEX_TIMEOUT_SECONDS,
	staticRenderTarget: STATIC_RENDER_TARGET,
};

/** An index a page read. */
export interface LoadedIndex {
	index: PreviewIndex;
	/** The directory that answered, where its frames load from: a redirect may lead elsewhere. */
	url: string;
	/** Its target that may show an outdated example, and the sentence that says so. */
	outdated?: { target: string; message: string };
}

/**
 * Reads a reference's index as its host has it now, or says why it can't be shown, in one sentence
 * that names the reference.
 */
export async function loadIndex(
	{ name, url }: RemoteReference,
	read: IndexReader,
	rules: LoadRules,
): Promise<LoadedIndex | { problem: string }> {
	const say = (problem: string) => `The reference "${name}" at ${url} ${problem}`;
	const isDown = {
		problem: say("isn't answering: check that it's up, then load this page again."),
	};
	const file = `${url}${rules.file}`;
	const abort = new AbortController();
	const timer = setTimeout(() => abort.abort(), rules.timeoutSeconds * 1000);
	const get = (options: RequestInit) =>
		fetch(file, { credentials: "omit", signal: abort.signal, ...options }).catch(() => undefined);
	try {
		// `no-cache` asks the host whether the file changed, whatever it lets the browser keep.
		const response = await get({ cache: "no-cache" });
		if (!response) {
			// A browser doesn't say why a fetch failed. One that asks for no access tells a host that's
			// down from one that doesn't let this page read the file, a 404 without the header included.
			// Nor does it name a timeout the same way everywhere, so the signal says it.
			const answers = !abort.signal.aborted && (await get({ mode: "no-cors", cache: "no-store" }));
			return answers
				? {
						problem: say(
							`answers, but doesn't let this page read its ${rules.file}: send "Access-Control-Allow-Origin: *" with that file, and check that the file is there.`,
						),
					}
				: isDown;
		}
		if (response.status === 404) {
			return { problem: say(rules.invalid) };
		}
		if (!response.ok) {
			return { problem: say(`answered ${response.status}: load this page again once it's up.`) };
		}
		const text = await response.text().catch(() => undefined);
		if (text === undefined) {
			return isDown;
		}
		const index = read(text);
		if ("problem" in index) {
			return { problem: say(index.problem) };
		}
		const target = rules.staticRenderTarget;
		return {
			index,
			url: new URL(".", response.url).href,
			// 0.11.0's frame reads its numbered renders from the browser's cache, where a number may
			// still be another example's.
			...(index.unlisted === undefined && index.targets.some((each) => each.target === target)
				? {
						outdated: {
							target,
							message: say(
								`can show an outdated example on ${target}, so that frame is left out: build that preview again with a newer version of Unframework.`,
							),
						},
					}
				: {}),
		};
	} finally {
		clearTimeout(timer);
	}
}
