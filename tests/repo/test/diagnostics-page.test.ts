// The diagnostics reference: an index (apps/web/content/docs/3.reference/2.diagnostics.md) with a
// row per catalogued code, and a page per code in the directory of the same name, which opens with
// the entry's title, severity and description as the catalogue words them. `docsUrl()` and
// `guideUrl()` send every diagnostic to its code's page, so neither may drift.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { BANDS, catalogue } from "@unframework.dev/diagnostics";
import { describe, expect, it } from "vitest";

import { root } from "./workspace.ts";

const index = readFileSync(
	join(root, "apps/web/content/docs/3.reference/2.diagnostics.md"),
	"utf8",
);
const PAGES = join(root, "apps/web/content/docs/3.reference/2.diagnostics");
const pages = new Map(
	readdirSync(PAGES).map((file) => [
		file.replace(/\.md$/, ""),
		readFileSync(join(PAGES, file), "utf8"),
	]),
);

/** A row of the index: the code, the page it links to, its anchor, its name and what it reports. */
const ROW = /^\| \[(UF\d{4})\]\(([^)]+)\)\{#(UF\d{4})\} *\| (.+?) *\| (.+?) *\|$/gm;

/** The index's rows in order, each with the band (`## …`) it's under. */
function rows() {
	return index.split(/^(?=## )/m).flatMap((section) => {
		const band = /^## (.*)\n/.exec(section)?.[1];
		return [...section.matchAll(ROW)].map(([, code, page, anchor, name, title]) => ({
			band,
			code,
			page,
			anchor,
			name,
			title,
		}));
	});
}

/** A page's frontmatter fields, as written but for their quotes, and its body. */
function parse(page: string) {
	const [, frontmatter = "", body = ""] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(page) ?? [];
	const fields = Object.fromEntries(
		[...frontmatter.matchAll(/^(\w+): (.+)$/gm)].map(([, name, value]) => [
			name,
			value!.replace(/^(["'])(.*)\1$/, "$2"),
		]),
	);
	return { fields, body };
}

describe("the diagnostics reference", () => {
	it("has a row for every catalogued code, in order, under its band", () => {
		expect(rows()).toEqual(
			[...catalogue.values()].map(({ code, name, title }) => ({
				band: BANDS[code.slice(0, 3)],
				code,
				// The site writes every path in lower case. The anchor keeps the code's own case, since
				// links to the code's section on this page came first.
				page: `/docs/reference/diagnostics/${code.toLowerCase()}`,
				anchor: code,
				name,
				title,
			})),
		);
	});

	// Every printed diagnostic links to its code's page, so a missing one is a dead link.
	it("has a page for every catalogued code, and no other", () => {
		expect([...pages.keys()].toSorted()).toEqual([...catalogue.keys()].toSorted());
	});

	it.each([...pages])("words %s's page as the catalogue does", (code, page) => {
		const entry = catalogue.get(code as never)!;
		const severity = entry.severity[0]!.toUpperCase() + entry.severity.slice(1);
		const { fields, body } = parse(page);
		expect(fields).toMatchObject({
			title: `${code} ${entry.name}`,
			description: `${severity}. ${entry.title}.`,
			// The sidebar lists the index alone.
			navigation: "false",
		});
		// So the button is the page's way back to the index.
		expect(page).toMatch(
			/^links:\n {2}- label: All diagnostics\n {4}to: \/docs\/reference\/diagnostics$/m,
		);
		// A copied code block carries `<!-- prettier-ignore -->`, which keeps oxfmt off its code.
		const text = body.replaceAll("<!-- prettier-ignore -->\n", "");
		const opening = `\n## What the compiler found\n\n${entry.description.trimEnd()}\n\n## Repair\n`;
		expect(text.slice(0, opening.length)).toBe(opening);
	});
});
