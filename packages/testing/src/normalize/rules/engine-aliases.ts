import type { BrowserEngine } from "../../harness.ts";
import { parseStyle, printStyle, split } from "../style.ts";
import type { Declaration } from "../style.ts";
import { attributeName, forEachElement } from "../tree.ts";
import type { TreeParent } from "../tree.ts";

/** Gives a declaration list Chromium's spelling of one thing an engine writes another way. */
type Spelling = (declarations: ReadonlyArray<Declaration>) => Array<Declaration>;

/** Renames `alias` to `property`, and keeps its value. */
function renamed(alias: string, property: string): Spelling {
	return (declarations) =>
		declarations.map((declaration) =>
			declaration.property === alias ? { ...declaration, property } : declaration,
		);
}

/** Rewrites the value of `property`. */
function respelled(property: string, spell: (value: string) => string): Spelling {
	return (declarations) =>
		declarations.map((declaration) =>
			declaration.property === property && declaration.value !== undefined
				? { ...declaration, value: spell(declaration.value) }
				: declaration,
		);
}

/** A font family of several words, which only Chromium quotes. */
const UNQUOTED_WORDS = /^[^"'()]+ [^"'()]+$/;

/** `UF Test Sans, serif` → `"UF Test Sans", serif`. */
const quotedFamilies = respelled("font-family", (value) =>
	split(value, ",")
		.map((family) => family.trim())
		.map((family) => (UNQUOTED_WORDS.test(family) ? `"${family}"` : family))
		.join(", "),
);

/** Firefox writes an outline's color, style and width, and Chromium the reverse. */
const outlineWidthFirst = respelled("outline", (value) => split(value, " ").toReversed().join(" "));

const STROKE = "-webkit-text-stroke";

/**
 * WebKit writes the two longhands, in the order they were set, where the other engines write the
 * shorthand in the first one's place. They must agree on `!important`, as a shorthand has one.
 */
const joinedTextStroke: Spelling = (declarations) => {
	const width = declarations.find(({ property }) => property === `${STROKE}-width`);
	const color = declarations.find(({ property }) => property === `${STROKE}-color`);
	if (!width || !color || width.important !== color.important) {
		return [...declarations];
	}
	const joined = { ...width, property: STROKE, value: `${width.value} ${color.value}` };
	const [first, second] =
		declarations.indexOf(width) < declarations.indexOf(color) ? [width, color] : [color, width];
	return declarations
		.filter((declaration) => declaration !== second)
		.map((declaration) => (declaration === first ? joined : declaration));
};

/** WebKit writes the prefixed property as the standard one, with a keyword that marks it. */
const LEGACY_CLAMP = / -webkit-legacy$/;

const prefixedLineClamp: Spelling = (declarations) =>
	declarations.map((declaration) =>
		declaration.property === "line-clamp" && LEGACY_CLAMP.test(declaration.value ?? "")
			? {
					...declaration,
					property: "-webkit-line-clamp",
					value: declaration.value!.replace(LEGACY_CLAMP, ""),
				}
			: declaration,
	);

/**
 * What each engine's `style.cssText` spells another way than Chromium, which writes every
 * committed expectation. Only a spelling of the same property and value is listed, so a value
 * still compares as it is.
 */
const ENGINE_SPELLINGS: Readonly<Partial<Record<BrowserEngine, ReadonlyArray<Spelling>>>> = {
	firefox: [
		// Firefox parses `-webkit-box-orient` as an alias of its own property.
		renamed("-moz-box-orient", "-webkit-box-orient"),
		quotedFamilies,
		outlineWidthFirst,
	],
	webkit: [quotedFamilies, joinedTextStroke, prefixedLineClamp],
};

/**
 * Rule 3b: gives every `style` attribute Chromium's spelling of what the engine the DOM was read
 * in serialises its own way (ADR-0081, amending ADR-0031, and ADR-0191). The engine renders the
 * source's style (L8 checks it), but its `cssText` spells it another way, so its DOM never
 * matched an expectation Chromium wrote. Only the named engine's spellings are rewritten: a
 * value that differs still differs, and so does every other `-moz-*` property. It runs before
 * rule 4a, which sorts the declarations by their names.
 */
export function renameEngineAliases(root: TreeParent, engine?: BrowserEngine): void {
	const spellings = engine === undefined ? undefined : ENGINE_SPELLINGS[engine];
	if (!spellings) {
		return;
	}
	forEachElement(root, (element) => {
		for (const attribute of element.attrs) {
			if (attributeName(attribute) !== "style") {
				continue;
			}
			const read = printStyle(parseStyle(attribute.value));
			const spelled = printStyle(
				spellings.reduce<ReadonlyArray<Declaration>>(
					(declarations, spell) => spell(declarations),
					parseStyle(attribute.value),
				),
			);
			// A style with nothing to rewrite keeps its own formatting.
			if (spelled !== read) {
				attribute.value = spelled;
			}
		}
	});
}
