// `buildPreview` (ADR-0111): the preview as a static site, for any static host. Each target's
// frame is built with Vite's `build` on its dev server's configuration, into `<out>/<target>/`,
// and the shell is written as `<out>/index.html`, framing each by a relative URL, so the site
// serves at any path with no server. A target with no client runtime (Astro) is rendered at build
// time with each entry's initial props, and its frame reads those renders. `<out>/embed.html`
// opens one example on one target by its own URL (ADR-0112). `<out>/preview.json` is the site's
// index, which another preview's build reads to show this one, and the shell shows the previews this
// one references beside its own, with none of their targets built again (ADR-0180).
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	realpathSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";

import { previewReferences } from "@unframework.dev/compiler";
import type {
	Diagnostic,
	PreviewReference,
	ResolvedConfig,
	TargetName,
} from "@unframework.dev/compiler";
import { loadToolchain } from "@unframework.dev/testing/config";

import { VisualUsageError } from "../run.ts";
import { entryControls, entryLayouts, readCatalogue } from "./catalogue.ts";
import type { PreviewCatalogue } from "./catalogue.ts";
import type { PropControl } from "./controls.ts";
import { embedData, embedPage } from "./embed.ts";
import { previewTargets, projectConfig, targetServerOptions } from "./index.ts";
import type { PreviewOptions } from "./index.ts";
import { staticExampleTransform } from "./instrument.ts";
import { PREVIEW_INDEX_FILE, previewIndex } from "./preview-index.ts";
import {
	EMBED_FILE,
	SHELLS_ELEMENT_ID,
	STATIC_FRAME_FILE,
	STATIC_RENDERS_DIR,
} from "./protocol.ts";
import type { StaticRender } from "./protocol.ts";
import { composeShell, copyReferences, readReferences } from "./references.ts";
import type { UnavailableReference } from "./references.ts";
import { buildTarget, renderTargetEntries } from "./servers.ts";
import type { StaticRenders } from "./servers.ts";
import { scriptJson, shellData, shellPage } from "./shell.ts";

/** Where a static preview goes, relative to the root: a dot directory, which discovery skips. */
export const DEFAULT_PREVIEW_OUT = ".unframework/preview";

/** The file that marks a directory a static preview wrote, which a later build may empty. */
export const PREVIEW_MARKER = ".unframework-preview";

/** The options of {@link buildPreview}. */
export interface BuildPreviewOptions {
	/** The project's root, where `unframework.config.ts` lies. */
	root: string;
	/** The targets to build: every one of the project's by default, in the project's order. */
	targets?: ReadonlyArray<TargetName>;
	/** The site's directory, relative to the root: {@link DEFAULT_PREVIEW_OUT} by default. */
	out?: string;
	/** Where a target's compiler stack resolves from, as {@link PreviewOptions.toolchainDirs}. */
	toolchainDirs?: PreviewOptions["toolchainDirs"];
	/**
	 * The built previews to show beside the project's own, by name: each one's URL, or its directory,
	 * relative to the root (ADR-0180). By default the configuration's `preview.references`, or none
	 * when `targets` is given, since such a build may be the one that writes them.
	 */
	references?: Readonly<Record<string, string>>;
	/** Builds none of the project's own targets, and shows the references alone. */
	referencesOnly?: boolean;
}

/** A static preview, written. */
export interface BuiltPreview {
	/** The site's directory (absolute), whose `index.html` is the shell. */
	out: string;
	/** The targets built, in the order the shell shows them. */
	targets: Array<TargetName>;
	/** The names of the references the shell shows (ADR-0180). */
	references: Array<string>;
	/** The references by URL that could not be used, which the shell names with the reason. */
	unavailable: Array<UnavailableReference>;
	/** The catalogue's warnings: UF7012 on an example's malformed doc comment (ADR-0110). */
	diagnostics: Array<Diagnostic>;
}

