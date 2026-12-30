// An example's controls (ADR-0113): the preview gives an example one optional prop per control,
// and binds it on each instance of the control's component that leaves that prop unset, so the
// example's own values hold. A prop the example's `@controls` names is the exception (ADR-0186):
// its control starts at the value every instance sets, and is bound on each with that value as
// its fallback. The rewrite exists only for the preview's servers, through the unframework
// plugin's `transformSource`: `unframework visual`, the tests and the corpus read the example as
// written.
import { readFile } from "node:fs/promises";
import { posix } from "node:path";

import { compile, createFileResolver, createSyntacticOracle } from "@unframework.dev/compiler";
import type { Diagnostic, Resolver } from "@unframework.dev/compiler";
import { createDiagnostic } from "@unframework.dev/diagnostics";
import { walk } from "@unframework.dev/ir";
import type { ComponentNode, PropAttribute, UfModule } from "@unframework.dev/ir";

import { EXAMPLE_SUFFIX, readControlsTag } from "../examples.ts";
import type { ControlsTag, NamedProp } from "../examples.ts";
import { startingAt } from "./controls.ts";
import type { PropControl, PropControls, UncontrolledProp } from "./controls.ts";

/** A live control of an example: a prop of one component, sent under its own key. */
export type ExampleControl = PropControl & {
	/** The prop the example takes for it, `ufControl<n>`: unique across the example. */
	key: string;
};

/** The controls of one component an example renders, in the order of its first instance. */
export interface ExampleControlGroup {
	/** The catalogue component's id. */
	component: string;
	/** Its name. */
	name: string;
	/**
	 * The props an instance leaves unset somewhere, and those the example's `@controls` starts at
	 * the value it sets (ADR-0186), in member order: each optional.
	 */
	controls: Array<ExampleControl>;
	/** The controllable props every instance sets, but those `@controls` starts, in member order. */
	setByExample: Array<string>;
	/** The props no control can set, as a component entry lists them. */
	uncontrolled: Array<UncontrolledProp>;
}

/** A catalogue component, as the analysis matches an instance to it. */
export interface CatalogueComponent extends PropControls {
	id: string;
	name: string;
	/** Its file, absolute. */
	file: string;
}

/** One instance of a catalogue component in an example's render. */
interface Instance {
	component: CatalogueComponent;
	/** The props the child declares now, as the import's API reads them. */
	declared: Set<string>;
	/** The props the instance sets, by name. */
	set: Map<string, PropAttribute>;
	/** Where its binding goes: just after `<Name`. */
	insertAt: number;
}

/** An example the preview can instrument: its instances, and where its parameter goes. */
interface Analysis {
	instances: Array<Instance>;
	/** Just after the `(` of the default export's empty parameter list. */
	parameterAt: number;
}

/** The example's file as its diagnostics name it: from the root, with forward slashes. */
const filenameOf = (root: string, file: string) => posix.relative(toPosix(root), toPosix(file));

/** The prefix of a control's key. */
const KEY_PREFIX = "ufControl";

/** The name the example's parameter takes, unless the source already uses it. */
const PARAMETER = "ufPreview";

const toPosix = (path: string) => path.replaceAll("\\", "/");

/**
 * Analyses an example: the instances of catalogue components its default export renders, and
 * where its parameter goes. Gives `undefined` for an example that does not compile, declares
 * props (UF7011) or whose text the analysis cannot place, which the preview serves as written,
 * so the real compile reports its real errors.
 */
