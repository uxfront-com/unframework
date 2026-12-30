// The rewrite that binds an example's controls (ADR-0113): it keeps every line where it was,
// places each binding after the instance's tag name whatever text comes before it, compiles on
// every target, and leaves alone what it must not touch.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import type * as FsPromises from "node:fs/promises";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { compile, createFileResolver, createSyntacticOracle } from "@unframework.dev/compiler";
import type * as Compiler from "@unframework.dev/compiler";
import type { TargetName } from "@unframework.dev/compiler";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { buildPreview } from "../src/preview/build.ts";
import { readCatalogue } from "../src/preview/catalogue.ts";
import type { PreviewCatalogue } from "../src/preview/catalogue.ts";
import { exampleTransform, staticExampleTransform } from "../src/preview/instrument.ts";

// Each path read through `node:fs/promises`, and a path whose next read fails, once.
const disk = vi.hoisted(() => ({
	reads: [] as Array<string>,
	failing: undefined as string | undefined,
}));

vi.mock("node:fs/promises", async (importActual) => {
	const actual = await importActual<typeof FsPromises>();
	return {
		...actual,
		readFile: (path: string, encoding: BufferEncoding) => {
			disk.reads.push(path);
			if (path === disk.failing) {
				disk.failing = undefined;
				return Promise.reject(Object.assign(new Error("EMFILE"), { code: "EMFILE" }));
			}
			return actual.readFile(path, encoding);
		},
	};
});

// The file each `compile()` of the preview's own names: one each time it analyzes an example, for
// the catalogue or for a rewrite. The plugin compiles through its project, which isn't counted.
const analyzed = vi.hoisted(() => [] as Array<string>);

vi.mock("@unframework.dev/compiler", async (importActual) => {
	const actual = await importActual<typeof Compiler>();
	return {
		...actual,
		compile: (...args: Parameters<typeof actual.compile>) => {
			analyzed.push(args[1].filename);
			return actual.compile(...args);
		},
	};
});

const FIXTURE = fileURLToPath(new URL("fixtures/example-controls", import.meta.url));
const DESIGN_SYSTEM = fileURLToPath(new URL("../../../tests/e2e/design-system", import.meta.url));
const ADR = fileURLToPath(
	new URL(
		"../../../docs/adrs/0113-preview-controls-reach-an-examples-components.md",
		import.meta.url,
	),
);
const FLAGS = join(FIXTURE, "examples/Flags.example.uf.tsx");
const WARNINGS = join(FIXTURE, "examples/Warnings.example.uf.tsx");

/**
 * The fixture's example with a component of its own, whose `Flag` is not the example's instance.
 * The eight-target fixture leaves it out: a module of two components fails on solid@2 through the
 * plugin, as written too.
 */
const withHelper = (source: string) =>
	source
		.replace(
			"export default function Flags",
			'function Helper() {\n  return <Flag label="helper" />;\n}\n\nexport default function Flags',
		)
		.replace("<Plain />", "<Plain />\n      <Helper />");
const TARGETS: Array<TargetName> = [
	"react",
	"vue",
	"svelte",
	"solid",
	"solid2",
	"angular",
	"qwik",
	"astro",
];

function project(files: Record<string, string>): string {
	const root = mkdtempSync(join(tmpdir(), "uf-instrument-"));
	for (const [path, contents] of Object.entries(files)) {
		mkdirSync(dirname(join(root, path)), { recursive: true });
		writeFileSync(join(root, path), contents);
	}
	return root;
}

/** The fixture's catalogue, with the source of its one example swapped for `source`. */
async function rewrite(source: string, root = FIXTURE, file = FLAGS) {
	const catalogue = await readCatalogue(root, join(root, "src"));
	const transform = exampleTransform(root, catalogue);
	return { catalogue, result: await transform?.(file, source) };
}

const read = (path: string) => readFile(path, "utf8").catch(() => undefined);

