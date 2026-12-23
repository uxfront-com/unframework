// The attributes Vue's element types lack (`VUE_UNTYPED_ATTRIBUTES`, ADR-0147): the table holds
// only what Vue's checker rejects written plainly, and each shape the target binds them in compiles
// (L3), type-checks under strict templates (L4) and lints (L5).
import type { ToolchainContext } from "@unframework.dev/codegen";
import { afterAll, describe, expect, it } from "vitest";

// A test-only import: no other package needs the table.
import { VUE_UNTYPED_ATTRIBUTES } from "../../codegen/src/markup/vue.ts";
import { toolchain } from "../src/toolchain/index.ts";
import {
	emitFormatted,
	lower,
	packageDir,
	removeScratch,
	toolchainDir,
	writeScratch,
} from "./helpers.ts";

afterAll(removeScratch);

const context: ToolchainContext = { toolchainDir, root: packageDir };
/** tsc takes about a second; give it room on a loaded machine. */
const checker = { timeout: 60_000 };

/** Each name of the table, with the elements it is on: a `<div>` for every one. */
const PAIRS = Object.entries(VUE_UNTYPED_ATTRIBUTES).flatMap(([name, elements]) =>
	(elements === "*" ? "div" : elements).split(" ").map((tag) => ({ tag, name })),
);

/** A module's template for each component, with what L3, L4 and L5 report on them all. */
async function check(source: string) {
	const outputs = await emitFormatted(lower(source));
	const paths = writeScratch(Object.fromEntries(outputs.map((file) => [file.path, file.contents])));
	const files = outputs.map(({ path, contents }) => ({ path: paths[path]!, contents }));
	const all = Object.values(paths);
	const compiled = await toolchain.frameworkCompile(files, context);
	const typed = await toolchain.typecheck(all, context);
	const linted = await toolchain.lint(all, context);
	const problems = all.flatMap((path) => {
		const { errors, warnings } = compiled.get(path)!;
		return [...errors, ...warnings, ...typed.get(path)!, ...(linted.get(path) ?? [])].map(
			({ message }) => message,
		);
	});
	const templates = Object.fromEntries(
		outputs.map(({ path, contents }) => [
			path.replace(/\.vue$/, ""),
			contents
				.slice(contents.indexOf("<template>\n") + 11, contents.lastIndexOf("\n</template>"))
				.replaceAll(/\n\s*/g, " ")
				.trim(),
		]),
	);
	return { templates, problems };
}