async function analyse(
	source: string,
	file: string,
	root: string,
	resolver: Resolver,
	components: ReadonlyArray<CatalogueComponent>,
): Promise<Analysis | undefined> {
	const filename = filenameOf(root, file);
	let ir: UfModule | undefined;
	try {
		const result = await compile(source, { filename, targets: [], resolve: resolver });
		if (result.diagnostics.some((each) => each.severity === "error")) {
			return undefined;
		}
		ir = result.ir;
	} catch {
		return undefined;
	}
	if (!ir) {
		return undefined;
	}
	const local = ir.exports.find((each) => each.kind === "default")?.local;
	const example = ir.components.find((each) => each.name === local);
	if (!example || example.propsParameter) {
		return undefined;
	}
	const parameterAt = emptyParameters(source, example.name, example.span);
	if (parameterAt === undefined) {
		return undefined;
	}

	// A local name of an imported default export, by the catalogue component its file is.
	const byFile = new Map(components.map((each) => [toPosix(each.file), each]));
	const directory = posix.dirname(toPosix(file));
	const imported = new Map<string, { component: CatalogueComponent; declared: Set<string> }>();
	for (const each of ir.imports ?? []) {
		const component = byFile.get(posix.join(directory, each.file));
		if (!component) {
			continue;
		}
		const api = each.api.components.find((entry) => entry.export === "default");
		const declared = new Set(api?.props.map((prop) => prop.name));
		for (const name of each.names) {
			if (name.kind === "Component" && name.imported === "default") {
				imported.set(name.local, { component, declared });
			}
		}
	}

	// Only the default export's render: a component the file declares is not the example, and an
	// instance under `<component is>` is a `Dynamic` node, whose candidates all take its attributes.
	const instances: Array<Instance> = [];
	let placed = true;
	walk(example.render, {
		enter(node) {
			if (node.kind !== "Component") {
				return;
			}
			const match = imported.get(node.component);
			if (!match) {
				return;
			}
			const insertAt = afterTagName(source, node);
			if (insertAt === undefined) {
				placed = false;
				return;
			}
			const set = new Map(
				node.attributes.flatMap((attribute) =>
					attribute.kind === "Prop" ? [[attribute.name, attribute] as const] : [],
				),
			);
			instances.push({ ...match, set, insertAt });
		},
	});
	if (!placed) {
		return undefined;
	}
	instances.sort((a, b) => a.insertAt - b.insertAt);
	return { instances, parameterAt };
}

/**
 * Just after the `(` of `function <name>()`, from the component's span, or `undefined` when the
 * text there is not that empty list.
 */
function emptyParameters(
	source: string,
	name: string,
	span: { start: number; end: number },
): number | undefined {
	const pattern = new RegExp(`\\bfunction\\s+${name}\\s*\\(\\s*\\)`, "y");
	const text = source.slice(span.start, span.end);
	for (let index = text.indexOf("function"); index !== -1;) {
		pattern.lastIndex = index;
		const match = pattern.exec(text);
		if (match) {
			return span.start + index + match[0].indexOf("(") + 1;
		}
		index = text.indexOf("function", index + 1);
	}
	return undefined;
}

/** Just after `<Name` of an instance, checked against the source, or `undefined`. */
function afterTagName(source: string, node: ComponentNode): number | undefined {
	const open = `<${node.component}`;
	if (!source.startsWith(open, node.span.start)) {
		return undefined;
	}
	const at = node.span.start + open.length;
	return /[\s/>]/.test(source[at] ?? "") ? at : undefined;
}

/** The controls an example's `@controls` starts, by component and by prop. */
type Starts = Map<CatalogueComponent, Map<string, PropControl>>;

/**
 * The control each prop `@controls` names starts as (ADR-0186): the component's own, optional, at
 * the value every instance sets. A name that can't apply gets none, and the end of the sentence
 * that says why: a component the example doesn't render, or that two it renders share the name of,
 * a prop with no control, an instance that leaves it unset or sets a value the control can't start
 * at, or two instances with different values.
 */
function startingControls(
	instances: ReadonlyArray<Instance>,
	named: ReadonlyArray<NamedProp>,
): { starts: Starts; refused: Array<[name: NamedProp, why: string]> } {
	const starts: Starts = new Map();
	const refused: Array<[NamedProp, string]> = [];
	for (const name of named) {
		const rendered = [
			...new Set(
				instances.flatMap(({ component }) =>
					component.name === name.component ? [component] : [],
				),
			),
		];
		const [component] = rendered;
		const control = component?.controls.find((each) => each.name === name.prop);
		const start = !component
			? `it renders no component named ${name.component} that the preview lists`
			: rendered.length > 1
				? `two components it renders are named ${name.component}`
				: control
					? startOf(control, instancesOf(instances, component))
					: `${name.component} has no control for ${name.prop}`;
		if (typeof start === "string") {
			refused.push([name, start]);
		} else {
			starts.set(component!, (starts.get(component!) ?? new Map()).set(name.prop, start));
		}
	}
	return { starts, refused };
}