describe("exampleTransform", () => {
	it("binds the live controls on each instance that leaves them unset, on the same lines", async () => {
		const source = withHelper(readFileSync(FLAGS, "utf8"));
		const { result } = await rewrite(source);
		expect(result).toBeDefined();
		const before = source.split("\n");
		const after = result!.split("\n");
		expect(after).toHaveLength(before.length);
		// Each line the rewrite changed is an instance's, or the parameter's.
		const changed = after.flatMap((line, index) => (line === before[index] ? [] : [line.trim()]));
		expect(changed).toEqual([
			'export default function Flags(ufPreview: { ufControl0?: "info" | "warn" | "error"; ufControl1?: boolean; ufControl2?: "info" | "warn" | "error"; ufControl3?: number }) {',
			'<Badge tone={ufPreview.ufControl0} text="first" />',
			'<Flag on={ufPreview.ufControl1} size={ufPreview.ufControl3} label="warned" tone="warn" />',
			'<Flag on={ufPreview.ufControl1} tone={ufPreview.ufControl2} size={ufPreview.ufControl3} label="bare" />',
			'<Flag on={ufPreview.ufControl1} tone={ufPreview.ufControl2} size={ufPreview.ufControl3} label="nested" />',
			'<Badge tone={ufPreview.ufControl0} text="second" />',
		]);
		// The helper's own `Flag`, the `<component is>` and `Plain` are as written.
		expect(result).toContain('return <Flag label="helper" />;');
		expect(result).toContain('<component is={Flag} label="dynamic" />');
		expect(result).toContain("<Plain />\n      <Helper />");
	});

	it("rewrites the sample design system's Buttons as ADR-0113 shows it", async () => {
		const file = join(DESIGN_SYSTEM, "examples/Buttons.example.uf.tsx");
		const { result } = await rewrite(readFileSync(file, "utf8"), DESIGN_SYSTEM, file);
		const adr = readFileSync(ADR, "utf8");
		const shown = /as each target's server compiles it:[\s\S]*?```tsx\n([\s\S]*?)```/.exec(
			adr,
		)?.[1];
		expect(shown).toBe(result);
	});

	it("places a binding right after the tag name, after non-ASCII text", async () => {
		const source = readFileSync(FLAGS, "utf8").replace(
			'<Flag label="bare" />',
			'Café · 東京 🚩 <Flag label="bare" />',
		);
		const { result } = await rewrite(source);
		expect(result).toContain(
			'Café · 東京 🚩 <Flag on={ufPreview.ufControl1} tone={ufPreview.ufControl2} size={ufPreview.ufControl3} label="bare" />',
		);
	});

	it(
		"gives a source that compiles on all eight targets with no diagnostics",
		{ timeout: 120_000 },
		async () => {
			const { result } = await rewrite(withHelper(readFileSync(FLAGS, "utf8")));
			const typeOracle = createSyntacticOracle({ root: FIXTURE, readFile: read });
			try {
				const resolver = createFileResolver({ root: FIXTURE, readFile: read, typeOracle });
				const compiled = await compile(result!, {
					filename: "examples/Flags.example.uf.tsx",
					targets: TARGETS,
					resolve: resolver,
				});
				expect(compiled.diagnostics).toEqual([]);
				expect(Object.keys(compiled.outputs).toSorted()).toEqual(TARGETS.toSorted());
			} finally {
				await typeOracle.dispose();
			}
		},
	);

	it("takes a free name for the parameter when the source uses ufPreview", async () => {
		const source = readFileSync(FLAGS, "utf8").replace(
			'<Flag label="bare" />',
			'<Flag label="ufPreview ufPreview1" />',
		);
		const { result } = await rewrite(source);
		expect(result).toContain("export default function Flags(ufPreview2: {");
		expect(result).toContain("<Flag on={ufPreview2.ufControl1} tone={ufPreview2.ufControl2}");
	});

	it("binds an instance an edit adds, with the controls the preview started with", async () => {
		const source = readFileSync(FLAGS, "utf8").replace(
			"<Plain />",
			'<Plain />\n      <Flag label="added" />',
		);
		const { result } = await rewrite(source);
		expect(result).toContain(
			'<Flag on={ufPreview.ufControl1} tone={ufPreview.ufControl2} size={ufPreview.ufControl3} label="added" />',
		);
	});

	it("serves as written an example that declares props, does not compile or binds nothing", async () => {
		const source = readFileSync(FLAGS, "utf8");
		// UF7011: the example declares props.
		const props = source.replace("function Flags()", "function Flags({ x }: { x?: string })");
		expect((await rewrite(props)).result).toBeUndefined();
		// A compile error: the real compile reports it, at its real span.
		expect(
			(await rewrite(source.replace('label="bare"', 'label="bare" nope'))).result,
		).toBeUndefined();
		expect((await rewrite(source.replace("return (", "return ( {"))).result).toBeUndefined();
		// Every instance sets every live prop: nothing to bind.
		const set = source
			.replaceAll(/<Badge text="(\w+)" \/>/g, '<Badge text="$1" tone="info" />')
			.replaceAll(
				/<Flag label="(warned|bare|nested)"[^/]*\/>/g,
				'<Flag label="$1" on tone="warn" size={1} />',
			);
		expect((await rewrite(set)).result).toBeUndefined();
		// Another file, such as a component, is never rewritten.
		const flag = join(FIXTURE, "src/Flag.uf.tsx");
		expect((await rewrite(readFileSync(flag, "utf8"), FIXTURE, flag)).result).toBeUndefined();
	});

	it("leaves a component from outside srcDir, and gives no transform without a live control", async () => {
		const root = project({
			"src/Tag.uf.tsx":
				"export default function Tag({ tone }: { tone?: string }) {\n  return <p>{tone}</p>;\n}\n",
			"lib/Tag.uf.tsx":
				"export default function Tag({ tone }: { tone?: string }) {\n  return <p>{tone}</p>;\n}\n",
			"examples/Tags.example.uf.tsx":
				'import Outside from "../lib/Tag.uf.tsx";\nimport Tag from "../src/Tag.uf.tsx";\n\nexport default function Tags() {\n  return (\n    <div>\n      <Outside />\n      <Tag />\n    </div>\n  );\n}\n',
			"examples/Plain.example.uf.tsx":
				"export default function Plain() {\n  return <p>Plain</p>;\n}\n",
		});
		const file = join(root, "examples/Tags.example.uf.tsx");
		const { catalogue, result } = await rewrite(readFileSync(file, "utf8"), root, file);
		expect(catalogue.components.map((each) => each.id)).toEqual(["src/Tag"]);
		expect(result).toContain("<Outside />");
		expect(result).toContain("<Tag tone={ufPreview.ufControl0} />");

		const none: Pick<PreviewCatalogue, "examples" | "components"> = {
			examples: catalogue.examples.map((each) => ({ ...each, controls: [] })),
			components: catalogue.components,
		};
		expect(exampleTransform(root, none)).toBeUndefined();

		// An edit while the preview runs: the child no longer declares the control's prop, which a
		// binding would fail on, so the example is served as written.
		const transform = exampleTransform(root, catalogue)!;
		writeFileSync(
			join(root, "src/Tag.uf.tsx"),
			"export default function Tag({ size }: { size?: number }) {\n  return <p>{size}</p>;\n}\n",
		);
		expect(await transform(file, readFileSync(file, "utf8"))).toBeUndefined();
	});
});

