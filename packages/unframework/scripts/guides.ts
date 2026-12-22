/**
 * The repair guides (ADR-0171): `guides/<code>.md` holds what the catalogue doesn't say about a
 * diagnostic, which is how an agent repairs it, an example and the command that confirms it. The
 * build composes each with its catalogue entry and writes it to `dist/guides/<code>.md`.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { lookup } from "@unframework.dev/diagnostics";

/** The directory of the guides' sources, and its name in the build's output. */
const GUIDES = "guides";
const GUIDES_DIRECTORY: string = fileURLToPath(new URL(`../${GUIDES}`, import.meta.url));

/** Keeps oxfmt off a code block. A line of its own, indented where the block is in a list. */
const FORMATTER_MARKER = /^[ \t]*<!-- prettier-ignore -->\n/gm;

/** Every guide's source, by the code its file is named after. */
export function readGuides(): Map<string, string> {
	const files = readdirSync(GUIDES_DIRECTORY).filter((file) => file.endsWith(".md"));
	return new Map(
		files
			.toSorted()
			.map((file) => [
				file.slice(0, -".md".length),
				readFileSync(join(GUIDES_DIRECTORY, file), "utf8"),
			]),
	);
}

/** A guide as it ships: the catalogue's entry for `code`, then the source without its markers. */
export function composeGuide(code: string, source: string): string {
	const entry = lookup(code);
	if (!entry) {
		throw new Error(`${GUIDES}/${code}.md names no code in the diagnostics catalogue.`);
	}
	const severity = entry.severity[0]!.toUpperCase() + entry.severity.slice(1);
	return [
		`# ${entry.code} ${entry.name}`,
		`**${severity}.** ${entry.title}.`,
		"## What the compiler found",
		entry.description.trimEnd(),
		source.replaceAll(FORMATTER_MARKER, ""),
	].join("\n\n");
}

/** Writes every composed guide to `guides/` in a build's output directory. */
export function writeGuides(outDir: string): void {
	const composed = [...readGuides()].map(
		([code, source]) => [code, composeGuide(code, source)] as const,
	);
	const directory = join(outDir, GUIDES);
	mkdirSync(directory, { recursive: true });
	for (const [code, guide] of composed) {
		writeFileSync(join(directory, `${code}.md`), guide);
	}
}