const instancesOf = (instances: ReadonlyArray<Instance>, component: CatalogueComponent) =>
	instances.filter((each) => each.component === component);

/**
 * A control as optional, starting at the one literal each of its component's instances sets its
 * prop to, or the end of the sentence that says why it can't.
 */
function startOf(control: PropControl, instances: ReadonlyArray<Instance>): PropControl | string {
	const { name } = instances[0]!.component;
	const values = instances.map((each) => each.set.get(control.name)?.value.code);
	if (values.includes(undefined)) {
		return `an instance of ${name} leaves it unset`;
	}
	const starts = values.map((value) => startingAt({ ...control, optional: true }, value!));
	const unread = values[starts.indexOf(undefined)];
	if (unread !== undefined) {
		return `an instance of ${name} sets it to ${unread}, which is not a value its control can start at`;
	}
	return new Set(starts.map((each) => each!.default)).size > 1
		? `its instances of ${name} set it to different values`
		: starts[0]!;
}

/** The example's name, as its file has it. */
const exampleName = (filename: string) => posix.basename(filename).slice(0, -EXAMPLE_SUFFIX.length);

/** How to repair a name that an example with controls can't start. */
const NAME_HELP =
	"Name a prop that every instance of its component sets to the same literal: a string, a number, a boolean or one of the prop's options.";

/** Why no name applies on an example that {@link analyse} gives nothing for. */
const NO_CONTROLS = "the preview gives this example no controls";

/**
 * UF7012, at the tag, for each prop of `@controls` that can't start its control, with `help` for
 * how to repair it.
 */
function refusals(
	tag: ControlsTag,
	filename: string,
	refused: ReadonlyArray<[name: NamedProp, why: string]>,
	help: string,
): Array<Diagnostic> {
	const example = exampleName(filename);
	return refused.map(([name, why]) =>
		createDiagnostic("UF7012", {
			file: filename,
			// A tag that names a prop has its span.
			span: tag.span!,
			message: `The example ${example}'s @controls names ${name.component}.${name.prop}, but ${why}, so that prop is as it is without the tag.`,
			help,
		}),
	);
}

/** What {@link exampleControls} gives. */
export interface ExampleControls {
	groups: Array<ExampleControlGroup>;
	/** UF7012 at the example's `@controls`, for the tag or for a prop it names that can't apply. */
	diagnostics: Array<Diagnostic>;
}

/**
 * The control groups of an example, in the order of each component's first instance. A component
 * with no controllable prop gets none. A prop the example's `@controls` names is a live control
 * that starts at the value every instance sets (ADR-0186). Any other controllable prop that every
 * instance sets is named as set by the example, and the rest are live controls. Each live control
 * has a key numbered across the example, group by group, in member order. Gives no group for an
 * example the preview cannot instrument, and refuses every prop its `@controls` names.
 */
export async function exampleControls(
	source: string,
	file: string,
	root: string,
	resolver: Resolver,
	components: ReadonlyArray<CatalogueComponent>,
): Promise<ExampleControls> {
	const filename = filenameOf(root, file);
	const tag = readControlsTag(source, filename);
	const analysis = await analyse(source, file, root, resolver, components);
	if (!analysis) {
		// No name can apply, so each one is refused, as on an example with controls.
		const help = `The preview gives controls to an example that compiles and whose default export has an empty parameter list, like \`function ${exampleName(filename)}()\`.`;
		const refused = tag.props.map((name): [NamedProp, string] => [name, NO_CONTROLS]);
		return {
			groups: [],
			diagnostics: [...tag.diagnostics, ...refusals(tag, filename, refused, help)],
		};
	}
	const { starts, refused } = startingControls(analysis.instances, tag.props);
	const order: Array<CatalogueComponent> = [];
	for (const { component } of analysis.instances) {
		if (!order.includes(component)) {
			order.push(component);
		}
	}
	const groups: Array<ExampleControlGroup> = [];
	let next = 0;
	for (const component of order) {
		if (!component.controls.length) {
			continue;
		}
		const instances = instancesOf(analysis.instances, component);
		const controls: Array<ExampleControl> = [];
		const setByExample: Array<string> = [];
		for (const control of component.controls) {
			const start = starts.get(component)?.get(control.name);
			if (!start && instances.every((each) => each.set.has(control.name))) {
				setByExample.push(control.name);
			} else {
				controls.push({ ...(start ?? control), optional: true, key: `${KEY_PREFIX}${next++}` });
			}
		}
		groups.push({
			component: component.id,
			name: component.name,
			controls,
			setByExample,
			uncontrolled: component.uncontrolled,
		});
	}
	return {
		groups,
		diagnostics: [...tag.diagnostics, ...refusals(tag, filename, refused, NAME_HELP)],
	};
}

