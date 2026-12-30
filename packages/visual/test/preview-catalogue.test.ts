// What the preview lists and the controls it gives (ADR-0088, A4): the catalogue of the sample
// design system, the prop types that get a control, and the command's arguments.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { compareExamples, entryKey, readCatalogue } from "../src/preview/catalogue.ts";
import { parsePreviewArguments } from "../src/preview/command.ts";
import { controlOf, propControls, stringLiteral, unionMembers } from "../src/preview/controls.ts";
import { EXAMPLE_KEY_PREFIX } from "../src/preview/protocol.ts";
import { VisualUsageError } from "../src/run.ts";

const DESIGN_SYSTEM = fileURLToPath(new URL("../../../tests/e2e/design-system", import.meta.url));
const METADATA = fileURLToPath(new URL("fixtures/metadata", import.meta.url));
const EXAMPLE_CONTROLS = fileURLToPath(new URL("fixtures/example-controls", import.meta.url));
const EXAMPLE_TWINS = fileURLToPath(new URL("fixtures/example-twins", import.meta.url));

function project(files: Record<string, string>): string {
	const root = mkdtempSync(join(tmpdir(), "uf-preview-"));
	for (const [path, contents] of Object.entries(files)) {
		mkdirSync(dirname(join(root, path)), { recursive: true });
		writeFileSync(join(root, path), contents);
	}
	return root;
}

const member = (type: string, extra: { optional?: boolean; literals?: Array<string> } = {}) => ({
	name: "p",
	optional: extra.optional ?? false,
	type,
	...(extra.literals ? { literals: extra.literals } : {}),
});

describe("controlOf", () => {
	it("gives boolean, string and number props their controls", () => {
		expect(controlOf(member("boolean"))).toEqual({
			name: "p",
			optional: false,
			kind: "boolean",
			initial: false,
		});
		expect(controlOf(member("string", { optional: true }))).toMatchObject({
			kind: "string",
			optional: true,
			initial: "",
		});
		expect(controlOf(member("number"))).toMatchObject({ kind: "number", initial: 0 });
		expect(controlOf(member("true | false"))).toMatchObject({ kind: "boolean" });
	});

	it("gives a union of string literals a select, as written or resolved from an alias", () => {
		expect(controlOf(member(`"primary" | 'secondary'`))).toMatchObject({
			kind: "select",
			options: ["primary", "secondary"],
			initial: "primary",
		});
		expect(
			controlOf(member("ButtonVariant", { optional: true, literals: ['"a"', '"b"'] })),
		).toMatchObject({ kind: "select", optional: true, options: ["a", "b"] });
	});

	it("starts an optional prop at the default it reads, and without one where it can't (ADR-0140)", () => {
		const optional = (type: string, fallback: string) => ({
			...member(type, { optional: true }),
			default: fallback,
		});
		expect(controlOf(optional("boolean", "true"))).toEqual({
			name: "p",
			optional: true,
			kind: "boolean",
			initial: true,
			default: true,
		});
		expect(controlOf(optional(`"loud" | "quiet"`, '"quiet"'))).toMatchObject({
			kind: "select",
			initial: "quiet",
			default: "quiet",
		});
		expect(controlOf(optional("string", '"Hello"'))).toMatchObject({ default: "Hello" });
		expect(controlOf(optional("number", "-1"))).toMatchObject({ initial: -1, default: -1 });
		expect(controlOf(optional("number", "1.5e3"))).toMatchObject({ default: 1500 });
		// A default it can't read as the control's kind leaves the control Unset.
		for (const [type, fallback] of [
			["string", "`x`"],
			["string", '""'],
			["string", "undefined"],
			["boolean", "undefined"],
			["boolean", '"true"'],
			["number", "0x10"],
			["number", "1_000"],
			[`"loud" | "quiet"`, '"other"'],
			[`"loud" | "quiet"`, "`loud`"],
		] as const) {
			expect(controlOf(optional(type, fallback)), `${type} = ${fallback}`).not.toHaveProperty(
				"default",
			);
		}
		// A required prop has none, whatever it is given.
		expect(controlOf({ ...member("boolean"), default: "true" })).not.toHaveProperty("default");
	});

	it("carries a prop's group (ADR-0140)", () => {
		expect(controlOf({ ...member("boolean"), group: "State" })).toMatchObject({ group: "State" });
		expect(controlOf(member("boolean"))).not.toHaveProperty("group");
	});

	it("reads `| undefined` as an optional prop", () => {
		expect(controlOf(member("string | undefined"))).toMatchObject({
			kind: "string",
			optional: true,
		});
		expect(controlOf(member(`"x" | "y" | undefined`))).toMatchObject({
			kind: "select",
			optional: true,
			options: ["x", "y"],
		});
	});

	// The reason is a short phrase for what the type is: the panel prints the type after it.
	it.each([
		["() => void", "a function"],
		["string[]", "an array"],
		["ReadonlyArray<string>", "an array"],
		["Record<string, number>", "an object"],
		["{ a: string }", "an object"],
		["{ pick: () => void }", "an object"],
		["Tone", "a type the preview can't set"],
		["1 | 2", "a union of numbers"],
		[`"a" | number`, "a type the preview can't set"],
		["string | number", "a type the preview can't set"],
		["`x-${string}`", "a type the preview can't set"],
		[`"a|b`, "a type the preview can't set"],
		["null", "a type the preview can't set"],
	])("names %s as not controllable: %s", (type, reason) => {
		expect(controlOf(member(type))).toBe(reason);
	});

	it("splits a union only at its top level, and keeps a literal's own bar", () => {
		expect(unionMembers(`"a|b" | "c"`)).toEqual([`"a|b"`, `"c"`]);
		expect(unionMembers(`| "a" | "b"`)).toEqual([`"a"`, `"b"`]);
		expect(unionMembers("Array<a | b>")).toBeUndefined();
		expect(unionMembers("a ||")).toBeUndefined();
		expect(stringLiteral(`"say \\"hi\\""`)).toBe('say "hi"');
		expect(stringLiteral(`'it\\'s'`)).toBe("it's");
		expect(stringLiteral(`"open`)).toBeUndefined();
		expect(stringLiteral("primary")).toBeUndefined();
	});

	it("keeps the members in order, and splits the uncontrolled out with the reason", () => {
		const { controls, uncontrolled } = propControls([
			{ name: "label", optional: false, type: "string" },
			{ name: "onPick", optional: true, type: "(id: string) => void" },
			{ name: "size", optional: true, type: `"s" | "m"` },
			{ name: "meta", optional: true, type: "{ id: string }" },
			{ name: "steps", optional: true, type: "1 | 2 | 3" },
			{ name: "anchor", optional: true, type: "Element" },
		]);
		expect(controls.map((each) => each.name)).toEqual(["label", "size"]);
		// A short phrase for what the type is: the panel prints the type after it.
		expect(uncontrolled).toEqual([
			{ name: "onPick", type: "(id: string) => void", reason: "a function" },
			{ name: "meta", type: "{ id: string }", reason: "an object" },
			{ name: "steps", type: "1 | 2 | 3", reason: "a union of numbers" },
			{ name: "anchor", type: "Element", reason: "a type the preview can't set" },
		]);
	});
});

