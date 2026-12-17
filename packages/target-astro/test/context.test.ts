// Context on Astro (ADR-0143): a provider's value reaches what it renders, its own children and
// what fills its slots, and never a sibling's, though Astro renders siblings concurrently. The
// children here await timers of reversed lengths before they inject, so a value kept anywhere but
// in the render's async context (a stack, `Astro.locals`) would reach the wrong child. The corpus's
// loaders settle in a microtask or three, which may not interleave enough to catch that. A
// provider of one key also passes on what its ancestors provide for another, as a Form's key
// reaches a Radio through its RadioGroup.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { formatOutput } from "@unframework.dev/codegen";
import { afterAll, describe, expect, it } from "vitest";

// The compiler is above the targets (plan §5.2): this test reaches it from its source, as the
// shared helper modules' test does.
import { compile, createFileResolver, createSyntacticOracle } from "../../compiler/src/index.ts";
import { renderToString } from "../src/toolchain/server.ts";
import { scratchDirectory, writeAstroModule } from "./astro.ts";

const SOURCE = `import { defineSlots, inject, provide } from "@uxfront/unframework";
import type { Element, InjectionKey } from "@uxfront/unframework";

import { wait } from "./wait.ts";

export const ShadeKey: InjectionKey<string> = Symbol("uf.shade");
export const SizeKey: InjectionKey<string> = Symbol("uf.size");

async function Leaf({ delay }: { delay: number }) {
  const waited = await wait(delay);
  const shade = inject(ShadeKey, "none");
  const size = inject(SizeKey, "any");
  return (
    <i title={String(waited)}>
      {shade}-{size}
    </i>
  );
}

function Frame({ size }: { size: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  provide(SizeKey, size);
  return <div>{slots.default?.()}</div>;
}

function Swatch({ shade, delay }: { shade: string; delay: number }) {
  const slots = defineSlots<{ default?(): Element }>();
  provide(ShadeKey, shade);
  return (
    <b>
      <Leaf delay={delay} />
      {slots.default?.()}
    </b>
  );
}

export default function Palette() {
  return (
    <main>
      <Leaf delay={25} />
      <Swatch shade="red" delay={1}>
        <Leaf delay={30} />
      </Swatch>
      <Frame size="large">
        <Swatch shade="blue" delay={20}>
          <Leaf delay={5} />
          <Swatch shade="green" delay={15}>
            <Leaf delay={1} />
          </Swatch>
          <Leaf delay={10} />
        </Swatch>
      </Frame>
      <Leaf delay={0} />
    </main>
  );
}
`;

const scratch = scratchDirectory("context");
afterAll(() => scratch.remove());

/** The loader each `Leaf` awaits: a timer of the delay its parent gives it. */
const WAIT =
	"export function wait(delay: number): Promise<number> {\n  return new Promise((resolve) => setTimeout(() => resolve(delay), delay));\n}\n";

const PROJECT: Readonly<Record<string, string>> = { "Palette.uf.tsx": SOURCE, "wait.ts": WAIT };
const readFile = async (path: string) => PROJECT[path.slice("/project/".length)];

/** The Astro outputs of the source, formatted, by path. */
async function outputs(): Promise<Array<{ path: string; contents: string }>> {
	const { diagnostics, outputs } = await compile(SOURCE, {
		filename: "Palette.uf.tsx",
		targets: ["astro"],
		resolve: createFileResolver({ root: "/project", readFile }),
		typeOracle: createSyntacticOracle({ root: "/project", readFile }),
	});
	const errors = diagnostics.filter(({ severity }) => severity !== "info");
	if (errors.length) {
		throw new Error(JSON.stringify(errors));
	}
	return Promise.all((outputs.astro ?? []).map(async (file) => (await formatOutput(file)).file));
}

/** The page, its components compiled beside it, and its helper modules in `_unframework/`. */
async function palette(): Promise<unknown> {
	mkdirSync(join(scratch.path, "_unframework"), { recursive: true });
	writeFileSync(join(scratch.path, "wait.ts"), WAIT);
	let main = "";
	for (const { path, contents } of await outputs()) {
		if (!path.endsWith(".astro")) {
			writeFileSync(join(scratch.path, path), contents);
			continue;
		}
		const stem = path.slice(path.lastIndexOf("/") + 1, -".astro".length);
		const directory = join(scratch.path, path.slice(0, path.lastIndexOf("/") + 1));
		const file = writeAstroModule(directory, contents.replaceAll('.astro";', '.mjs";'), stem);
		if (path === "Palette.astro") {
			main = file;
		}
	}
	const module: { default: unknown } = await import(main);
	return module.default;
}

/** The shade and size each `Leaf` rendered, in document order. */
const shades = (html: string) =>
	[...html.matchAll(/<i[^>]*>\s*(\w+-\w+)\s*<\/i>/g)].map(([, shade]) => shade);

describe("context", { timeout: 60_000 }, () => {
	it("gives each child its nearest provider's value for each key, and the fallback outside them", async () => {
		const component = await palette();
		const renders = await Promise.all(
			[1, 2, 3].map(() => renderToString(component, { props: {} })),
		);
		for (const html of renders) {
			expect(shades(html)).toEqual([
				"none-any",
				"red-any",
				"red-any",
				"blue-large",
				"blue-large",
				"green-large",
				"green-large",
				"blue-large",
				"none-any",
			]);
		}
	});

	it("parenthesizes a sequence it provides, where a comma would start another entry", async () => {
		const { outputs } = await compile(
			[
				'import { provide } from "@uxfront/unframework";',
				'import type { InjectionKey } from "@uxfront/unframework";',
				'export const CountKey: InjectionKey<number> = Symbol("uf.count");',
				"export default function Counter({ step }: { step: number }) {",
				"  provide(CountKey, (step, 2));",
				"  return <p>{step}</p>;",
				"}",
			].join("\n"),
			{ filename: "Counter.uf.tsx", targets: ["astro"] },
		);
		const counter = outputs.astro!.find(({ path }) => path === "Counter.astro")!;
		expect(counter.contents).toContain('entries={[["uf.count", (step, 2)]]}');
	});

	it("ships no client code", async () => {
		for (const { contents } of await outputs()) {
			expect(contents).not.toContain("<script");
		}
		expect(await renderToString(await palette(), { props: {} })).not.toContain("<script");
	});
});
