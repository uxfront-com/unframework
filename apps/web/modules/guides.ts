import { join } from "node:path";

import { defineNuxtModule } from "@nuxt/kit";

import { writeGuides } from "../scripts/guides";

const GUIDES_SOURCE = "content/guides";

/**
 * Publishes a repair guide for each diagnostic code at `/guides/<code>.md`, the link `guideUrl()` in
 * @unframework.dev/diagnostics prints (ADR-0173). Each is its source in `content/guides` under its
 * catalogue entry, written as a static file while the site builds.
 *
 * A server route can't compose them: the bundler rewrites text inside the catalogue there, so
 * `import.meta.env.DEV` in a description comes out as Nitro's own variable. The files are written in
 * `build:before`, since Nuxt empties its build directory after the modules load.
 */
export default defineNuxtModule({
	meta: { name: "guides" },
	setup(_options, nuxt) {
		const dir = join(nuxt.options.buildDir, "guides");
		nuxt.options.nitro.publicAssets ||= [];
		nuxt.options.nitro.publicAssets.push({ dir, baseURL: "/guides", maxAge: 0 });
		nuxt.hook("build:before", () => {
			writeGuides(join(nuxt.options.rootDir, GUIDES_SOURCE), dir);
		});
	},
});