describe("readCatalogue", () => {
	it("lists the design system's examples and its components, with their controls", async () => {
		const catalogue = await readCatalogue(DESIGN_SYSTEM, join(DESIGN_SYSTEM, "src"));
		expect(catalogue.examples.map((each) => each.id)).toEqual([
			"examples/Buttons",
			"examples/Card",
			"examples/TextField",
		]);
		expect(catalogue.components.map((each) => [each.id, each.name])).toEqual([
			["src/Button", "Button"],
			["src/Card", "Card"],
			["src/Counter", "Counter"],
			["src/TextField", "TextField"],
		]);
		const byId = Object.fromEntries(catalogue.components.map((each) => [each.id, each]));
		// `variant?: ButtonVariant`, an alias imported from `./types`: the oracle resolves it. Its
		// default, `"primary"`, is the control's own (ADR-0140).
		expect(byId["src/Button"]!.controls).toEqual([
			{
				name: "variant",
				optional: true,
				kind: "select",
				options: ["primary", "secondary"],
				initial: "primary",
				default: "primary",
			},
		]);
		expect(byId["src/Counter"]!.controls.map((each) => [each.name, each.kind])).toEqual([
			["initial", "number"],
			["step", "number"],
		]);
		expect(byId["src/TextField"]!.controls).toEqual([
			{ name: "label", optional: false, kind: "string", initial: "" },
		]);
		expect(byId["src/Card"]!.controls).toEqual([]);
		for (const entry of [...catalogue.examples, ...catalogue.components]) {
			expect(entry.file.startsWith(DESIGN_SYSTEM), entry.file).toBe(true);
		}
	});

	it("gives the design system's examples the category and title their paths give", async () => {
		const catalogue = await readCatalogue(DESIGN_SYSTEM, join(DESIGN_SYSTEM, "src"));
		expect(catalogue.examples.map(({ category, title }) => [category, title])).toEqual([
			[["Examples"], "Buttons"],
			[["Examples"], "Card"],
			[["Examples"], "Text Field"],
		]);
		expect(catalogue.diagnostics).toEqual([]);
	});

	it("reads an example's doc comment, and reports UF7012 at a malformed tag", async () => {
		const catalogue = await readCatalogue(METADATA, join(METADATA, "src"));
		expect(catalogue.examples).toEqual([
			{
				kind: "example",
				key: "example:examples/Badge",
				id: "examples/Badge",
				file: join(METADATA, "examples/Badge.example.uf.tsx"),
				controls: [],
				category: ["Components", "Feedback"],
				title: "New badge",
				description: "A badge on every target.",
				layout: {
					display: "flex",
					direction: "column",
					justify: "center",
					align: "center",
					wrap: false,
					gap: "4px",
				},
			},
		]);
		expect(catalogue.diagnostics).toHaveLength(1);
		const [diagnostic] = catalogue.diagnostics;
		expect(diagnostic).toMatchObject({
			code: "UF7012",
			severity: "warning",
			file: "examples/Badge.example.uf.tsx",
		});
		const source = readFileSync(join(METADATA, "examples/Badge.example.uf.tsx"), "utf8");
		expect(source.slice(diagnostic!.span.start, diagnostic!.span.end)).toBe("@order two");
	});

	it("sorts the examples by order, those without one last, then by title, then by id", async () => {
		const example = (comment: string) =>
			`${comment}\nexport default function Ex() {\n  return <p>Ex</p>;\n}\n`;
		const root = project({
			"examples/A.example.uf.tsx": example("/** @title Zed */"),
			"examples/B.example.uf.tsx": example("/** @order 10 */"),
			"examples/C.example.uf.tsx": example("/** @order -1 */"),
			"examples/D.example.uf.tsx": example("/** @order 2 */"),
			"examples/E.example.uf.tsx": example("/** @title Same */"),
			"other/E.example.uf.tsx": example("/** @title Same */"),
			"examples/F.example.uf.tsx": example("/** @order two */"),
			"examples/G.example.uf.tsx": example("/** @order 2\n * @title Alpha */"),
		});
		const catalogue = await readCatalogue(root, join(root, "src"));
		expect(catalogue.examples.map((each) => each.id)).toEqual([
			"examples/C",
			"examples/G",
			"examples/D",
			"examples/B",
			"examples/F",
			"examples/E",
			"other/E",
			"examples/A",
		]);
		expect(catalogue.diagnostics.map((each) => each.file)).toEqual(["examples/F.example.uf.tsx"]);
	});
	it("leaves out an example, a file with no default export and one that does not compile", async () => {
		const root = project({
			"src/Shown.uf.tsx": "export default function Shown() {\n  return <p>Shown</p>;\n}\n",
			"src/Named.uf.tsx": "export function Named() {\n  return <p>Named</p>;\n}\n",
			"src/Broken.uf.tsx": "export default function Broken() {\n  return <p>{</p>;\n}\n",
			"src/Shown.example.uf.tsx": "export default function Ex() {\n  return <p>Ex</p>;\n}\n",
			"src/node_modules/Dep.uf.tsx": "export default function Dep() {\n  return <p/>;\n}\n",
			"src/.cache/Hidden.uf.tsx": "export default function Hidden() {\n  return <p/>;\n}\n",
		});
		const catalogue = await readCatalogue(root, join(root, "src"));
		expect(catalogue.components.map((each) => each.id)).toEqual(["src/Shown"]);
		expect(catalogue.examples.map((each) => each.id)).toEqual(["src/Shown"]);
		// The example beside its component shares its id, so each is keyed by its kind too.
		expect(catalogue.examples.map((each) => [each.key, each.file])).toEqual([
			["example:src/Shown", join(root, "src/Shown.example.uf.tsx")],
		]);
		expect(catalogue.components.map((each) => [each.key, each.file])).toEqual([
			["component:src/Shown", join(root, "src/Shown.uf.tsx")],
		]);
	});
});