/**
 * Writes the static preview of a project into its `out` directory, emptied first, and resolves
 * once every target is built and every render server closed. Throws a {@link VisualUsageError} on
 * an `out` that holds the root or is not empty and no earlier build wrote, a target the project
 * lacks, a reference by path that can't be used, or nothing to show, and an error on a
 * configuration, a toolchain or a build that fails.
 */
export async function buildPreview(options: BuildPreviewOptions): Promise<BuiltPreview> {
	const root = realpathSync(options.root);
	const out = resolve(root, options.out ?? DEFAULT_PREVIEW_OUT);
	checkPreviewOut(root, out);
	const config = await projectConfig(root);
	const references = requestedReferences(root, config, options);
	checkReferencePaths(references, out);
	const requested = options.referencesOnly ? [] : previewTargets(config.targets, options.targets);
	const catalogue: PreviewCatalogue = options.referencesOnly
		? { examples: [], components: [], diagnostics: [] }
		: await readCatalogue(root, config.srcDir);
	const entries = Object.fromEntries(
		[...catalogue.examples, ...catalogue.components].map((entry) => [entry.key, entry.file]),
	);
	const isEmpty = !Object.keys(entries).length;
	// With references, a project with nothing of its own is a shell for them, unless it was asked for
	// a target.
	if (isEmpty && (!references.length || options.targets?.length)) {
		throw new VisualUsageError(
			`Nothing to preview under ${root}: add an example (*.example.uf.tsx) or a component under ${config.srcDir}.`,
		);
	}
	const targets = isEmpty ? [] : requested;
	const { loaded, unavailable } = await readReferences(references);
	if (!targets.length && !loaded.length) {
		throw new VisualUsageError(
			`Nothing to preview: no reference can be used.\n${unavailable.map(({ message }) => `  ${message}`).join("\n")}`,
		);
	}

	// Emptied once the configuration and the references loaded: a build that cannot start keeps the
	// last site.
	rmSync(out, { recursive: true, force: true });
	mkdirSync(out, { recursive: true });
	writeFileSync(join(out, PREVIEW_MARKER), "");
	// Vite builds for production unless `NODE_ENV` says otherwise, and sets it when unset; the
	// frames are development builds, as the dev servers serve them (`buildTarget`).
	if (targets.length) {
		const nodeEnv = process.env.NODE_ENV;
		process.env.NODE_ENV = "development";
		try {
			await buildTargets(root, out, config, targets, catalogue, entries, options.toolchainDirs);
		} finally {
			if (nodeEnv === undefined) {
				delete process.env.NODE_ENV;
			} else {
				process.env.NODE_ENV = nodeEnv;
			}
		}
	}
	const shells = config.preview?.shells ?? [];
	// The copied pages too: this site's list decides who drives its frames, never a source's.
	for (const page of [
		...targets.map((target) => join(target, STATIC_FRAME_FILE)),
		...(await copyReferences(loaded, out)),
	]) {
		const file = join(out, page);
		writeFileSync(file, withShells(readFileSync(file, "utf8"), shells));
	}
	const own = shellData(
		catalogue,
		targets.map((target) => ({ target, src: `./${target}/${STATIC_FRAME_FILE}` })),
	);
	const shell = composeShell(own, loaded, unavailable);
	const index = previewIndex(own, targets, shells);
	writeFileSync(join(out, "index.html"), shellPage(shell));
	writeFileSync(join(out, EMBED_FILE), embedPage(embedData(shell, shell.frames)));
	writeFileSync(join(out, PREVIEW_INDEX_FILE), JSON.stringify(index));
	return {
		out,
		targets,
		references: loaded.map((each) => each.name),
		unavailable,
		diagnostics: catalogue.diagnostics,
	};
}

/** The shells element of a frame page, as {@link withShells} writes it. */
const SHELLS_ELEMENT = new RegExp(
	`<script type="application/json" id="${SHELLS_ELEMENT_ID}">.*?</script>`,
	"gs",
);