/**
 * The example with its controls bound, or `undefined` to serve it as written: when it has no live
 * control, or the analysis cannot place them. Each instance of a group's component takes
 * ` <prop>={<parameter>.<key>}` just after its tag name for each live control whose prop it leaves
 * unset, and the empty parameter list takes `<parameter>: { <key>?: <type>; … }`. A prop the
 * source's `@controls` starts takes the control before the value each instance sets,
 * `<prop>={<parameter>.<key> ?? <value>}` (ADR-0186). Nothing adds a line break, so each line keeps
 * its number. The groups are those the preview started with: an
 * instance an edit adds gets its component's controls, and a component new to the example gets
 * none until a restart.
 */
export async function instrumentExample(
	source: string,
	file: string,
	root: string,
	resolver: Resolver,
	components: ReadonlyArray<CatalogueComponent>,
	groups: ReadonlyArray<ExampleControlGroup>,
): Promise<string | undefined> {
	if (!groups.some((group) => group.controls.length)) {
		return undefined;
	}
	const analysis = await analyse(source, file, root, resolver, components);
	if (!analysis) {
		return undefined;
	}
	const parameter = freeName(source);
	const { starts } = startingControls(
		analysis.instances,
		readControlsTag(source, filenameOf(root, file)).props,
	);
	const insertions: Array<[at: number, text: string]> = [];
	const used = new Set<ExampleControl>();
	for (const instance of analysis.instances) {
		const group = groups.find((each) => each.component === instance.component.id);
		let text = "";
		for (const control of group?.controls ?? []) {
			// A prop the child no longer declares, after an edit, would fail the compile.
			if (!instance.declared.has(control.name)) {
				continue;
			}
			const set = instance.set.get(control.name);
			if (!set) {
				text += ` ${control.name}={${parameter}.${control.key}}`;
			} else if (starts.get(instance.component)?.has(control.name)) {
				insertions.push(...fallbackBinding(set, `${parameter}.${control.key}`));
			} else {
				continue;
			}
			used.add(control);
		}
		if (text) {
			insertions.push([instance.insertAt, text]);
		}
	}
	if (!used.size) {
		return undefined;
	}
	const members = groups
		.flatMap((group) => group.controls)
		.filter((control) => used.has(control))
		.map((control) => `${control.key}?: ${typeOf(control)}`);
	insertions.push([analysis.parameterAt, `${parameter}: { ${members.join("; ")} }`]);
	let result = source;
	for (const [at, text] of insertions.sort((a, b) => b[0] - a[0])) {
		result = result.slice(0, at) + text + result.slice(at);
	}
	return result;
}

/**
 * What makes a prop's literal the fallback of `binding`: `tone="warn"` reads
 * `tone={<binding> ?? "warn"}`, and `size={3}` reads `size={<binding> ?? 3}`. Only text goes in, so
 * the value stays as written, on its line.
 */
function fallbackBinding(
	attribute: PropAttribute,
	binding: string,
): Array<[at: number, text: string]> {
	const { start, end } = attribute.value.span;
	// A value in braces ends before its `}`. A quoted one ends its attribute, and needs braces.
	return attribute.span.end > end
		? [[start, `${binding} ?? `]]
		: [
				[start, `{${binding} ?? `],
				[end, "}"],
			];
}

/** `ufPreview`, or `ufPreview<n>` with the first `n` the source does not use. */
function freeName(source: string): string {
	const uses = (name: string) => new RegExp(`(?<![\\w$])${name}(?![\\w$])`).test(source);
	if (!uses(PARAMETER)) {
		return PARAMETER;
	}
	let index = 1;
	while (uses(`${PARAMETER}${index}`)) {
		index += 1;
	}
	return `${PARAMETER}${index}`;
}