describe("an example's controls", () => {
	const tone = {
		optional: true,
		kind: "select",
		options: ["info", "warn", "error"],
		initial: "info",
		default: "info",
	};

	it("groups them by component, in the order each first renders, with keys across the example", async () => {
		const catalogue = await readCatalogue(EXAMPLE_CONTROLS, join(EXAMPLE_CONTROLS, "src"));
		// The catalogue lists its components by id, which is not the example's order.
		expect(catalogue.components.map((each) => each.id)).toEqual([
			"src/Badge",
			"src/Box",
			"src/Flag",
			"src/Plain",
		]);
		const [flags] = catalogue.examples;
		expect(flags!.id).toBe("examples/Flags");
		// No group for `Box`, whose only member is a slot, or `Plain`, whose prop no control can set.
		// `Flag`'s `tone` is live, since one instance leaves it unset, and every one sets `label`.
		expect(flags!.controls).toEqual([
			{
				component: "src/Badge",
				name: "Badge",
				controls: [{ name: "tone", ...tone, key: "ufControl0" }],
				setByExample: ["text"],
				uncontrolled: [],
			},
			{
				component: "src/Flag",
				name: "Flag",
				controls: [
					{ name: "on", optional: true, kind: "boolean", initial: false, key: "ufControl1" },
					{ name: "tone", ...tone, key: "ufControl2" },
					{
						name: "size",
						optional: true,
						kind: "number",
						initial: 2,
						default: 2,
						key: "ufControl3",
					},
				],
				setByExample: ["label"],
				uncontrolled: [],
			},
		]);
	});

	it("starts a control @controls names at the value the example sets (ADR-0186)", async () => {
		const catalogue = await readCatalogue(EXAMPLE_CONTROLS, join(EXAMPLE_CONTROLS, "src"));
		const warnings = catalogue.examples.find((each) => each.id === "examples/Warnings")!;
		// `Flag.tone`, `Flag.size` and the required `Badge.text` start where every instance sets them.
		// `on`, which one instance leaves unset, and the props the tag doesn't name are as before.
		expect(warnings.controls).toEqual([
			{
				component: "src/Flag",
				name: "Flag",
				controls: [
					{ name: "on", optional: true, kind: "boolean", initial: false, key: "ufControl0" },
					{ name: "tone", ...tone, initial: "warn", default: "warn", key: "ufControl1" },
					{
						name: "size",
						optional: true,
						kind: "number",
						initial: 3,
						default: 3,
						key: "ufControl2",
					},
				],
				setByExample: ["label"],
				uncontrolled: [],
			},
			{
				component: "src/Badge",
				name: "Badge",
				controls: [
					{
						name: "text",
						optional: true,
						kind: "string",
						initial: "note",
						default: "note",
						key: "ufControl3",
					},
				],
				setByExample: ["tone"],
				uncontrolled: [],
			},
		]);
		expect(catalogue.diagnostics).toEqual([]);
	});

	describe("a @controls that can't apply", () => {
		const TAG = [
			"export default function Tag({",
			"  label,",
			'  tone = "info",',
			"  on,",
			"  tags,",
			"}: {",
			"  label: string;",
			'  tone?: "info" | "warn";',
			"  on?: boolean;",
			"  tags?: string[];",
			"}) {",
			'  return <p data-tone={tone} data-on={on ? "yes" : "no"}>{label}{tags}</p>;',
			"}",
			"",
		].join("\n");
		const example = (tag: string, body: string, imports = "") =>
			`import Tag from "../src/Tag.uf.tsx";\n${imports}\n/**\n * Tags.\n *\n${tag}\n */\nexport default function Tags() {\n  return (\n    <div>\n${body}\n    </div>\n  );\n}\n`;
		const BOTH = '      <Tag label="a" tone="warn" />\n      <Tag label="b" tone="warn" />';

		/** The `Tags` example's groups and warnings, with `tag` in its doc comment over `body`. */
		async function read(tag: string, body = BOTH, files: Record<string, string> = {}) {
			const root = project({
				"src/Tag.uf.tsx": TAG,
				"examples/Tags.example.uf.tsx": example(
					tag,
					body,
					files["src/status/Tag.uf.tsx"] ? 'import Status from "../src/status/Tag.uf.tsx";\n' : "",
				),
				...files,
			});
			const source = readFileSync(join(root, "examples/Tags.example.uf.tsx"), "utf8");
			const catalogue = await readCatalogue(root, join(root, "src"));
			return {
				groups: catalogue.examples[0]!.controls,
				warnings: catalogue.diagnostics.map((each) => {
					expect(each).toMatchObject({
						code: "UF7012",
						severity: "warning",
						file: "examples/Tags.example.uf.tsx",
					});
					return [source.slice(each.span.start, each.span.end), each.message];
				}),
			};
		}

		/** What the example gets with no tag: `tone`, which every instance sets, has no control. */
		const UNTAGGED = [
			{
				component: "src/Tag",
				name: "Tag",
				controls: [
					{ name: "on", optional: true, kind: "boolean", initial: false, key: "ufControl0" },
				],
				setByExample: ["label", "tone"],
				uncontrolled: [{ name: "tags", type: "string[]", reason: "an array" }],
			},
		];
		const AS_BEFORE = ", so the preview gives its props the controls they have without the tag.";
		const pair = (name: string, why: string) =>
			`The example Tags's @controls names ${name}, but ${why}, so that prop is as it is without the tag.`;

		it("applies with no warning where every instance sets the prop to one literal", async () => {
			const { groups, warnings } = await read(" * @controls Tag.tone");
			expect(warnings).toEqual([]);
			expect(groups[0]!.controls.map((each) => [each.name, each.default, each.key])).toEqual([
				["tone", "warn", "ufControl0"],
				["on", undefined, "ufControl1"],
			]);
			expect(groups[0]!.setByExample).toEqual(["label"]);
		});

		it.each([
			[" * @controls", "@controls", `The example Tags's @controls is empty${AS_BEFORE}`],
			[
				" * @controls Tag.tone\n * @controls Tag.label",
				"@controls Tag.label",
				`The example Tags gives @controls 2 times${AS_BEFORE}`,
			],
			[
				" * @controls Tag.tone tone",
				"@controls Tag.tone tone",
				`The example Tags's @controls has the word tone, which is not <Component>.<prop>${AS_BEFORE}`,
			],
			[
				" * @controls Tag.tone.x",
				"@controls Tag.tone.x",
				`The example Tags's @controls has the word Tag.tone.x, which is not <Component>.<prop>${AS_BEFORE}`,
			],
		])("warns at a malformed tag, and uses none of it: %s", async (tag, at, message) => {
			const { groups, warnings } = await read(tag);
			expect(warnings).toEqual([[at, message]]);
			expect(groups).toEqual(UNTAGGED);
		});

		it.each([
			["Chip.tone", BOTH, "it renders no component named Chip that the preview lists"],
			["Tag.tags", BOTH, "Tag has no control for tags"],
			["Tag.nope", BOTH, "Tag has no control for nope"],
			[
				"Tag.tone",
				'      <Tag label="a" tone="warn" />\n      <Tag label="b" />',
				"an instance of Tag leaves it unset",
			],
			[
				"Tag.tone",
				'      <Tag label="a" tone="warn" />\n      <Tag label="b" tone="info" />',
				"its instances of Tag set it to different values",
			],
			[
				"Tag.tone",
				'      <Tag label="a" tone={`warn`} />\n      <Tag label="b" tone="warn" />',
				"an instance of Tag sets it to `warn`, which is not a value its control can start at",
			],
			[
				"Tag.label",
				'      <Tag label="" tone="warn" />',
				'an instance of Tag sets it to "", which is not a value its control can start at',
			],
		])("warns at the tag for %s, and treats the prop as before", async (name, body, why) => {
			const tagged = await read(` * @controls ${name}`, body);
			const untagged = await read(" * @title Tags", body);
			expect(tagged.warnings).toEqual([[`@controls ${name}`, pair(name, why)]]);
			expect(untagged.warnings).toEqual([]);
			expect(tagged.groups).toEqual(untagged.groups);
		});

		it("refuses a name two of its components share, and still applies the other pairs", async () => {
			const body =
				'      <Tag label="a" tone="warn" on={true} />\n      <Status label="b" tone="warn" />';
			const files = { "src/status/Tag.uf.tsx": TAG };
			const { groups, warnings } = await read(" * @controls Tag.tone", body, files);
			expect(warnings).toEqual([
				["@controls Tag.tone", pair("Tag.tone", "two components it renders are named Tag")],
			]);
			expect(groups).toEqual((await read(" * @title Tags", body, files)).groups);
		});

		it("applies the pairs that can, beside one that can't", async () => {
			const { groups, warnings } = await read(
				" * @controls Tag.label Tag.tone\n *   Tag.tone",
				'      <Tag label="a" tone="warn" />\n      <Tag label="b" tone="warn" />',
			);
			expect(warnings).toEqual([
				[
					"@controls Tag.label Tag.tone",
					pair("Tag.label", "its instances of Tag set it to different values"),
				],
			]);
			expect(groups[0]!.setByExample).toEqual(["label"]);
			expect(groups[0]!.controls.map((each) => [each.name, each.default])).toEqual([
				["tone", "warn"],
				["on", undefined],
			]);
		});

		it("applies a pair that comes before one that can't", async () => {
			const { groups, warnings } = await read(" * @controls Tag.tone Tag.nope");
			expect(warnings).toEqual([
				["@controls Tag.tone Tag.nope", pair("Tag.nope", "Tag has no control for nope")],
			]);
			expect(groups[0]!.controls.map((each) => [each.name, each.default])).toEqual([
				["tone", "warn"],
				["on", undefined],
			]);
		});

		describe("on an example the preview gives no controls", () => {
			const NO_CONTROLS = "the preview gives this example no controls";

			/** The `Tags` example with `tag`, written so that the preview can't instrument it. */
			async function unplaced(tag: string, parameters: string, attribute = "") {
				const root = project({
					"src/Tag.uf.tsx": TAG,
					"examples/Tags.example.uf.tsx": `import Tag from "../src/Tag.uf.tsx";\n\n/** ${tag} */\nexport default function Tags(${parameters}) {\n  return <Tag label="a" tone="warn"${attribute} />;\n}\n`,
				});
				const source = readFileSync(join(root, "examples/Tags.example.uf.tsx"), "utf8");
				const catalogue = await readCatalogue(root, join(root, "src"));
				expect(catalogue.examples[0]!.controls).toEqual([]);
				return catalogue.diagnostics.map((each) => [
					each.code,
					each.severity,
					each.file,
					source.slice(each.span.start, each.span.end),
					each.message,
				]);
			}

			it.each([
				["has a comment in its parameter list", "/* none */", ""],
				["declares props", "props: { a?: string }", ""],
				["doesn't compile", "", " on"],
			])("warns at the tag for each name when the example %s", async (_, parameters, attribute) => {
				expect(await unplaced("@controls Tag.tone Tag.on", parameters, attribute)).toEqual(
					["Tag.tone", "Tag.on"].map((name) => [
						"UF7012",
						"warning",
						"examples/Tags.example.uf.tsx",
						"@controls Tag.tone Tag.on",
						pair(name, NO_CONTROLS),
					]),
				);
			});

			it("says how to get controls, and not which prop to name", async () => {
				const root = project({
					"src/Tag.uf.tsx": TAG,
					"examples/Tags.example.uf.tsx":
						'import Tag from "../src/Tag.uf.tsx";\n\n/** @controls Tag.tone */\nexport default function Tags(/* none */) {\n  return <Tag label="a" tone="warn" />;\n}\n',
				});
				const { diagnostics } = await readCatalogue(root, join(root, "src"));
				expect(diagnostics.map((each) => each.help)).toEqual([
					"The preview gives controls to an example that compiles and whose default export has an empty parameter list, like `function Tags()`.",
				]);
			});

			it("warns at a malformed tag there too", async () => {
				expect(await unplaced("@controls", "/* none */")).toEqual([
					[
						"UF7012",
						"warning",
						"examples/Tags.example.uf.tsx",
						"@controls",
						`The example Tags's @controls is empty${AS_BEFORE}`,
					],
				]);
			});

			it("warns about nothing with no tag", async () => {
				expect(await unplaced("Tags.", "/* none */")).toEqual([]);
			});
		});

		it("reads booleans and numbers, and starts a required prop as an optional control", async () => {
			const root = project({
				"src/Box.uf.tsx":
					'export default function Box({ on, size, label }: { on: boolean; size?: number; label: string }) {\n  return <p data-size={size}>{on ? label : ""}</p>;\n}\n',
				"examples/Boxes.example.uf.tsx":
					"import Box from \"../src/Box.uf.tsx\";\n\n/** @controls Box.on Box.size Box.label */\nexport default function Boxes() {\n  return <Box on={true} size={-1.5} label={'it\\'s'} />;\n}\n",
			});
			const catalogue = await readCatalogue(root, join(root, "src"));
			expect(catalogue.diagnostics).toEqual([]);
			expect(catalogue.examples[0]!.controls[0]).toEqual({
				component: "src/Box",
				name: "Box",
				controls: [
					{
						name: "on",
						optional: true,
						kind: "boolean",
						initial: true,
						default: true,
						key: "ufControl0",
					},
					{
						name: "size",
						optional: true,
						kind: "number",
						initial: -1.5,
						default: -1.5,
						key: "ufControl1",
					},
					{
						name: "label",
						optional: true,
						kind: "string",
						initial: "it's",
						default: "it's",
						key: "ufControl2",
					},
				],
				setByExample: [],
				uncontrolled: [],
			});
		});
	});

	it("gives each control the group its prop's @group names, on the entry and on an example", async () => {
		const root = project({
			"src/chip.ts": [
				"export interface ChipProps {",
				"  label: string;",
				"  /** @group Appearance */",
				'  tone?: "info" | "quiet";',
				"  /** @group State */",
				"  on?: boolean;",
				"  /** @group Appearance */",
				"  size?: number;",
				"}",
				"",
			].join("\n"),
			"src/Chip.uf.tsx":
				'import type { ChipProps } from "./chip.ts";\n\nexport default function Chip({ label, tone = "quiet", on, size }: ChipProps) {\n  return <p data-tone={tone} data-size={size}>{on ? label : ""}</p>;\n}\n',
			"examples/Chips.example.uf.tsx":
				'import Chip from "../src/Chip.uf.tsx";\n\nexport default function Chips() {\n  return <Chip label="a" />;\n}\n',
		});
		const catalogue = await readCatalogue(root, join(root, "src"));
		const groups = [["label"], ["tone", "Appearance"], ["on", "State"], ["size", "Appearance"]];
		expect(
			catalogue.components[0]!.controls.map((each) => [each.name, each.group].filter(Boolean)),
		).toEqual(groups);
		expect(
			catalogue.examples[0]!.controls[0]!.controls.map((each) => [each.name, each.group]),
		).toEqual(groups.slice(1));
		expect(catalogue.components[0]!.controls[1]).toMatchObject({ default: "quiet" });
	});

	it("keeps two components of one name apart, by their ids", async () => {
		const catalogue = await readCatalogue(EXAMPLE_TWINS, join(EXAMPLE_TWINS, "src"));
		expect(catalogue.examples[0]!.controls.map((group) => [group.component, group.name])).toEqual([
			["src/Badge", "Badge"],
			["src/status/Badge", "Badge"],
		]);
		expect(
			catalogue.examples[0]!.controls.flatMap((group) => group.controls.map((each) => each.key)),
		).toEqual(["ufControl0", "ufControl1"]);
	});

	it("names a prop every instance sets as set by the example, and lists the uncontrolled", async () => {
		const root = project({
			"src/Tag.uf.tsx":
				"export default function Tag({ label, tone, tags }: { label: string; tone?: string; tags?: string[] }) {\n  return <p data-tone={tone}>{label}{tags}</p>;\n}\n",
			"examples/Tags.example.uf.tsx":
				'import Tag from "../src/Tag.uf.tsx";\n\nexport default function Tags() {\n  return (\n    <div>\n      <Tag label="a" tone="x" />\n      <Tag label="b" tone="y" />\n    </div>\n  );\n}\n',
		});
		const catalogue = await readCatalogue(root, join(root, "src"));
		expect(catalogue.examples[0]!.controls).toEqual([
			{
				component: "src/Tag",
				name: "Tag",
				controls: [],
				setByExample: ["label", "tone"],
				uncontrolled: [
					{
						name: "tags",
						type: "string[]",
						reason: "an array",
					},
				],
			},
		]);
	});

	it("gives none to an example that declares props, does not compile or renders no component", async () => {
		const tag =
			"export default function Tag({ tone }: { tone?: string }) {\n  return <p>{tone}</p>;\n}\n";
		const example = (name: string, parameter: string, body: string) =>
			`import Tag from "../src/Tag.uf.tsx";\n\nexport default function ${name}(${parameter}) {\n  return ${body};\n}\n`;
		const root = project({
			"src/Tag.uf.tsx": tag,
			"examples/Props.example.uf.tsx": example("Props", "{ x }: { x?: string }", "<Tag />"),
			"examples/Broken.example.uf.tsx": example("Broken", "", "<Tag tone={1} nope />"),
			"examples/Bare.example.uf.tsx": example("Bare", "", "<p>Bare</p>"),
			"examples/Own.example.uf.tsx":
				"function Tag({ tone }: { tone?: string }) {\n  return <p>{tone}</p>;\n}\n\nexport default function Own() {\n  return <Tag />;\n}\n",
		});
		const catalogue = await readCatalogue(root, join(root, "src"));
		expect(catalogue.examples.map((each) => [each.id, each.controls])).toEqual([
			["examples/Bare", []],
			["examples/Broken", []],
			["examples/Own", []],
			["examples/Props", []],
		]);
	});
});

