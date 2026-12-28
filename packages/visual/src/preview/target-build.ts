// A static preview's targets, built one after another in this process (ADR-0111): what `buildPreview`
// runs with a concurrency of 1, and what each process of a parallel build runs for its one target
// (ADR-0182).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { ResolvedConfig, TargetName } from "@unframework.dev/compiler";
import { loadToolchain } from "@unframework.dev/testing/config";

import { entryControls, entryLayouts } from "./catalogue.ts";
import type { PreviewCatalogue } from "./catalogue.ts";
import type { PropControl } from "./controls.ts";
import { targetServerOptions } from "./index.ts";
import type { PreviewOptions } from "./index.ts";
import { staticExampleTransform } from "./instrument.ts";
import { STATIC_RENDERS_DIR } from "./protocol.ts";
import type { StaticRender } from "./protocol.ts";
import { buildTarget, renderTargetEntries } from "./servers.ts";
import type { StaticRenders } from "./servers.ts";

/**
 * Builds each target's frame into `<out>/<target>/`, one after another, with `NODE_ENV` set to
 * `development` until they are built.
 */
export async function buildTargets(
	root: string,
	out: string,
	config: ResolvedConfig,
	targets: ReadonlyArray<TargetName>,
	catalogue: PreviewCatalogue,
	toolchainDirs: PreviewOptions["toolchainDirs"],
): Promise<void> {
	const entries = Object.fromEntries(
		[...catalogue.examples, ...catalogue.components].map((entry) => [entry.key, entry.file]),
	);
	const props = initialProps(catalogue);
	const layouts = entryLayouts(catalogue);
	const controls = entryControls(catalogue);
	const transformSource = staticExampleTransform(root, catalogue);
	// Vite builds for production unless `NODE_ENV` says otherwise, and sets it when unset; the
	// frames are development builds, as the dev servers serve them (`buildTarget`).
	const nodeEnv = process.env.NODE_ENV;
	process.env.NODE_ENV = "development";
	try {
		for (const target of targets) {
			const server = targetServerOptions(
				root,
				config,
				target,
				entries,
				toolchainDirs,
				layouts,
				transformSource,
				controls,
			);
			const dir = join(out, target);
			if ((await loadToolchain(target)).renderCommandName === undefined) {
				await buildTarget(server, dir);
				continue;
			}
			// A target with no client runtime: rendered now, since the site has no server to render it.
			const rendered = await renderTargetEntries(server, props);
			const renders: Record<string, StaticRenders[string]> = {};
			const files: Array<[string, StaticRender]> = [];
			for (const [index, [entry, { component, ...result }]] of Object.entries(rendered).entries()) {
				const file = `${STATIC_RENDERS_DIR}/${index}.json`;
				renders[entry] = { component, file };
				files.push([file, { props: props[entry] ?? {}, ...result }]);
			}
			await buildTarget(server, dir, renders);
			mkdirSync(join(dir, STATIC_RENDERS_DIR), { recursive: true });
			for (const [file, render] of files) {
				writeFileSync(join(dir, file), JSON.stringify(render));
			}
		}
	} finally {
		if (nodeEnv === undefined) {
			delete process.env.NODE_ENV;
		} else {
			process.env.NODE_ENV = nodeEnv;
		}
	}
}

/**
 * The props the shell first sends each entry: none for an example, and for a component each
 * required prop at its control's initial value, since an optional one starts unset (`controls.ts`).
 */
export function initialProps(catalogue: PreviewCatalogue): Record<string, Record<string, unknown>> {
	const props: Record<string, Record<string, unknown>> = {};
	for (const example of catalogue.examples) {
		props[example.key] = {};
	}
	for (const component of catalogue.components) {
		props[component.key] = Object.fromEntries(
			component.controls
				.filter((control: PropControl) => !control.optional)
				.map((control) => [control.name, control.initial]),
		);
	}
	return props;
}
