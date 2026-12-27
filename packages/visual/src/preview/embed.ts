// The preview's embed page (ADR-0112): `embed.html?example=<id>&target=<target>` opens one example
// on one target by its own URL, which any page may put in an iframe. The page is static, like the
// shell: its data is written into it as JSON and its script is the function below. It checks the
// example and the target against its own lists, then replaces itself with that target's frame page
// in standalone mode, or with the embed page of a preview it references by URL (ADR-0180), so it
// only ever sends the browser to a preview the build knew. A
// missing or unknown value shows a message instead, since a static host's own 404 page for a frame
// that isn't there can be blank. It forwards the embed's options, `controls`, `theme`, `resize`
// and `collapsed`, once they hold values it takes, and only those (ADR-0116, ADR-0141).
import { embedOptions } from "./embed-options.ts";
import type { EmbedParamNames } from "./embed-options.ts";
import {
	COLLAPSED_PARAM,
	CONTROLS_PARAM,
	EMBED_FILE,
	EXAMPLE_KEY_PREFIX,
	EXAMPLE_PARAM,
	RESIZE_PARAM,
	TARGET_PARAM,
	THEME_PARAM,
} from "./protocol.ts";
import { scriptJson } from "./shell.ts";
import type { ShellData } from "./shell.ts";

/**
 * What the embed page is given: each frame page's URL, as the shell gets it (absolute in
 * development, relative in a static preview), and the examples' ids, in the catalogue's order.
 */
export interface EmbedData {
	frames: Array<{
		target: string;
		src: string;
		/**
		 * Set when `src` is another preview's embed page, for a reference by URL (ADR-0180): its frame's
		 * URL is not public, and its embed page's is. That page takes the target too.
		 */
		embed?: true;
		/** The examples' ids of a frame whose preview lacks some of `examples` (ADR-0180). */
		examples?: Array<string>;
	}>;
	examples: Array<string>;
}

/** The embed page's data, from the examples and the shell's frames. */
export function embedData(
	catalogue: { examples: ReadonlyArray<{ id: string }> },
	frames: ShellData["frames"],
): EmbedData {
	return {
		frames: frames.map(({ target, src, reference, entries }) => ({
			target,
			// A frame is `<directory>/frame.html`, one directory below its preview's embed page.
			...(reference === undefined
				? { src }
				: { src: new URL(`../${EMBED_FILE}`, src).href, embed: true }),
			...(entries
				? {
						examples: entries
							.filter((key) => key.startsWith(EXAMPLE_KEY_PREFIX))
							.map((key) => key.slice(EXAMPLE_KEY_PREFIX.length)),
					}
				: {}),
		})),
		examples: catalogue.examples.map((example) => example.id),
	};
}

/** The embed page. */
export function embedPage(data: EmbedData): string {
	const constants = {
		file: EMBED_FILE,
		example: EXAMPLE_PARAM,
		target: TARGET_PARAM,
		options: {
			controls: CONTROLS_PARAM,
			theme: THEME_PARAM,
			resize: RESIZE_PARAM,
			collapsed: COLLAPSED_PARAM,
		},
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
    <script>(${embedScript.toString()})(${scriptJson(constants)}, ${embedOptions.toString()});</script>
  </body>
</html>
`;
}

/**
 * The embed page's script, run in the browser as written: the frame for the URL's example and
 * target, with `location.replace` so Back skips this page, or a message, written as text.
 */
function embedScript(
	constants: {
		file: string;
		example: string;
		target: string;
		options: EmbedParamNames;
	},
	readOptions: typeof embedOptions,
): void {
	const data = JSON.parse(document.getElementById("uf-embed-data")!.textContent) as EmbedData;
	const params = new URLSearchParams(location.search);
	const example = params.get(constants.example);
	const target = params.get(constants.target);
	const targets = data.frames.map((frame) => frame.target).join(", ");
	const say = (text: string) => {
		const paragraph = document.createElement("p");
		paragraph.textContent = text;
		document.body.replaceChildren(paragraph);
	};
	if (!example || !target) {
		say(
			`Open an example with ${constants.file}?${constants.example}=<id>&${constants.target}=<target>. The targets are ${targets}.`,
		);
		return;
	}
	const frames = data.frames.filter((each) => each.target === target);
	if (!frames.length) {
		say(`This preview has no target ${JSON.stringify(target)}. Its targets are ${targets}.`);
		return;
	}
	// Two previews may share a target: the first that has the example opens it.
	const frame = frames.find((each) => (each.examples ?? data.examples).includes(example));
	if (!frame) {
		say(`This preview has no example ${JSON.stringify(example)}.`);
		return;
	}
	const options = readOptions(params, constants.options);
	if ("error" in options) {
		say(options.error);
		return;
	}
	const url = new URL(frame.src, location.href);
	url.searchParams.set(constants.example, example);
	if (frame.embed) {
		url.searchParams.set(constants.target, target);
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
}
