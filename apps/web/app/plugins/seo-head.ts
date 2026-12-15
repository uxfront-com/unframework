import seoData from "#seo-data";
import { SITE_URL } from "~/data/site";
import { rewriteJsonLd } from "~/lib/structured-data";

// Marks the meta tags this plugin fills in from the page's own tags.
const INFER = "data-seo-infer";

interface Tag {
	tag: string;
	props: Record<string, unknown>;
	innerHTML?: unknown;
}

/**
 * Completes the head that `useUxHead` (@uxfront/layer-ui) and Docus's `useSeo`
 * write, since both live outside the app (audit findings O2, S1, S2 and S3):
 *
 * - `twitter:title` and `twitter:description` from the Open Graph tags, and an
 *   `og:image:alt` for an image that has none (the docs' generated cards).
 * - The homepage's Organization becomes its graph, and the docs' article a
 *   TechArticle whose breadcrumbs link pages (app/lib/structured-data.ts).
 *
 * An Unhead hook rather than copies of Docus's page and `useSeo`, which would
 * drift with every Docus update: this reads the tags they write, whatever their
 * code, and `check:seo` fails if their shape changes under it. It runs on the
 * server and the client alike, so hydration keeps the same tags. Docus renders
 * its JSON-LD on the server only, so after a client-side navigation that stays
 * the first page's.
 */
export default defineNuxtPlugin(() => {
	const head = injectHead();

	// Low priority, so a page's own tag wins. A placeholder left empty isn't
	// rendered (Unhead drops a meta tag without content).
	head.push({
		meta: [
			{ name: "twitter:title", content: "", [INFER]: "og:title", tagPriority: "low" },
			{ name: "twitter:description", content: "", [INFER]: "og:description", tagPriority: "low" },
			{ property: "og:image:alt", content: "", [INFER]: "og:image:alt", tagPriority: "low" },
		],
	});

	head.use({
		key: "seo-head",
		hooks: {
			"tags:beforeResolve": ({ tags }: { tags: Array<Tag> }) => {
				const placeholders = tags.filter((tag) => typeof tag.props[INFER] === "string");
				const meta = (key: string) =>
					tags.find(
						(tag) => tag.tag === "meta" && !placeholders.includes(tag) && metaKey(tag) === key,
					)?.props.content as string | undefined;

				for (const tag of placeholders) {
					const source = tag.props[INFER] as string;
					delete tag.props[INFER];
					if (source !== "og:image:alt") {
						tag.props.content = meta(source);
					} else if (meta("og:image") && !meta("og:image:alt") && meta("og:title")) {
						tag.props.content = `${meta("og:title")}, a page of the Unframework docs`;
					}
				}
			},

			// nuxt-schema-org writes Docus's graph during `tags:resolve`, so this runs after it,
			// whichever plugin registers first.
			"tags:afterResolve": ({ tags }: { tags: Array<Tag> }) => {
				// nuxt-og-image makes the URL absolute only as the tags render.
				const og = tags.find((tag) => tag.tag === "meta" && metaKey(tag) === "og:image")?.props
					.content as string | undefined;
				const image = og?.startsWith("/") ? `${SITE_URL}${og}` : og;

				for (const tag of tags) {
					if (tag.tag !== "script" || tag.props.type !== "application/ld+json") {
						continue;
					}
					const block = parse(tag.innerHTML);
					if (block) {
						const { lastmod, sections } = seoData;
						tag.innerHTML = JSON.stringify(rewriteJsonLd(block, { image, lastmod, sections }));
					}
				}
			},
		},
	});
});

function metaKey(tag: Tag) {
	return (tag.props.property ?? tag.props.name) as string | undefined;
}

function parse(content: unknown): Record<string, unknown> | undefined {
	if (content && typeof content === "object") {
		return content as Record<string, unknown>;
	}
	if (typeof content !== "string") {
		return undefined;
	}
	try {
		return JSON.parse(content) as Record<string, unknown>;
	} catch {
		return undefined;
	}
}