/** A control's type, as the example's parameter declares it: one line, whatever its options. */
function typeOf(control: PropControl): string {
	if (control.kind !== "select") {
		return control.kind;
	}
	return control.options
		.map((option) =>
			JSON.stringify(option)
				.replaceAll("\u2028", String.raw`\u2028`)
				.replaceAll("\u2029", String.raw`\u2029`),
		)
		.join(" | ");
}

/** What the preview's servers rewrite a source file with: the unplugin's `transformSource`. */
export type SourceTransform = (file: string, source: string) => Promise<string | undefined>;

/** What a read of a file that is not there fails with. */
const NO_FILE: ReadonlySet<unknown> = new Set(["ENOENT", "ENOTDIR", "EISDIR"]);

/**
 * Reads a file, or gives `undefined` for one that does not exist, as the resolver asks. Any other
 * failure is thrown, so a resolver that keeps what it read never keeps one as a missing file.
 */
export async function readIfExists(path: string): Promise<string | undefined> {
	try {
		return await readFile(path, "utf8");
	} catch (error) {
		if (error instanceof Error && "code" in error && NO_FILE.has(error.code)) {
			return undefined;
		}
		throw error;
	}
}

/** What an example's rewrite reads of a catalogue. */
interface InstrumentedCatalogue {
	examples: ReadonlyArray<{ file: string; controls: ReadonlyArray<ExampleControlGroup> }>;
	components: ReadonlyArray<CatalogueComponent>;
}

/** Rewrites one example, given its control groups. */
type Rewrite = (
	file: string,
	source: string,
	groups: ReadonlyArray<ExampleControlGroup>,
) => Promise<string | undefined>;

/**
 * A `transformSource` that gives each example with a live control to `rewrite`, and every other
 * file back as written, or `undefined` when no example has one.
 */
function transformExamples(
	catalogue: InstrumentedCatalogue,
	rewrite: Rewrite,
): SourceTransform | undefined {
	const examples = new Map(
		catalogue.examples
			.filter((example) => example.controls.some((group) => group.controls.length))
			.map((example) => [toPosix(example.file), example.controls]),
	);
	if (!examples.size) {
		return undefined;
	}
	return async (file, source) => {
		const groups = examples.get(toPosix(file));
		return groups && rewrite(file, source, groups);
	};
}

/**
 * The preview's `transformSource` for a catalogue, or `undefined` when no example has a live
 * control: it binds the controls of each example the catalogue read, and gives every other file
 * back as written. Each call reads the children's APIs afresh, as the plugin's compile does, so an
 * edit to a child is seen. A static build uses {@link staticExampleTransform}.
 */
export function exampleTransform(
	root: string,
	catalogue: InstrumentedCatalogue,
): SourceTransform | undefined {
	return transformExamples(catalogue, async (file, source, groups) => {
		const typeOracle = createSyntacticOracle({ root, readFile: readIfExists });
		try {
			const resolver = createFileResolver({ root, readFile: readIfExists, typeOracle });
			return await instrumentExample(source, file, root, resolver, catalogue.components, groups);
		} finally {
			await typeOracle.dispose();
		}
	});
}

/**
 * {@link exampleTransform} for a static build, whose files don't change while it runs (ADR-0179):
 * every example and every target share one reading of the components, and each example is
 * rewritten once. The oracle holds nothing but memory, which goes with the transform.
 */
export function staticExampleTransform(
	root: string,
	catalogue: InstrumentedCatalogue,
): SourceTransform | undefined {
	const typeOracle = createSyntacticOracle({ root, readFile: readIfExists });
	const resolver = createFileResolver({
		root,
		readFile: readIfExists,
		typeOracle,
		immutable: true,
	});
	const rewritten = new Map<string, Promise<string | undefined>>();
	return transformExamples(catalogue, async (file, source, groups) => {
		let rewrite = rewritten.get(file);
		if (!rewrite) {
			rewrite = instrumentExample(source, file, root, resolver, catalogue.components, groups);
			rewritten.set(file, rewrite);
		}
		const result = await rewrite;
		// The catalogue found controls here, so no rewrite means a read failed: the next call tries again.
		if (result === undefined && rewritten.get(file) === rewrite) {
			rewritten.delete(file);
		}
		return result;
	});
}