describe("a control @controls starts (ADR-0186)", () => {
	const warnings = () => readFileSync(WARNINGS, "utf8");
	const PARAMETER =
		'export default function Warnings(ufPreview: { ufControl0?: boolean; ufControl1?: "info" | "warn" | "error"; ufControl2?: number; ufControl3?: string }) {';
	const changed = (source: string, result: string) => {
		const before = source.split("\n");
		const after = result.split("\n");
		expect(after).toHaveLength(before.length);
		return after.flatMap((line, index) => (line === before[index] ? [] : [line.trim()]));
	};

	it("is bound on every instance, before the value each sets, on the same lines", async () => {
		const source = warnings();
		const { result } = await rewrite(source, FIXTURE, WARNINGS);
		// `on`, which the tag doesn't name, reaches only the instance that leaves it unset, and
		// `Badge`'s `tone` and each `label` are as written.
		expect(changed(source, result!)).toEqual([
			PARAMETER,
			'<Flag label="first" tone={ufPreview.ufControl1 ?? "warn"} size={ufPreview.ufControl2 ?? 3} on={true} />',
			'<Flag on={ufPreview.ufControl0} label="second" tone={ufPreview.ufControl1 ?? "warn"} size={ufPreview.ufControl2 ?? 3} />',
			'<Badge text={ufPreview.ufControl3 ?? "note"} tone="error" />',
		]);
		const fixed = staticExampleTransform(
			FIXTURE,
			await readCatalogue(FIXTURE, join(FIXTURE, "src")),
		)!;
		expect(await fixed(WARNINGS, source)).toBe(result);
	});

	it(
		"gives a source that compiles on all eight targets with no diagnostics",
		{ timeout: 120_000 },
		async () => {
			const { result } = await rewrite(warnings(), FIXTURE, WARNINGS);
			const typeOracle = createSyntacticOracle({ root: FIXTURE, readFile: read });
			try {
				const resolver = createFileResolver({ root: FIXTURE, readFile: read, typeOracle });
				const compiled = await compile(result!, {
					filename: "examples/Warnings.example.uf.tsx",
					targets: TARGETS,
					resolve: resolver,
				});
				expect(compiled.diagnostics).toEqual([]);
				expect(Object.keys(compiled.outputs).toSorted()).toEqual(TARGETS.toSorted());
			} finally {
				await typeOracle.dispose();
			}
		},
	);

	it("keeps a value written over several lines, or in quotes of its own, where it was", async () => {
		const source = warnings()
			.replace('tone="warn" size={3} on', "tone='warn' size={\n\t\t\t\t(3)\n\t\t\t} on")
			.replace('text="note"', 'text = "it\'s"');
		const { result } = await rewrite(source, FIXTURE, WARNINGS);
		expect(changed(source, result!)).toEqual([
			PARAMETER,
			"<Flag label=\"first\" tone={ufPreview.ufControl1 ?? 'warn'} size={",
			"(ufPreview.ufControl2 ?? 3)",
			'<Flag on={ufPreview.ufControl0} label="second" tone={ufPreview.ufControl1 ?? "warn"} size={ufPreview.ufControl2 ?? 3} />',
			'<Badge text = {ufPreview.ufControl3 ?? "it\'s"} tone="error" />',
		]);
	});

	it("follows an edit: the new value is the fallback, and a prop that no longer applies is as written", async () => {
		const bound = async (edit: (source: string) => string) => {
			const source = edit(warnings());
			return changed(source, (await rewrite(source, FIXTURE, WARNINGS)).result!).slice(1);
		};
		// Both instances move to another value: each keeps its own as the fallback.
		expect(await bound((source) => source.replaceAll("{3}", "{4}"))).toEqual([
			'<Flag label="first" tone={ufPreview.ufControl1 ?? "warn"} size={ufPreview.ufControl2 ?? 4} on={true} />',
			'<Flag on={ufPreview.ufControl0} label="second" tone={ufPreview.ufControl1 ?? "warn"} size={ufPreview.ufControl2 ?? 4} />',
			'<Badge text={ufPreview.ufControl3 ?? "note"} tone="error" />',
		]);
		// The instances now differ in `tone`, and the tag no longer names `Badge.text`: neither is
		// bound where it is set, so no control changes what the example shows.
		expect(
			await bound((source) =>
				source.replace('tone={"warn"}', 'tone="error"').replace(" Badge.text", ""),
			),
		).toEqual([
			'<Flag label="first" tone="warn" size={ufPreview.ufControl2 ?? 3} on={true} />',
			'<Flag on={ufPreview.ufControl0} label="second" tone="error" size={ufPreview.ufControl2 ?? 3} />',
		]);
		// An instance drops the prop: it takes the control alone, and the other keeps its value.
		expect(await bound((source) => source.replace(' tone={"warn"}', ""))).toEqual([
			'<Flag label="first" tone="warn" size={ufPreview.ufControl2 ?? 3} on={true} />',
			'<Flag on={ufPreview.ufControl0} tone={ufPreview.ufControl1} label="second" size={ufPreview.ufControl2 ?? 3} />',
			'<Badge text={ufPreview.ufControl3 ?? "note"} tone="error" />',
		]);
	});

	it("leaves an example with no @controls as ADR-0113 binds it, whatever its instances set", async () => {
		// Every instance sets `tone` to one literal, as a tagged example's do: no tag, no binding.
		const source = warnings().replace(" * @controls Flag.tone Flag.size Badge.text\n", " *\n");
		const { result } = await rewrite(source, FIXTURE, WARNINGS);
		expect(changed(source, result!).slice(1)).toEqual([
			'<Flag on={ufPreview.ufControl0} label="second" tone={"warn"} size={3} />',
		]);
	});
});

