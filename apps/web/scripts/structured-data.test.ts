import assert from "node:assert/strict";
import { test } from "node:test";

import {
	breadcrumbList,
	homeGraph,
	rewriteJsonLd,
	techArticle,
} from "../app/lib/structured-data.ts";

const SITE = "https://unframework.dev";
const sections = {
	"/docs/getting-started": "/docs/getting-started/introduction",
	"/docs/components": "/docs/components/props",
};

await test("homeGraph", async (t) => {
	await t.test("describes the site and the software, published by UXFront, not Unframework", () => {
		const graph = homeGraph("The compiler.")["@graph"] as Array<Record<string, unknown>>;
		assert.deepEqual(
			graph.map((node) => [node["@type"], node.name]),
			[
				["WebSite", "Unframework"],
				["SoftwareSourceCode", "Unframework"],
				["Organization", "UXFront"],
			],
		);
		const [website, software, organization] = graph;
		assert.deepEqual(website!.publisher, { "@id": organization!["@id"] });
		assert.deepEqual(website!.about, { "@id": software!["@id"] });
		assert.equal(software!.codeRepository, "https://github.com/uxfront-com/unframework");
		assert.equal(software!.programmingLanguage, "TypeScript");
	});
});

await test("techArticle", async (t) => {
	const article = {
		"@context": "https://schema.org",
		"@type": "Article",
		headline: "Props",
		url: `${SITE}/docs/components/props`,
		publisher: { "@type": "Organization", name: "Unframework" },
	};

	await t.test("turns Docus's Article into a TechArticle that points at the homepage's ids", () => {
		const result = techArticle(article, { dateModified: "2026-11-04", image: `${SITE}/og.png` });
		assert.equal(result["@type"], "TechArticle");
		assert.equal(result.headline, "Props");
		assert.equal(result.dateModified, "2026-11-04");
		assert.equal(result.image, `${SITE}/og.png`);
		assert.equal(
			(result.publisher as Record<string, unknown>)["@id"],
			"https://uxfront.com/#organization",
		);
		assert.equal((result.publisher as Record<string, unknown>).name, "UXFront");
		assert.equal((result.isPartOf as Record<string, unknown>)["@id"], `${SITE}/#website`);
	});

	await t.test("leaves out a date or an image it doesn't have", () => {
		const result = techArticle(article, {});
		assert.equal("dateModified" in result, false);
		assert.equal("image" in result, false);
	});
});

await test("breadcrumbList", async (t) => {
	const list = (...items: Array<[string, string]>) => ({
		"@type": "BreadcrumbList",
		itemListElement: items.map(([name, path], index) => ({
			"@type": "ListItem",
			position: index + 1,
			name,
			item: `${SITE}${path}`,
		})),
	});
	const items = (result: Record<string, unknown>) =>
		(result.itemListElement as Array<{ position: number; name: string; item: string }>).map(
			({ position, name, item }) => `${position} ${name} ${item.slice(SITE.length)}`,
		);

	await t.test("starts from the homepage and links a section's first page", () => {
		const result = breadcrumbList(
			list(["Components", "/docs/components"], ["State", "/docs/components/state"]),
			sections,
		);
		assert.deepEqual(items(result), [
			"1 Unframework /",
			"2 Components /docs/components/props",
			"3 State /docs/components/state",
		]);
	});

	await t.test("drops the section on its own first page", () => {
		const result = breadcrumbList(
			list(
				["Getting started", "/docs/getting-started"],
				["Introduction", "/docs/getting-started/introduction"],
			),
			sections,
		);
		assert.deepEqual(items(result), [
			"1 Unframework /",
			"2 Introduction /docs/getting-started/introduction",
		]);
	});

	await t.test("copes with a list without items", () => {
		assert.deepEqual(items(breadcrumbList({ "@type": "BreadcrumbList" }, sections)), [
			"1 Unframework /",
		]);
	});
});

