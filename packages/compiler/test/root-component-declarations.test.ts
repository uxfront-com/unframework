// What a consumer passes a component and its root component declares itself passes on to that
// declaration on every target (ADR-0130): the corpus's two cases compile to all of them, and
// report only that Astro drops what needs `interactivity`.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { compile, createFileResolver, TARGET_NAMES } from "../src/index.ts";

/** A corpus case's directory, from which its main source and the modules it imports are read. */
const caseDir = (name: string) =>
	fileURLToPath(new URL(`../../../tests/integration/cases/fallthrough/${name}`, import.meta.url));

describe("a root component's own declarations, passed to the component that renders it", () => {
	it.each([
		["root-component-declarations", "Toolbar.uf.tsx"],
		["root-component-own-values", "Panel.uf.tsx"],
	])("compiles %s on every target, Astro dropping its listeners", async (name, main) => {
		const root = caseDir(name);
		const resolve = createFileResolver({
			root,
			readFile: (path) => readFile(path, "utf8").catch(() => undefined),
		});
		const result = await compile(await readFile(`${root}/${main}`, "utf8"), {
			filename: main,
			targets: TARGET_NAMES,
			resolve,
		});
		const { diagnostics } = result;
		expect(diagnostics).not.toEqual([]);
		expect(diagnostics.map(({ code, severity, target }) => [code, severity, target])).toEqual(
			diagnostics.map(() => ["UF4001", "info", "astro"]),
		);
		for (const target of TARGET_NAMES) {
			expect(result.outputs[target], target).not.toEqual([]);
		}
	});

	// A root component in the same module passes its event on too (ADR-0130): Angular reads it from
	// that component's `forwards`, beside its own `emits`.
	it("compiles a root component of the same module on every target", async () => {
		const source = `import { defineEmits, defineModel, ref } from "@uxfront/unframework";

function Base({ text, tone = "plain" }: { text: string; tone?: "plain" | "loud" }) {
  const emit = defineEmits<{ click: [count: number] }>();
  const value = defineModel<string>("value", { default: "idle" });
  function press() {
    value.value = "pressed";
    emit("click", 42);
  }
  return <button type="button" data-tone={tone} onClick={press}>{text}: {value.value}</button>;
}

function Primary({ text }: { text: string }) {
  return <Base text={text} />;
}

export default function Toolbar() {
  const one = ref("ready");
  const got = ref(0);
  return (
    <div>
      <Primary text="One" tone="loud" v-model:value={one.value} onClick={(count) => (got.value = count)} />
      <p>Got {got.value}, one {one.value}</p>
    </div>
  );
}
`;
		const result = await compile(source, { filename: "Toolbar.uf.tsx", targets: TARGET_NAMES });
		expect(
			result.diagnostics.map(({ code, severity, target }) => [code, severity, target]),
		).toEqual(result.diagnostics.map(() => ["UF4001", "info", "astro"]));
		for (const target of TARGET_NAMES) {
			expect(result.outputs[target], target).not.toEqual([]);
		}
	});

	// A chain whose middle component sets the prop itself (ADR-0130): Angular passes the prop on in
	// the root component's record, so a bare consumer keeps the middle component's own value.
	it("compiles a chain whose middle component sets the prop itself on every target", async () => {
		const source = `function Base({ text, tone = "plain" }: { text: string; tone?: "plain" | "loud" | "soft" }) {
  return <button type="button" data-tone={tone}>{text}</button>;
}
function Loud({ text }: { text: string }) {
  return <Base text={text} tone="loud" />;
}
function Outer({ text }: { text: string }) {
  return <Loud text={text} />;
}
export default function Page() {
  return <div><Outer text="Bare" /><Outer text="Set" tone="soft" /></div>;
}`;
		const result = await compile(source, { filename: "Page.uf.tsx", targets: TARGET_NAMES });
		expect(result.diagnostics).toEqual([]);
		for (const target of TARGET_NAMES) {
			expect(result.outputs[target], target).not.toEqual([]);
		}
	});
});