describe("staticExampleTransform (ADR-0179)", () => {
	const TAG =
		"export default function Tag({ tone }: { tone?: string }) {\n  return <p>{tone}</p>;\n}\n";
	const RESIZED = TAG.replaceAll("tone", "size");
	const example = (name: string) =>
		`import Tag from "../src/Tag.uf.tsx";\n\nexport default function ${name}() {\n  return <Tag />;\n}\n`;
	const BOUND = "<Tag tone={ufPreview.ufControl0} />";

	beforeEach(() => {
		disk.failing = undefined;
		analyzed.length = 0;
	});

	async function fixture() {
		const root = project({
			"src/Tag.uf.tsx": TAG,
			"examples/One.example.uf.tsx": example("One"),
			"examples/Two.example.uf.tsx": example("Two"),
		});
		const catalogue = await readCatalogue(root, join(root, "src"));
		disk.reads = [];
		analyzed.length = 0;
		return {
			root,
			catalogue,
			tag: join(root, "src/Tag.uf.tsx"),
			one: join(root, "examples/One.example.uf.tsx"),
			two: join(root, "examples/Two.example.uf.tsx"),
		};
	}

	it("reads a child once for two examples and two calls, and gives the dev transform's text", async () => {
		const { root, catalogue, tag, one, two } = await fixture();
		const transform = staticExampleTransform(root, catalogue)!;
		const calls = async () => [
			await transform(one, example("One")),
			await transform(two, example("Two")),
		];
		const first = await calls();
		expect(first[0]).toContain(BOUND);
		expect(await calls()).toEqual(first);
		// Each example is rewritten once, whatever the calls.
		expect(analyzed.toSorted()).toEqual([
			"examples/One.example.uf.tsx",
			"examples/Two.example.uf.tsx",
		]);
		// Once for the analysis, and once for the oracle that reads its types.
		expect(disk.reads.filter((path) => path === tag)).toHaveLength(2);
		const dev = exampleTransform(root, catalogue)!;
		expect([await dev(one, example("One")), await dev(two, example("Two"))]).toEqual(first);
	});

	it("leaves an edit to a child to the dev transform, which sees it on the next call", async () => {
		const { root, catalogue, tag, one } = await fixture();
		const [fixed, dev] = [
			staticExampleTransform(root, catalogue)!,
			exampleTransform(root, catalogue)!,
		];
		expect(await fixed(one, example("One"))).toContain(BOUND);
		expect(await dev(one, example("One"))).toContain(BOUND);
		writeFileSync(tag, RESIZED);
		expect(await fixed(one, example("One"))).toContain(BOUND);
		expect(await dev(one, example("One"))).toBeUndefined();
	});

	it("keeps no answer that a failed read gave", async () => {
		const { root, catalogue, tag, one } = await fixture();
		const transform = staticExampleTransform(root, catalogue)!;
		disk.failing = tag;
		expect(await transform(one, example("One"))).toBeUndefined();
		expect(await transform(one, example("One"))).toContain(BOUND);
	});

	it(
		"is what a static build uses: one rewrite of each example for all its targets",
		{ timeout: 120_000 },
		async () => {
			const out = mkdtempSync(join(tmpdir(), "uf-instrument-out-"));
			// In one process: each process of a parallel build rewrites the examples again (ADR-0182).
			await buildPreview({ root: FIXTURE, targets: ["react", "vue"], out, concurrency: 1 });
			// Once for the catalogue, and once for the rewrite.
			const flags = analyzed.filter((file) => file === "examples/Flags.example.uf.tsx");
			expect(flags).toHaveLength(2);
		},
	);
});
