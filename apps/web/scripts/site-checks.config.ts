// The search and AI search rules the built site keeps (apps/web/README.md, "The SEO check").
// `pnpm check:seo` runs them on dist with `site-checks seo`. The parsing profile reads each page
// as this site's own checker did before it moved to the shared package, so the rules check what
// they checked then.

import { catalogue, docsUrl, guideUrl } from "@unframework.dev/diagnostics";
import { defineConfig } from "@uxfront/site-checks";

/** A fenced code block, indented where it's in a list. */
const CODE_BLOCK = /^([ \t]*)(`{3,}).*\n[\s\S]*?^\1\2`*[ \t]*$/gm;

/** Where `_redirects` sends a path, by the first rule that matches it, as Cloudflare reads the file. */
function redirectOf(redirects: string, path: string): string | undefined {
	for (const line of redirects.split("\n")) {
		const [from, to] = line.trim().split(/\s+/);
		// A placeholder, like `:code`, stands for one segment.
		if (
			from &&
			new RegExp(`^${from.replaceAll(".", String.raw`\.`).replaceAll(/:\w+/g, "[^/]+")}$`).test(
				path,
			)
		) {
			return to;
		}
	}
	return undefined;
}

export default defineConfig({
	site: "https://unframework.dev",
	parse: {
		scope: "head",
		titleScope: "head",
		titleTag: "any",
		trimTitle: "before-decode",
		quotes: "any",
		caseSensitiveTags: false,
		tagEnd: "word",
		metaKey: "property-first",
		trimValues: false,
		decode: ["numeric", "amp", "lt", "gt", "quot", "apos"],
		decodeOrder: "one-pass",
		decodeIgnoreCase: true,
		count: "utf-16",
		h1: "rendered",
		nodes: "graph-or-block",
		typeArrays: false,
		jsonLdType: "exact",
		blankLines: "whitespace",
		trimSitemap: true,
		mergeDuplicateLocs: false,
		headersParser: "lines",
	},
	rules: {
		"sitemap-duplicates": true,
		lastmod: { format: "date", realDate: "date-only" },
		"sitemap-pages": { paths: "exact" },
		"sitemap-indexable": {
			sources: [
				{ type: "meta", names: ["robots"], word: true, property: true },
				{ type: "redirects" },
				// The host rules keep www and workers.dev out of the index, not a path of this host.
				{ type: "headers", hosts: "ignore", word: true },
			],
		},
		"sitemap-coverage": true,
		canonical: { exactlyOne: true, rel: "exact", requireHref: true },
		lang: { lang: false },
		"open-graph": { url: "loc" },
		"og-image-size-tags": true,
		"og-image-file": { types: ["png", "jpeg"], png: "name" },
		twitter: { card: "any" },
		"twitter-text": true,
		"json-ld-types": {
			types: {
				"/": ["WebSite", "SoftwareSourceCode", "Organization"],
				"/docs/*": ["TechArticle", "BreadcrumbList"],
			},
		},
		"json-ld-breadcrumbs": { scope: ["/docs/*"], nodes: "first", item: ["url"] },
		"json-ld-article": { scope: ["/docs/*"] },
		// UXFront publishes the site, so no page names Unframework as an organisation.
		"json-ld-organization": { name: "Unframework", scope: ["*"] },
		"robots-sitemap": { match: "trimmed" },
		// The package's nine AI crawlers, the list this site allows by name (plan decision Q1).
		"robots-crawlers": { allow: "first", case: "exact", groupRules: "allow-disallow" },
		llms: { first: "non-empty" },
		"llms-summary": { position: "second" },
		"llms-links": { scope: ["/docs/*"], form: "parens" },
		"llms-full": true,
		"redirects-permanent": { needsDestination: true },
		"headers-noindex": {
			patterns: ["https://www.unframework.dev/*", "https://:version.:subdomain.workers.dev/*"],
		},
	},
	extraRules: [
		{
			// Released compilers print these links, so each must keep opening its code's page, or the
			// page's markdown copy (ADR-0173).
			id: "diagnostic-links",
			check({ read, report }) {
				const redirects = read("_redirects") ?? "";
				for (const code of catalogue.keys()) {
					for (const [link, extension, opening] of [
						[docsUrl(code), ".html", `<title>${code} `],
						[guideUrl(code), "", `# ${code} `],
					] as const) {
						const { pathname } = new URL(link);
						for (const path of [pathname, pathname.toLowerCase()]) {
							const to = redirectOf(redirects, path);
							const file = to && read(`${to.slice(1)}${extension}`);
							if (!file) {
								report(path, `opens no file in dist: _redirects sends it to ${to ?? "nothing"}`);
							} else if (!file.includes(opening)) {
								report(path, `opens ${to}, which isn't ${code}'s`);
							}
						}
					}
				}
			},
		},
		{
			// The shared rule, `markdown-clean`, reads a table in a code block as a leftover one, and a
			// diagnostic's example can hold one.
			id: "llms-full-clean",
			check({ read, report }) {
				const text = read("llms-full.txt") ?? "";
				if (/^\s*<(?:table|thead|tbody|tr)\b/im.test(text.replaceAll(CODE_BLOCK, ""))) {
					report("llms-full.txt", "has an HTML table");
				}
				if (text.includes("&#x22;")) {
					report("llms-full.txt", "has &#x22;, left over from an MDC attribute");
				}
			},
		},
	],
});