/** A frame page with these shells in place of any it lists, and no element for none (ADR-0180). */
export function withShells(page: string, shells: ReadonlyArray<string>): string {
	const bare = page.replaceAll(SHELLS_ELEMENT, "");
	return shells.length
		? bare.replace(
				"</head>",
				() =>
					`<script type="application/json" id="${SHELLS_ELEMENT_ID}">${scriptJson(shells)}</script></head>`,
			)
		: bare;
}

/**
 * The references a build shows: the ones given, or else the configuration's, which a build of
 * chosen targets leaves out, since the previews they name may not be built yet (ADR-0180).
 */
function requestedReferences(
	root: string,
	config: ResolvedConfig,
	options: BuildPreviewOptions,
): ReadonlyArray<PreviewReference> {
	if (options.referencesOnly && options.targets?.length) {
		throw new VisualUsageError(
			"--references-only builds none of the project's targets: drop it, or drop --target.",
		);
	}
	const { references, problems } = previewReferences(options.references ?? {}, root);
	if (problems.length) {
		throw new VisualUsageError(
			problems.map(({ name, problem }) => `--reference ${name} ${problem}`).join("\n"),
		);
	}
	const shown =
		options.references || options.targets?.length ? references : (config.preview?.references ?? []);
	if (options.referencesOnly && !shown.length) {
		throw new VisualUsageError(
			"--references-only needs a reference: name one with --reference <name>=<url or path>, or in preview.references in unframework.config.ts.",
		);
	}
	return shown;
}

/** Refuses a reference the build would empty with `out`, or whose copy would hold the site itself. */
function checkReferencePaths(references: ReadonlyArray<PreviewReference>, out: string): void {
	const site = realPath(out);
	for (const reference of references) {
		if (!("directory" in reference)) {
			continue;
		}
		const directory = realPath(reference.directory);
		if (contains(site, directory) || contains(directory, site)) {
			throw new VisualUsageError(
				`--out ${out} and the reference "${reference.name}" at ${reference.directory} overlap: the build empties --out, so give each a directory of its own.`,
			);
		}
	}
}

/** A path with the links in the part of it that exists resolved. */
function realPath(path: string): string {
	return existsSync(path) || dirname(path) === path
		? realpathSync(path)
		: join(realPath(dirname(path)), relative(dirname(path), path));
}

/** Builds each target's frame into `<out>/<target>/`, one after another. */
async function buildTargets(
	root: string,
	out: string,
	config: ResolvedConfig,
	targets: ReadonlyArray<TargetName>,
	catalogue: PreviewCatalogue,
	entries: Readonly<Record<string, string>>,
	toolchainDirs: PreviewOptions["toolchainDirs"],
): Promise<void> {
	const props = initialProps(catalogue);
	const layouts = entryLayouts(catalogue);
	const controls = entryControls(catalogue);
	const transformSource = staticExampleTransform(root, catalogue);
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
}

/**
 * Refuses an `out` the build must not empty: the root or a directory above it, or one that is
 * not empty and that no earlier build wrote, as `unframework visual` refuses its run directory.
 */
export function checkPreviewOut(root: string, out: string): void {
	if (contains(out, root)) {
		throw new VisualUsageError(
			`--out ${out} holds the project: the build empties its directory, so name one of its own, such as ${DEFAULT_PREVIEW_OUT}.`,
		);
	}
	if (!existsSync(out)) {
		return;
	}
	if (!statSync(out).isDirectory()) {
		throw new VisualUsageError(
			`--out ${out} is a file: name a directory, such as ${DEFAULT_PREVIEW_OUT}.`,
		);
	}
	const entries = readdirSync(out);
	if (entries.length && !entries.includes(PREVIEW_MARKER)) {
		throw new VisualUsageError(
			`--out ${out} is not empty and no earlier build wrote it: the build empties its directory, so name a new one.`,
		);
	}
}

/** Whether `path` is `directory` or lies inside it. */
function contains(directory: string, path: string): boolean {
	const rel = relative(directory, path);
	return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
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