await test("rewriteJsonLd", async (t) => {
	const url = `${SITE}/docs/components/props`;
	const image = `${SITE}/_og/props.png`;
	const page = { image, lastmod: { "/docs/components/props": "2026-11-04" }, sections };
	const website = { "@type": "WebSite", "@id": `${SITE}/#website`, name: "Unframework" };
	const webPage = { "@type": "WebPage", "@id": `${url}#webpage`, url };
	const imageObject = { "@type": "ImageObject", "@id": `${url}#/schema/image/1`, url: image };
	// The nodes nuxt-schema-org renders for a docs page.
	const docsGraph = {
		"@context": "https://schema.org",
		"@graph": [
			website,
			webPage,
			{
				"@type": ["Article", "TechArticle"],
				"@id": `${url}#article`,
				headline: "Props",
				image: { "@id": imageObject["@id"] },
				isPartOf: { "@id": webPage["@id"] },
			},
			{
				"@type": "BreadcrumbList",
				"@id": `${url}#breadcrumb`,
				itemListElement: [
					{
						"@type": "ListItem",
						position: 1,
						name: "Components",
						item: `${SITE}/docs/components`,
					},
					{ "@type": "ListItem", position: 2, name: "Props", item: url },
				],
			},
			imageObject,
		],
	};
	const nodesOf = (block: Record<string, unknown>) =>
		block["@graph"] as Array<Record<string, unknown>>;

	await t.test("makes a graph's article a TechArticle, with its page's URL, date and image", () => {
		const article = nodesOf(rewriteJsonLd(docsGraph, page))[2]!;
		assert.equal(article["@type"], "TechArticle");
		assert.equal(article["@id"], `${url}#article`);
		assert.equal(article.headline, "Props");
		assert.equal(article.url, url);
		assert.equal(article.dateModified, "2026-11-04");
		assert.equal(article.image, image);
		assert.equal((article.publisher as Record<string, unknown>).name, "UXFront");
	});

	await t.test("starts a graph's breadcrumbs from the homepage", () => {
		const breadcrumbs = nodesOf(rewriteJsonLd(docsGraph, page))[3]!;
		assert.equal(breadcrumbs["@id"], `${url}#breadcrumb`);
		assert.deepEqual(
			(breadcrumbs.itemListElement as Array<{ item: string }>).map(({ item }) => item),
			[`${SITE}/`, url],
		);
	});

	await t.test("keeps the graph's context, its order and its other nodes", () => {
		const result = rewriteJsonLd(docsGraph, page);
		assert.equal(result["@context"], "https://schema.org");
		const nodes = nodesOf(result);
		assert.equal(nodes.length, 5);
		assert.deepEqual([nodes[0], nodes[1], nodes[4]], [website, webPage, imageObject]);
	});

	await t.test("turns a standalone Organization into the homepage's graph", () => {
		const result = rewriteJsonLd(
			{ "@type": "Organization", name: "Unframework", description: "The compiler." },
			page,
		);
		assert.deepEqual(result, homeGraph("The compiler."));
	});

	await t.test("rewrites a standalone Article by its own URL", () => {
		const result = rewriteJsonLd({ "@type": "Article", url }, page);
		assert.equal(result["@type"], "TechArticle");
		assert.equal(result.url, url);
		assert.equal(result.dateModified, "2026-11-04");
	});

	await t.test("leaves an article without a URL or a known date without them", () => {
		const result = rewriteJsonLd({ "@graph": [{ "@type": "Article" }] }, page);
		const [article] = nodesOf(result);
		assert.equal("url" in article!, false);
		assert.equal("dateModified" in article!, false);
	});

	await t.test("leaves its own output as it is", () => {
		for (const block of [docsGraph, { "@type": "Organization", description: "The compiler." }]) {
			const once = rewriteJsonLd(block, page);
			assert.deepEqual(rewriteJsonLd(once, page), once);
		}
	});
});