describe("the attributes Vue's types lack", checker, () => {
	// This fails once Vue declares a name: take it out of the table, so it is a plain attribute
	// again (ADR-0147). The authoring types stay as they are.
	it("are each rejected as an attribute, which is why the target binds an object", async () => {
		expect(PAIRS.length).toBeGreaterThan(0);
		const lines = PAIRS.map(({ tag, name }) => `  <${tag} id="a" ${name}="x" />`);
		const [path] = Object.values(
			writeScratch({ "Plain.vue": `<template>\n${lines.join("\n")}\n</template>\n` }),
		);
		const results = await toolchain.typecheck([path!], context);
		expect(results.get(path!)!.map(({ line, code }) => ({ line, code }))).toEqual(
			PAIRS.map((_, index) => ({ line: index + 2, code: "TS2353" })),
		);
	});

	it("share one object binding on an element", async () => {
		const { templates, problems } = await check(`
export default function Menu({ target, open }: { target?: string; open: boolean }) {
  return (
    <div>
      <button type="button" popovertarget="a" popovertargetaction={open ? "hide" : "show"}>a</button>
      <button type="button" popover="auto" popovertarget={target}>b</button>
      <button type="button" popovertarget='c"&amp;d'>c</button>
    </div>
  );
}`);
		expect(templates["Menu"]).toBe(
			`<div> <button type="button" v-bind="{ popovertarget: 'a', popovertargetaction: open ? 'hide' : 'show' }" >a</button> <button type="button" v-bind="{ popover: 'auto', popovertarget: target }">b</button> <button type="button" v-bind="{ popovertarget: 'c&quot;\\u0026d' }">c</button> </div>`,
		);
		expect(problems).toEqual([]);
	});

	// Vue's checker rejects an object that shares no key with the tag's type (TS2559), and checks no
	// directive, `data-*`, `key` or `ref`.
	it("bind an untyped object where the type checker checks nothing else on the tag", async () => {
		const { templates, problems } = await check(`
interface Attrs {
  popover?: "auto" | "manual";
}
export default function Bare({ attrs, items, open }: { attrs?: Attrs; items: string[]; open: boolean }) {
  return (
    <section>
      <div popover="manual">a</div>
      <div popover="auto" data-kind="b">b</div>
      <p {...attrs}>c</p>
      {open && <div popover="auto">d</div>}
      {items.map((item) => <button key={item} popovertarget={item}>e</button>)}
      <form popover="auto" accept-charset="utf-8">f</form>
      <component is={open ? "input" : "button"} popovertarget="g" />
      <component is={open ? "a" : "button"} popovertarget="h" />
    </section>
  );
}`);
		expect(templates["Bare"]).toBe(
			[
				"<section>",
				`<div v-bind="Object({ popover: 'manual' })">a</div>`,
				`<div v-bind="Object({ popover: 'auto' })" data-kind="b">b</div>`,
				`<p v-bind="Object({ popover: attrs?.popover })">c</p>`,
				`<div v-if="open" v-bind="Object({ popover: 'auto' })">d</div>`,
				`<button v-for="item in items" :key="item" v-bind="Object({ popovertarget: item })">e</button>`,
				`<form v-bind="Object({ popover: 'auto' })" accept-charset="utf-8">f</form>`,
				`<component :is="open ? 'input' : 'button'" v-bind="Object({ popovertarget: 'g' })"></component>`,
				`<component :is="open ? 'a' : 'button'" v-bind="Object({ popovertarget: (open ? 'a' : 'button') === 'button' ? 'h' : undefined })" ></component>`,
				"</section>",
			].join(" "),
		);
		expect(problems).toEqual([]);
	});

	// The consumer's value wins, so its object comes last, and Vue's checker types what it passes from
	// `v-bind="$attrs"` as written alone.
	it("bind beside what the consumer passes, before it", async () => {
		const { templates, problems } = await check(`
import { defineOptions } from "@uxfront/unframework";
function Button({ label }: { label: string }) {
  return <button type="button">{label}</button>;
}
function Root({ ...rest }: {}) {
  defineOptions({ inheritAttrs: false });
  return <input popovertarget="q" {...rest} />;
}
function Inner({ ...rest }: {}) {
  defineOptions({ inheritAttrs: false });
  return <div popover="auto"><button popovertarget="x" {...rest}>x</button></div>;
}
function Nested({ ...rest }: {}) {
  defineOptions({ inheritAttrs: false });
  return <div popover="auto"><Button label="y" popovertarget="y" {...rest} /></div>;
}
function Markup({ html, ...rest }: { html: string }) {
  defineOptions({ inheritAttrs: false });
  return <div popover="auto" innerHTML={html} {...rest} />;
}
export default function Page() {
  return (
    <main>
      <Root id="a" title="t" popovertarget="b" />
      <Inner id="c" />
      <Nested id="d" />
      <Markup html="e" popover="manual" />
    </main>
  );
}`);
		expect(templates).toMatchObject({
			Root: `<input v-bind.attr="Object({ popovertarget: 'q' })" v-bind="$attrs" />`,
			Inner: `<div v-bind.attr="Object({ popover: 'auto' })" v-bind="scopeAttrs($attrs)"> <button v-bind.attr="Object({ popovertarget: 'x' })" v-bind="restAttrs($attrs)">x</button> </div>`,
			Nested: `<div v-bind.attr="Object({ popover: 'auto' })" v-bind="rootAttrs($attrs)"> <Button ref="buttonComponent" label="y" v-bind.attr="{ popovertarget: 'y' }" v-bind="restAttrs($attrs)" /> </div>`,
			Markup: `<div v-bind.attr="Object({ popover: 'auto' })" v-bind="$attrs" v-html="html"></div>`,
		});
		expect(problems).toEqual([]);
	});

	it("bind beside `$attrs` on an async root", async () => {
		const { templates, problems } = await check(`
async function Late<T extends string>({ word, values }: { word: string; values: T[] }) {
  const text = await word;
  return <button type="button" title={values.join()}>{text}</button>;
}
async function LateInput({ word }: { word: string }) {
  const text = await word;
  return <input type="button" value={text} />;
}
function Root({ word }: { word: string }) {
  return <Late word={word} values={["a"]} popover="auto" />;
}
function Field({ word }: { word: string }) {
  return <LateInput word={word} popovertarget="q" />;
}
export default function Page({ word }: { word: string }) {
  return <main><Root word={word} id="b" title="c" /><Field word={word} aria-label="e" /></main>;
}`);
		expect(templates).toMatchObject({
			Root: `<Suspense> <Late :word="word" :values="['a']" v-bind.attr="{ popover: 'auto' }" v-bind="$attrs" /> </Suspense>`,
			Field: `<Suspense> <LateInput :word="word" v-bind.attr="{ popovertarget: 'q' }" v-bind="$attrs" /> </Suspense>`,
		});
		expect(problems).toEqual([]);
	});

	it("leave a component's own prop of the name a prop", async () => {
		const { templates, problems } = await check(`
function Own({ popover }: { popover: string }) {
  return <p>{popover}</p>;
}
export default function Page({ word }: { word: string }) {
  return <main><Own popover="mine" /><Own popover={word} /></main>;
}`);
		expect(templates["Page"]).toBe(`<main> <Own popover="mine" /> <Own :popover="word" /> </main>`);
		expect(problems).toEqual([]);
	});
});
