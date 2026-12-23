/**
 * The repair guides (ADR-0173): `content/guides/<code>.md` holds what the catalogue doesn't say
 * about a diagnostic, which is how an agent repairs it, an example and the command that confirms it.
 * A published guide is that source under its catalogue entry. This file imports nothing of Nuxt, so
 * `tests/repo` checks the guides without the site.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { lookup } from "@unframework.dev/diagnostics";

/** Keeps oxfmt off a code block. A line of its own, indented where the block is in a list. */
const FORMATTER_MARKER = /^[ \t]*<!-- prettier-ignore -->\n/gm;

/** Every guide's source in a directory, by the code its file is named after. */
export function readGuides(directory: string): Map<string, string> {
	const files = readdirSync(directory).filter((file) => file.endsWith(".md"));
	return new Map(
		files
			.toSorted()
			.map((file) => [file.slice(0, -".md".length), readFileSync(join(directory, file), "utf8")]),
	);
}

/** A guide as it's published: the catalogue's entry for `code`, then the source without its markers. */
export function composeGuide(code: string, source: string): string {
	const entry = lookup(code);
	if (!entry) {
		throw new Error(`content/guides/${code}.md names no code in the diagnostics catalogue.`);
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

/** Composes every guide in `from`, and writes each to `to/<code>.md`. */
export function writeGuides(from: string, to: string): void {
	const composed = [...readGuides(from)].map(
		([code, source]) => [code, composeGuide(code, source)] as const,
	);
	mkdirSync(to, { recursive: true });
	for (const [code, guide] of composed) {
		writeFileSync(join(to, `${code}.md`), guide);
	}
}
