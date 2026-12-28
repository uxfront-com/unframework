// The index a static preview publishes (ADR-0180): `preview.json`, at the site's root, which another
// preview reads to show this one's examples and components beside its own: its build, and by URL
// its page each time it loads (ADR-0183). It comes from another build, and by URL from another
// host, so `indexReader` checks every field before anything uses it. Browser-safe: a page carries
// the reader through `toString()`, so it reads nothing from outside its body.
import type { PropControl } from "./controls.ts";
import { STATIC_FRAME_FILE, UNLISTED_VIEW } from "./protocol.ts";
import type { ShellData } from "./shell.ts";

/** The index's file, beside the shell: `<out>/preview.json`. */
export const PREVIEW_INDEX_FILE = "preview.json";

/**
 * The version of the index's shape and of the messages between a shell and a frame, together. A
 * change that breaks either raises it. An added field does not.
 */
export const PREVIEW_INDEX_VERSION = 1;

/** What a built preview publishes about itself, for a preview that references it (ADR-0180). */
export interface PreviewIndex {
	version: typeof PREVIEW_INDEX_VERSION;
	/** The origins whose pages may drive its frames, as its `preview.shells` lists them. */
	shells: Array<string>;
	/**
	 * What its frames answer to a page `shells` leaves out: its examples, as written (ADR-0183).
	 * Absent from a preview built by 0.11.0, whose frames answer such a page nothing, and whose
	 * Astro frame may read a render the browser kept from an earlier deploy.
	 */
	unlisted?: typeof UNLISTED_VIEW;
	/** Its own targets, and each one's frame page: `<directory>/frame.html`, relative to the index. */
	targets: Array<{ target: string; frame: string }>;
	/** Its own examples, in the order its page lists them. */
	examples: ShellData["examples"];
	/** Its own components, in the order its page lists them. */
	components: ShellData["components"];
}

/** The index of a preview: its own targets and entries, never those of its references. */
export function previewIndex(
	own: Pick<ShellData, "examples" | "components">,
	targets: ReadonlyArray<string>,
	shells: ReadonlyArray<string>,
): PreviewIndex {
	return {
		version: PREVIEW_INDEX_VERSION,
		shells: [...shells],
		unlisted: UNLISTED_VIEW,
		targets: targets.map((target) => ({ target, frame: `${target}/${STATIC_FRAME_FILE}` })),
		examples: own.examples,
		components: own.components,
	};
}

/** What an index that can't be read says, after the reference's name. */
export const NO_INDEX: string = `has no valid ${PREVIEW_INDEX_FILE}: build that preview again with a version of Unframework that publishes one.`;

/** What {@link indexReader} checks an index against, as data a page can be given. */
export interface IndexRules {
	/** The index's file name. */
	file: string;
	version: number;
	/** The file name of each target's frame page. */
	frameFile: string;
	/** The one value of `unlisted`. */
	unlisted: string;
	/** What an index that isn't one says. */
	invalid: string;
}

/** The rules of this version. */
export const INDEX_RULES: IndexRules = {
	file: PREVIEW_INDEX_FILE,
	version: PREVIEW_INDEX_VERSION,
	frameFile: STATIC_FRAME_FILE,
	unlisted: UNLISTED_VIEW,
	invalid: NO_INDEX,
};

/** Reads an index's text, or says why it can't be used, to finish a sentence that names its preview. */
export type IndexReader = (text: string) => PreviewIndex | { problem: string };