describe("entryKey", () => {
	// The frame names an example's entry with the prefix, since it can't import this Node module.
	it("starts an example's key with the prefix a standalone frame reads (ADR-0112)", () => {
		expect(entryKey("example", "examples/Card")).toBe(`${EXAMPLE_KEY_PREFIX}examples/Card`);
	});
});

describe("compareExamples", () => {
	it("compares by code unit, the same on every machine", () => {
		const sorted = [
			{ id: "b", title: "a" },
			{ id: "a", title: "B" },
			{ id: "c", title: "Ä" },
			{ id: "d", title: "a", order: 0 },
		].toSorted(compareExamples);
		expect(sorted.map((each) => each.id)).toEqual(["d", "a", "b", "c"]);
	});
});

describe("parsePreviewArguments", () => {
	it("reads targets and the port", () => {
		expect(parsePreviewArguments([])).toEqual({ targets: [] });
		expect(
			parsePreviewArguments(["--target", "react", "--target=vue", "--target", "react", "--port=0"]),
		).toEqual({ targets: ["react", "vue"], port: 0 });
		expect(parsePreviewArguments(["--port", "5173"])).toEqual({ targets: [], port: 5173 });
	});

	it("parses unframework preview --target solid@2 to solid2, once beside solid2 (ADR-0102)", () => {
		expect(parsePreviewArguments(["--target", "solid@2", "--target=solid2"])).toEqual({
			targets: ["solid2"],
		});
	});

	it("reads build, its targets and --out", () => {
		expect(parsePreviewArguments(["build"])).toEqual({ build: true, targets: [] });
		expect(
			parsePreviewArguments([
				"build",
				"--target",
				"astro",
				"--target=vue",
				"--out",
				"dist/preview",
			]),
		).toEqual({ build: true, targets: ["astro", "vue"], out: "dist/preview" });
		expect(parsePreviewArguments(["build", "--out=site"])).toEqual({
			build: true,
			targets: [],
			out: "site",
		});
		expect(parsePreviewArguments([]).build).toBeUndefined();
	});

	it("reads build's references, by name, and --references-only (ADR-0180)", () => {
		expect(
			parsePreviewArguments([
				"build",
				"--reference",
				"react=https://react.example.com/?a=b",
				"--reference=vue=../vue",
				"--references-only",
			]),
		).toEqual({
			build: true,
			targets: [],
			references: { react: "https://react.example.com/?a=b", vue: "../vue" },
			referencesOnly: true,
		});
		// A name the build then refuses, never one it loses.
		const { references } = parsePreviewArguments(["build", "--reference", "__proto__=x"]);
		expect(Object.keys(references!)).toEqual(["__proto__"]);
	});

	it("reads build's --concurrency (ADR-0182)", () => {
		expect(parsePreviewArguments(["build", "--concurrency", "3"]).concurrency).toBe(3);
		expect(parsePreviewArguments(["build", "--concurrency=1"]).concurrency).toBe(1);
		expect(parsePreviewArguments(["build"])).not.toHaveProperty("concurrency");
	});

	it.each([
		[["--target", "preact"], "unknown target preact"],
		[["--concurrency", "2"], "--concurrency is preview build's"],
		[["build", "--concurrency"], "--concurrency needs a value"],
		[["build", "--concurrency="], "--concurrency needs a value"],
		[["build", "--concurrency", "-1"], "--concurrency needs a value"],
		[["build", "--concurrency", "0"], "--concurrency takes a whole number from 1, not 0"],
		[["build", "--concurrency", "1.5"], "--concurrency takes a whole number from 1, not 1.5"],
		[["build", "--concurrency", "all"], "--concurrency takes a whole number from 1, not all"],
		[["build", "--concurrency", "2", "--concurrency=2"], "--concurrency is given twice"],
		[["--target"], "--target needs a value"],
		[["--port", "--target"], "--port needs a value"],
		[["--port="], "--port needs a value"],
		[["--port", "80.5"], "--port takes a whole number"],
		[["--port", "65536"], "--port takes a whole number"],
		[["--port", "1", "--port", "2"], "--port is given twice"],
		[["--watch"], 'unknown argument "--watch"'],
		[["--out", "site"], "--out is preview build's"],
		[["--target", "vue", "build"], "build comes first"],
		[["build", "build"], "build comes first"],
		[["--reference", "vue=../vue"], "are preview build's"],
		[["--references-only"], "are preview build's"],
		[["build", "--references-only=yes"], 'unknown argument "--references-only=yes"'],
		[["build", "--reference"], "--reference needs a value"],
		[["build", "--reference", "../vue"], "--reference takes <name>=<url or path>"],
		[["build", "--reference", "vue="], "--reference takes <name>=<url or path>"],
		[["build", "--reference", "=../vue"], "--reference takes <name>=<url or path>"],
		[["build", "--reference", "vue=a", "--reference=vue=b"], "--reference vue is given twice"],
		[["build", "--port", "5173"], "--port is the served preview's"],
		[["build", "--out"], "--out needs a value"],
		[["build", "--out="], "--out needs a value"],
		[["build", "--out", "--target", "vue"], "--out needs a value"],
		[["build", "--out", "a", "--out", "b"], "--out is given twice"],
		[["build", "--target", "preact"], "unknown target preact"],
		[["build", "site"], 'unknown argument "site"'],
	])("refuses %j", (args, message) => {
		expect(() => parsePreviewArguments(args)).toThrow(VisualUsageError);
		expect(() => parsePreviewArguments(args)).toThrow(message);
	});
});
