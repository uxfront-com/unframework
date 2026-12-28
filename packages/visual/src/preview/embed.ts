// The preview's embed page (ADR-0112): `embed.html?example=<id>&target=<target>` opens one example
// on one target by its own URL, which any page may put in an iframe. The page is static, like the
// shell: its data is written into it as JSON and its script is the function below. It checks the
// example and the target against its own lists, then replaces itself with that target's frame page
// in standalone mode, or with the embed page of a preview it references by URL (ADR-0180), whose
// index it reads as it loads (ADR-0183). So it only ever sends the browser to a preview the build
// was given, or where that one's host redirects. A missing or unknown value shows a message instead, since a static host's own 404 page for a frame
// that isn't there can be blank. It forwards the embed's options, `controls`, `theme`, `resize`
// and `collapsed`, once they hold values it takes, and only those (ADR-0116, ADR-0141).
import type { PreviewSource } from "./compose.ts";
import { embedOptions } from "./embed-options.ts";
import type { EmbedParamNames } from "./embed-options.ts";
import { LOAD_RULES, loadIndex } from "./load-index.ts";
import type { LoadRules, RemoteReference } from "./load-index.ts";
import { indexReader } from "./preview-index.ts";
import {
	COLLAPSED_PARAM,
	CONTROLS_PARAM,
	EMBED_FILE,
	EXAMPLE_PARAM,
	LOAD_PARAM,
	RESIZE_PARAM,
	TARGET_PARAM,
	THEME_PARAM,
} from "./protocol.ts";
import { scriptJson } from "./shell.ts";

/** A preview the page knows: its frames' URLs, and its examples' ids in the catalogue's order. */
interface EmbedSource {
	/** Absolute in development, and relative in a static preview, as the shell gets them. */
	frames: Array<{ target: string; src: string }>;
	examples: Array<string>;
}

/** What the embed page is given: each preview it opens examples from, in the shell's order. */
export interface EmbedData {
	sources: Array<EmbedSource | RemoteReference>;
}

/** The embed page's data, from the shell's sources. */
export function embedData(
	sources: ReadonlyArray<Pick<PreviewSource, "frames" | "examples"> | RemoteReference>,
): EmbedData {
	return {
		sources: sources.map((source) =>
			"url" in source
				? source
				: {
						frames: source.frames.map(({ target, src }) => ({ target, src })),
						examples: source.examples.map((example) => example.id),
					},
		),
	};
}

/** The embed page. */
export function embedPage(data: EmbedData): string {
	const constants = {
		file: EMBED_FILE,
		example: EXAMPLE_PARAM,
		target: TARGET_PARAM,
		load: LOAD_PARAM,
		options: {
			controls: CONTROLS_PARAM,
			theme: THEME_PARAM,
			resize: RESIZE_PARAM,
			collapsed: COLLAPSED_PARAM,
		},
		index: LOAD_RULES,
	};
	return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>unframework preview</title>
    <style>:root { color-scheme: light dark; font: 13px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; } body { margin: 16px; overflow-wrap: anywhere; }</style>
  </head>
  <body>
    <script type="application/json" id="uf-embed-data">${scriptJson(data)}</script>
    <script>(${embedScript.toString()})(${scriptJson(constants)}, ${embedOptions.toString()}, ${indexReader.toString()}, ${loadIndex.toString()});</script>
  </body>
</html>
`;
}

/**
 * The embed page's script, run in the browser as written: the frame for the URL's example and
 * target, with `location.replace` so Back skips this page, or a message, written as text. A preview
 * the page already knows opens at once. The indexes of the others are read together, and the first
 * in order that has the example opens it.
 */
async function embedScript(
	constants: {
		file: string;
		example: string;
		target: string;
		load: string;
		options: EmbedParamNames;
		index: LoadRules;
	},
	readOptions: typeof embedOptions,
	makeReader: typeof indexReader,
	load: typeof loadIndex,
): Promise<void> {
	const { sources } = JSON.parse(
		document.getElementById("uf-embed-data")!.textContent,
	) as EmbedData;
	const params = new URLSearchParams(location.search);
	const example = params.get(constants.example);
	const target = params.get(constants.target);
	const say = (...lines: Array<string>) => {
		document.body.replaceChildren(
			...lines.map((text) => {
				const paragraph = document.createElement("p");
				paragraph.textContent = text;
				return paragraph;
			}),
		);
	};
	/** Opens a frame page, or the embed page of a preview on another host, which takes the target. */
	const open = (src: string, remote?: { target: string }) => {
		const options = readOptions(params, constants.options);
		if ("error" in options) {
			say(options.error);
			return;
		}
		const url = new URL(src, location.href);
		url.searchParams.set(constants.example, example!);
		if (remote) {
			url.searchParams.set(constants.target, remote.target);
		}
		// Its host's files keep their names after a redeploy, so each load asks for them again.
		const token = params.get(constants.load) ?? (remote ? Date.now().toString(36) : undefined);
		if (token !== undefined) {
			url.searchParams.set(constants.load, token);
		}
		// As given: the frame reads `true` as the right, as this page did.
		if (options.controls) {
			url.searchParams.set(constants.options.controls, params.get(constants.options.controls)!);
		}
		if (options.theme) {
			url.searchParams.set(constants.options.theme, options.theme);
		}
		if (options.resize) {
			url.searchParams.set(constants.options.resize, "true");
		}
		if (options.collapsed) {
			url.searchParams.set(constants.options.collapsed, "true");
		}
		location.replace(url.href);
	};

	const known = sources.flatMap((each) => ("url" in each ? [] : [each]));
	// Two previews may share a target: the first that has the example opens it.
	const own = known
		.filter((each) => example !== null && each.examples.includes(example))
		.flatMap((each) => each.frames)
		.find((each) => each.target === target);
	if (own) {
		open(own.src);
		return;
	}
	const targets = new Set(known.flatMap((each) => each.frames.map((frame) => frame.target)));
	const problems: Array<string> = [];
	let outdated: string | undefined;
	const remotes = sources.filter((each) => "url" in each);
	if (remotes.length) {
		say("Loading…");
	}
	const read = makeReader(constants.index);
	for (const loading of remotes.map((each) => load(each, read, constants.index))) {
		const loaded = await loading;
		if ("problem" in loaded) {
			problems.push(loaded.problem);
			continue;
		}
		for (const each of loaded.index.targets) {
			targets.add(each.target);
		}
		if (
			target === null ||
			!loaded.index.targets.some((each) => each.target === target) ||
			!loaded.index.examples.some((each) => each.id === example)
		) {
			continue;
		}
		// That preview's own embed page would open the same outdated frame.
		if (loaded.outdated?.target === target) {
			outdated ??= loaded.outdated.message;
			continue;
		}
		open(new URL(constants.file, loaded.url).href, { target });
		return;
	}
	const list = [...targets].join(", ");
	if (outdated !== undefined) {
		say(outdated);
	} else if (!example || !target) {
		say(
			`Open an example with ${constants.file}?${constants.example}=<id>&${constants.target}=<target>. The targets are ${list}.`,
			...problems,
		);
	} else if (!targets.has(target)) {
		say(
			`This preview has no target ${JSON.stringify(target)}. Its targets are ${list}.`,
			...problems,
		);
	} else {
		say(`This preview has no example ${JSON.stringify(example)}.`, ...problems);
	}
}
