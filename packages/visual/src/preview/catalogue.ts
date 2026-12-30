// What the preview lists (ADR-0088): the project's examples, as `unframework visual` finds them,
// with the metadata their doc comments give (ADR-0110, ADR-0114), and its components, the default export of each `.uf.tsx` file under `srcDir`, with the
// controls their props get, and each example's controls: one group for each component it renders
// (ADR-0113), a control starting at the example's own value where its `@controls` names the prop
// (ADR-0186). Read once, when the preview starts.
import { globSync } from "node:fs";
import { relative, resolve, sep } from "node:path";

import { createFileResolver, createSyntacticOracle } from "@unframework.dev/compiler";
import type { Diagnostic } from "@unframework.dev/compiler";

import {
	discoverExamples,
	EXAMPLE_SUFFIX,
	readExampleMetadata,
	SKIPPED_DIRECTORIES,
} from "../examples.ts";
import type { Example } from "../examples.ts";
import { composeKit } from "./compose.ts";
import type { ComposeKit } from "./compose.ts";
import { propControls } from "./controls.ts";
import type { PropControls } from "./controls.ts";
import { exampleControls, readIfExists } from "./instrument.ts";
import type { ExampleControlGroup } from "./instrument.ts";
import type { PreviewLayout } from "./protocol.ts";

/** A component's file suffix. */
const COMPONENT_SUFFIX = ".uf.tsx";

/** One entry the shell can select: an example, or a component with its controls. */
export type PreviewEntry =
	| ({
			kind: "example";
			key: string;
			id: string;
			file: string;
			/** The example's controls, by component: none for one the preview serves as written. */
			controls: Array<ExampleControlGroup>;
	  } & Pick<Example, "category" | "title" | "description" | "order" | "layout">)
	| ({ kind: "component"; key: string; id: string; file: string; name: string } & PropControls);

/**
 * The key the frames and the shell's URL name an entry by: its kind and its id, since an example
 * kept beside its component (`src/Card.example.uf.tsx`, `src/Card.uf.tsx`) has the component's id.
 */
export function entryKey(kind: PreviewEntry["kind"], id: string): string {
	return `${kind}:${id}`;
}

/**
 * What the shell lists, in order: the examples, sorted as {@link compareExamples} says, then the
 * components, sorted by id.
 */
export interface PreviewCatalogue {
	examples: Array<Extract<PreviewEntry, { kind: "example" }>>;
	components: Array<Extract<PreviewEntry, { kind: "component" }>>;
	/**
	 * UF7012 for each malformed tag in an example's doc comment, and for each prop its `@controls`
	 * names that can't start a control (ADR-0186): warnings, which the commands print.
	 */
	diagnostics: Array<Diagnostic>;
}

const kit = composeKit();

/** The examples' order (ADR-0110), which a composed page sorts by too. */
export const compareExamples: ComposeKit["compareExamples"] = kit.compareExamples;

/** The components' order, by their files' paths, which a composed page sorts by too. */
export const compareComponents: ComposeKit["compareComponents"] = kit.compareComponents;

/** The id of a file: its path from the root, with forward slashes, without its suffix. */
function idOf(root: string, file: string, suffix: string): string {
	return relative(root, file).split(sep).join("/").slice(0, -suffix.length);
}

/**
 * Every `.uf.tsx` file under `srcDir` but the examples, sorted by id, skipping the directories
 * discovery skips (`node_modules`, `dist` and dot directories).
 */
export function discoverComponentFiles(srcDir: string): Array<string> {
	const entries = globSync(`**/*${COMPONENT_SUFFIX}`, {
		cwd: srcDir,
		withFileTypes: true,
		exclude: (entry) => SKIPPED_DIRECTORIES.includes(entry.name) || entry.name.startsWith("."),
	});
	return entries
		.filter((entry) => !entry.isDirectory() && !entry.name.endsWith(EXAMPLE_SUFFIX))
		.map((entry) => resolve(entry.parentPath, entry.name))
		.toSorted();
}

/**
 * The catalogue of a project. A component is a file's default export, since an Astro output module
 * holds one component; a file with none, or one that does not compile, is left out, and the
 * project's own `unframework check` says why.
 */
export async function readCatalogue(root: string, srcDir: string): Promise<PreviewCatalogue> {
	const metadata = await readExampleMetadata(root, discoverExamples({ root }));
	// The syntactic oracle reads the types a prop imports, so an alias resolves to its literals.
	const typeOracle = createSyntacticOracle({ root, readFile: readIfExists });
	// The catalogue is read once, so the examples share one reading of the components (ADR-0179).
	const resolver = createFileResolver({
		root,
		readFile: readIfExists,
		typeOracle,
		immutable: true,
	});
	const components: PreviewCatalogue["components"] = [];
	try {
		for (const file of discoverComponentFiles(srcDir)) {
			const path = relative(root, file).split(sep).join("/");
			// The resolver reads a child's API for an importer: a file at the root imports this one.
			const specifier = path.startsWith(".") ? path : `./${path}`;
			const api = await resolver({ specifier, importer: "preview.uf.tsx" }).catch(() => undefined);
			const component = api?.components.find((each) => each.export === "default");
			if (!component) {
				continue;
			}
			const id = idOf(root, file, COMPONENT_SUFFIX);
			components.push({
				kind: "component",
				key: entryKey("component", id),
				id,
				file,
				name: component.name,
				...propControls(component.props),
			});
		}
		const examples: PreviewCatalogue["examples"] = [];
		const diagnostics = [...metadata.diagnostics];
		for (const {
			id,
			file,
			category,
			title,
			description,
			order,
			layout,
		} of metadata.examples.toSorted(compareExamples)) {
			const source = await readIfExists(file);
			const controls =
				source === undefined
					? undefined
					: await exampleControls(source, file, root, resolver, components);
			diagnostics.push(...(controls?.diagnostics ?? []));
			examples.push({
				kind: "example",
				key: entryKey("example", id),
				id,
				file,
				controls: controls?.groups ?? [],
				category,
				title,
				...(description === undefined ? {} : { description }),
				...(order === undefined ? {} : { order }),
				...(layout === undefined ? {} : { layout }),
			});
		}
		return { examples, components, diagnostics };
	} finally {
		await typeOracle.dispose();
	}
}

/** The control groups of each example that has any, by key, for an embed's controls (ADR-0116). */
export function entryControls(
	catalogue: PreviewCatalogue,
): Record<string, Array<ExampleControlGroup>> {
	return Object.fromEntries(
		catalogue.examples.flatMap((entry) =>
			entry.controls.length ? [[entry.key, entry.controls]] : [],
		),
	);
}

/** The layout of each example that sets one, by key, for the frames (ADR-0114). */
export function entryLayouts(catalogue: PreviewCatalogue): Record<string, PreviewLayout> {
	return Object.fromEntries(
		catalogue.examples.flatMap((entry) => (entry.layout ? [[entry.key, entry.layout]] : [])),
	);
}