/** Makes the reader, in Node and in a page alike: it refuses another version, and any wrong field. */
export function indexReader(rules: IndexRules): IndexReader {
	const isObject = (value: unknown): value is Record<string, unknown> =>
		typeof value === "object" && value !== null && !Array.isArray(value);
	const isString = (value: unknown): value is string => typeof value === "string";
	const isOptional = (value: unknown, check: (value: unknown) => boolean): boolean =>
		value === undefined || check(value);
	const isListOf = (value: unknown, check: (value: unknown) => boolean): boolean =>
		Array.isArray(value) && value.every((each) => check(each));

	// A frame page's path: one directory, then the page. With no dot or slash in the directory, it
	// never leaves the preview it belongs to.
	const isFramePath = (path: string): boolean => {
		const [directory, file, ...rest] = path.split("/");
		return /^[\w-]+$/.test(directory!) && file === rules.frameFile && !rest.length;
	};

	/** Whether a value has the type each kind of control starts at. */
	const controlValues: Readonly<Record<PropControl["kind"], (value: unknown) => boolean>> = {
		boolean: (value) => typeof value === "boolean",
		string: isString,
		number: Number.isFinite,
		select: isString,
	};
	const isControl = (value: unknown): boolean => {
		if (!isObject(value) || !isString(value.kind) || !Object.hasOwn(controlValues, value.kind)) {
			return false;
		}
		const isValue = controlValues[value.kind as PropControl["kind"]];
		return (
			isString(value.name) &&
			typeof value.optional === "boolean" &&
			isOptional(value.group, isString) &&
			isValue(value.initial) &&
			isOptional(value.default, isValue) &&
			(value.kind !== "select" || isListOf(value.options, isString))
		);
	};
	const isUncontrolled = (value: unknown): boolean =>
		isObject(value) && isString(value.name) && isString(value.type) && isString(value.reason);
	const isGroup = (value: unknown): boolean =>
		isObject(value) &&
		isString(value.component) &&
		isString(value.name) &&
		isListOf(
			value.controls,
			(each) => isControl(each) && isString((each as { key?: unknown }).key),
		) &&
		isListOf(value.setByExample, isString) &&
		isListOf(value.uncontrolled, isUncontrolled);

	/** An entry whose key is its kind and its id, as `entryKey` writes it. */
	const isEntry = (
		value: unknown,
		kind: "example" | "component",
	): value is Record<string, unknown> =>
		isObject(value) && isString(value.id) && value.key === `${kind}:${value.id}`;

	const isIndex = (
		index: Record<string, unknown>,
	): index is Record<string, unknown> & PreviewIndex =>
		isListOf(index.shells, isString) &&
		isOptional(index.unlisted, (value) => value === rules.unlisted) &&
		isListOf(
			index.targets,
			(each) =>
				isObject(each) && isString(each.target) && isString(each.frame) && isFramePath(each.frame),
		) &&
		isListOf(
			index.examples,
			(each) =>
				isEntry(each, "example") &&
				isListOf(each.category, isString) &&
				isString(each.title) &&
				isOptional(each.description, isString) &&
				isOptional(each.order, Number.isFinite) &&
				isListOf(each.controls, isGroup),
		) &&
		isListOf(
			index.components,
			(each) =>
				isEntry(each, "component") &&
				isString(each.name) &&
				isListOf(each.controls, isControl) &&
				isListOf(each.uncontrolled, isUncontrolled),
		);

	return (text) => {
		let index: unknown;
		try {
			index = JSON.parse(text);
		} catch {
			return { problem: rules.invalid };
		}
		if (!isObject(index) || !Number.isInteger(index.version)) {
			return { problem: rules.invalid };
		}
		const version = index.version as number;
		if (version !== rules.version) {
			return {
				problem: `publishes version ${version} of ${rules.file}, and this version of Unframework reads version ${rules.version}: ${
					version > rules.version
						? "it is newer, so update Unframework in this project."
						: "it is older, so build that preview again with a newer Unframework."
				}`,
			};
		}
		if (!isIndex(index)) {
			return { problem: rules.invalid };
		}
		return index.targets.length
			? index
			: {
					problem:
						"has no target of its own, only references: reference the previews it shows instead.",
				};
	};
}

/** The reader, for the build. */
export const readPreviewIndex: IndexReader = indexReader(INDEX_RULES);
