// The index a static preview publishes (ADR-0180): `preview.json`, at the site's root, which another
// preview's build reads to show this one's examples and components beside its own. It comes from
// another build, and by URL from another host, so `readPreviewIndex` checks every field before
// anything uses it.
import type { PropControl } from "./controls.ts";
import { STATIC_FRAME_FILE } from "./protocol.ts";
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
		targets: targets.map((target) => ({ target, frame: `${target}/${STATIC_FRAME_FILE}` })),
		examples: own.examples,
		components: own.components,
	};
}

/** What an index that can't be read says, after the reference's name. */
export const NO_INDEX: string = `has no valid ${PREVIEW_INDEX_FILE}: build that preview again with a version of Unframework that publishes one.`;

/** The index in a file's text, or why it can't be used, to finish a sentence that names its preview. */
export function readPreviewIndex(text: string): PreviewIndex | { problem: string } {
	let index: unknown;
	try {
		index = JSON.parse(text);
	} catch {
		return { problem: NO_INDEX };
	}
	if (!isObject(index) || !Number.isInteger(index.version)) {
		return { problem: NO_INDEX };
	}
	const version = index.version as number;
	if (version !== PREVIEW_INDEX_VERSION) {
		return {
			problem: `publishes version ${version} of ${PREVIEW_INDEX_FILE}, and this version of Unframework reads version ${PREVIEW_INDEX_VERSION}: ${
				version > PREVIEW_INDEX_VERSION
					? "it is newer, so update Unframework in this project."
					: "it is older, so build that preview again with a newer Unframework."
			}`,
		};
	}
	return isIndex(index) ? index : { problem: NO_INDEX };
}

/**
 * A frame page's path: one directory, then the page. With no dot or slash in the directory, it
 * never leaves the preview it belongs to.
 */
const FRAME_PATH = new RegExp(`^[\\w-]+/${STATIC_FRAME_FILE.replace(".", String.raw`\.`)}$`);

function isIndex(index: Record<string, unknown>): index is Record<string, unknown> & PreviewIndex {
	return (
		isListOf(index.shells, isString) &&
		isListOf(
			index.targets,
			(each) =>
				isObject(each) &&
				isString(each.target) &&
				isString(each.frame) &&
				FRAME_PATH.test(each.frame),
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
		)
	);
}

/** An entry whose key is its kind and its id, as `entryKey` writes it. */
function isEntry(value: unknown, kind: "example" | "component"): value is Record<string, unknown> {
	return isObject(value) && isString(value.id) && value.key === `${kind}:${value.id}`;
}

function isGroup(value: unknown): boolean {
	return (
		isObject(value) &&
		isString(value.component) &&
		isString(value.name) &&
		isListOf(
			value.controls,
			(each) => isControl(each) && isString((each as { key?: unknown }).key),
		) &&
		isListOf(value.setByExample, isString) &&
		isListOf(value.uncontrolled, isUncontrolled)
	);
}

function isUncontrolled(value: unknown): boolean {
	return isObject(value) && isString(value.name) && isString(value.type) && isString(value.reason);
}

/** Whether a value has the type each kind of control starts at. */
const CONTROL_VALUES: Readonly<Record<PropControl["kind"], (value: unknown) => boolean>> = {
	boolean: (value) => typeof value === "boolean",
	string: isString,
	number: Number.isFinite,
	select: isString,
};

function isControl(value: unknown): boolean {
	if (!isObject(value) || !isString(value.kind) || !Object.hasOwn(CONTROL_VALUES, value.kind)) {
		return false;
	}
	const isValue = CONTROL_VALUES[value.kind as PropControl["kind"]];
	return (
		isString(value.name) &&
		typeof value.optional === "boolean" &&
		isOptional(value.group, isString) &&
		isValue(value.initial) &&
		isOptional(value.default, isValue) &&
		(value.kind !== "select" || isListOf(value.options, isString))
	);
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
	return typeof value === "string";
}

function isOptional(value: unknown, check: (value: unknown) => boolean): boolean {
	return value === undefined || check(value);
}

function isListOf(value: unknown, check: (value: unknown) => boolean): boolean {
	return Array.isArray(value) && value.every((each) => check(each));
}
