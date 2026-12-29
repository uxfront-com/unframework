// A scoped slot's props and its fills as the emitter writes them (src/scoped-slots.ts, ADR-0184).
// test/output.test.ts runs the same sources through L3, L4 and L5, which catch a type the emitter
// leaves out, and test/composition.browser.test.ts renders a fill written by hand.
import { describe, expect, it } from "vitest";

// The compiler, by path: only it resolves what a source imports.
import { compile, createFileResolver } from "../../compiler/src/index.ts";
import { emitSource } from "./fixtures.ts";
import { SOURCES } from "./sources.ts";

/** Code on one line, so an expectation does not depend on where the formatter breaks. */
const flat = (code: string) => code.replaceAll(/\s+/g, " ");

/** The output of `Page.uf.tsx`, one of the files given by name, on one line. */
async function compilePage(files: Record<string, string>): Promise<string> {
	const resolve = createFileResolver({
		root: "/",
		readFile: (path) => Promise.resolve(files[path.replace(/^\//, "")]),
	});
	const { diagnostics, outputs } = await compile(files["Page.uf.tsx"]!, {
		filename: "Page.uf.tsx",
		targets: ["solid2"],
		resolve,
	});
	expect(diagnostics.filter(({ severity }) => severity === "error")).toEqual([]);
	return flat(outputs["solid2"]!.find(({ path }) => path.endsWith("Page.tsx"))!.contents);
}

describe("a scoped slot's props", () => {
	it.each([
		["a plain read, untyped", "get item() { return item.value; }"],
		["a call with no arguments, untyped", "get total() { return count(); }"],
		["a quoted key", 'get "data-id"() { return item.value; }'],
		["a template literal", "get path(): `/items/${string}` { return `/items/${item.value}`; }"],
		["a tuple", "get pair(): [string, number] { return [item.value, width()]; }"],
		["a union", 'get level(): "low" | "high" { return width() > 10 ? "high" : "low"; }'],
		["a constant", 'get tone(): "calm" | "loud" { return TONE; }'],
		[
			"an optional prop",
			"get hint(): `${string}!` | undefined { return props.note ? `${props.note}!` : undefined; }",
		],
		["a tested slot", "get wide(): boolean { return header() ? true : false; }"],
		["a shorthand in an object", "get entry(): { item: string } { return { item: item.value }; }"],
		["a slot that names its type", 'get size(): RowProps["size"] { return `${width()}px`; }'],
		[
			"a slot whose props are a union",
			'get sides() { return [width(), props.items.length] satisfies Extract< Shape, { sides?: unknown } >["sides"]; }',
		],
		[
			"a key the members of a union type differently, by its value's own type",
			'get size() { return `${width()}em` satisfies Extract<Shape, { size?: unknown }>["size"]; }',
		],
		[
			"a condition under a union, checked whole",
			'get size() { return (width() > 10 ? `${width()}em` : "0em") satisfies Extract< Shape, { size?: unknown } >["size"]; }',
		],
		["a constant that picks a union's member", "get kind(): typeof BOX { return BOX; }"],
		["values that read nothing, as properties", 'fixed: "x",'],
		["an array that reads nothing, as a property", "sizes: [1, 2],"],
	])("prints %s", async (_, printed) => {
		expect(flat(await emitSource(SOURCES.ScopedOutlets!))).toContain(printed);
	});

	it("types a constant's member, which a getter would widen where it is an enum's", async () => {
		const output = await emitSource(`import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

const SIZES = { small: "s", large: "l" };

export default function Sizes() {
  const slots = defineSlots<{ row?(props: { size: string }): Element }>();
  return <div>{slots.row?.({ size: SIZES.small })}</div>;
}
`);
		expect(flat(output)).toContain("get size(): string { return SIZES.small; }");
	});

	it.each([
		[
			"an explicit `undefined`, as a property",
			"{ name: string; note?: string }",
			"{ name, note: undefined }",
			"note: undefined",
		],
		[
			"a spread, as a spread",
			"{ name: string; id: number }",
			"{ ...entry, name }",
			"...props.entry,",
		],
		[
			"a call with arguments, typed",
			"{ name: `${number}` }",
			"{ name: width(name) }",
			"get name(): `${number}` { return width(props.name); }",
		],
		[
			"an optional conditional type, in parentheses",
			'{ note?: string extends "a" ? "a" : string }',
			"{ note: name ? entry.name : undefined }",
			'get note(): (string extends "a" ? "a" : string) | undefined {',
		],
		[
			"a type that names itself, as one that may be a union",
			"Loop",
			"{ name: `${name}!` }",
			'get name() { return `${props.name}!` satisfies Extract<Loop, { name?: unknown }>["name"]; }',
		],
		[
			"an intersection of object types, by its key",
			"Named & { id: number }",
			"{ name: `${name}!`, id: 1 }",
			'get name(): (Named & { id: number })["name"]',
		],
	])("prints %s", async (_, type, call, printed) => {
		const output = await emitSource(`import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export interface Named { name: string }
export interface Entry extends Named { id: number }
export type Loop = Named & Loop;

export default function Row({ name, entry }: { name: string; entry: Entry }) {
  function width(value: string): \`\${number}\` {
    return \`\${value.length}\`;
  }
  const slots = defineSlots<{ row?(props: ${type}): Element }>();
  return <div title={width(name) + entry.id}>{slots.row?.(${call})}</div>;
}
`);
		expect(flat(output)).toContain(printed);
	});

	it("types an imported constant", async () => {
		const output = await compilePage({
			"label.ts": 'export const LABELS = { name: "Name" };',
			"Page.uf.tsx": `import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";
import { LABELS } from "./label.ts";

export default function Page() {
  const slots = defineSlots<{ row?(props: { name: string }): Element }>();
  return <div>{slots.row?.({ name: LABELS.name })}</div>;
}
`,
		});
		expect(output).toContain("get name(): string { return LABELS.name; }");
	});

	it("tests a slot whose condition is negated through its prop", async () => {
		const output = await emitSource(SOURCES.ScopedOutlets!);
		expect(output).toContain("<Show when={props.header}>");
		expect(output).not.toContain("slots.");
	});
});

describe("a scoped fill", () => {
	it.each([
		["reads a pattern's name through its parameter", "{slotProps.book} <Show"],
		["reads an alias by its quoted key", 'id={slotProps["data-id"]}'],
		["reads its props in a handler", "onClick={() => pick(slotProps.book)}"],
		[
			"reads both fills' props in a nested one",
			"(slotProps_1) => <i>{slotProps_1.book + slotProps.book}</i>",
		],
		[
			"takes a condition's name as a parameter of all its `when` builds",
			"when={((tip) => tip && slotProps.tags.some((tag) => tag === tip.text) ? { tip } : undefined)( slotProps.tip, )}",
		],
		[
			"takes a name that one test of a chain narrows for a function in the next",
			"((tip) => tip === undefined ? undefined : slotProps.tags.some((tag) => tag === tip.text) ? { tip } : undefined)(slotProps.tip)",
		],
		[
			"reads a name in place where only a nested function reads it",
			"{slotProps.tags.map((tag) => tag + slotProps.book).join()}",
		],
		["takes no parameter when it reads none", "empty={() => <b>None</b>}"],
		["keeps a parameter written as a name", "book={(entry) => <i>{entry.book}</i>}"],
		[
			"shares its parameter's name beside another",
			"empty={(slotProps) => <b>{slotProps.count}</b>}",
		],
		[
			"takes a narrowed name as a parameter where a nested function reads it",
			'((tip) => (tip ? slotProps.tags.map((tag) => tag + tip.text).join() : "none"))( slotProps.tip, )',
		],
	])("%s", async (_, printed) => {
		expect(flat(await emitSource(SOURCES.ScopedFills!, "ScopedFills"))).toContain(printed);
	});

	it("takes no parameter for a name the test around it narrows", async () => {
		const source = SOURCES.ScopedFills!.replace(
			"<em>{tip.text}</em>",
			"<em>{tags.map((tag) => tag + tip.text).join() + tip.text}</em>",
		);
		const output = flat(await emitSource(source, "ScopedFills"));
		expect(output).toContain(
			"{slotProps.tags.map((tag) => tag + tip_1().text).join() + tip_1().text}",
		);
	});

	it.each([
		["a directive's value", ""],
		["the value of a directive beside another", ' v-note="x"'],
	])("takes a narrowed name as a parameter in %s", async (_, beside) => {
		const output = await compilePage({
			"hint.uf.ts": `import { defineDirective } from "@uxfront/unframework";

export const vNote = defineDirective<string>({
  mounted(el, value) {
    el.id = value;
  },
});

export const vHint = defineDirective<string>({
  mounted(el, value) {
    el.title = value;
  },
});
`,
			"Shelf.uf.tsx": SOURCES.Shelf!,
			"Page.uf.tsx": `import { Shelf } from "./Shelf.uf.tsx";
import { vHint, vNote } from "./hint.uf.ts";

export default function Page() {
  return (
    <Shelf books={["a"]}>
      {{ book: ({ tip, tags }) => <b v-hint={tip ? tags.map((tag) => tag + tip.text).join() : ""}${beside}>x</b> }}
    </Shelf>
  );
}
`,
		});
		expect(output).toContain("((tip) => (tip ? slotProps.tags.map((tag) => tag + tip.text)");
	});
});
