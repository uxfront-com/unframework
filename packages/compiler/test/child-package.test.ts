// A child imported from a package in place of its output files (ADR-0145): its components, keys
// and types come from the package by their own names, and its API still comes from its source.
import { describe, expect, it } from "vitest";

import { compile, createFileResolver, createSyntacticOracle, TARGET_NAMES } from "../src/index.ts";
import type { CompileOptions } from "../src/index.ts";
import { ownOutputs } from "./outputs.ts";

const BASE = `import { defineSlots } from "@uxfront/unframework";
import type { Element, InjectionKey } from "@uxfront/unframework";

export const ToneKey: InjectionKey<string> = Symbol("tone");

export interface BaseProps {
  label: string;
}

export default function Base({ label }: BaseProps) {
  const slots = defineSlots<{ leading?(): Element }>();
  return (
    <button type="button">
      {slots.leading?.()}
      {label}
    </button>
  );
}
`;

const STYLED = `import { inject } from "@uxfront/unframework";

import Base, { ToneKey } from "../headless/Base.uf.tsx";
import type { BaseProps } from "../headless/Base.uf.tsx";

export default function Styled({ base }: { base: BaseProps }) {
  const tone = inject(ToneKey, "plain");
  return (
    <Base label={base.label} title={tone}>
      {{ leading: () => <i>*</i> }}
    </Base>
  );
}
`;

const files: Record<string, string> = {
	"/project/headless/Base.uf.tsx": BASE,
	"/project/styled/Styled.uf.tsx": STYLED,
};
const readFile = (path: string) => Promise.resolve(files[path]);
const typeOracle = createSyntacticOracle({ root: "/project", readFile });
const resolve = createFileResolver({ root: "/project", readFile, typeOracle });

async function outputs(options: Partial<CompileOptions> = {}) {
	const result = await compile(STYLED, {
		filename: "styled/Styled.uf.tsx",
		targets: TARGET_NAMES,
		resolve,
		typeOracle,
		...options,
	});
	expect(result.diagnostics.filter(({ severity }) => severity === "error")).toEqual([]);
	return Object.fromEntries(
		TARGET_NAMES.map((target) => [
			target,
			ownOutputs(result, target)
				.map(({ contents }) => contents)
				.join("\n"),
		]),
	);
}

describe("childPackage", () => {
	it("imports a mapped child's component, key and type from the package on every target", async () => {
		const asked: Array<[string, string]> = [];
		const texts = await outputs({
			childPackage: (file, target) => {
				asked.push([file, target]);
				return `@ui/${target}`;
			},
		});
		expect(asked).toEqual(TARGET_NAMES.map((target) => ["headless/Base.uf.tsx", target]));
		for (const target of TARGET_NAMES) {
			const text = texts[target]!;
			const from = `from "@ui/${target}"`;
			expect(text, target).toMatch(new RegExp(`import \\{[^}]*\\bBase\\b[^}]*\\} ${from}`));
			expect(text, target).toMatch(new RegExp(`import \\{[^}]*\\bToneKey\\b[^}]*\\} ${from}`));
			expect(text, target).not.toContain("headless/");
		}
		// Angular fills a slot through the child's directive, which the package exports too.
		expect(texts.angular).toMatch(/import \{[^}]*\bBaseLeading\b[^}]*\} from "@ui\/angular"/);
	});

	it("imports a type the source names from the package", async () => {
		const texts = await outputs({ childPackage: (_file, target) => `@ui/${target}` });
		expect(texts.react).toContain('import { Base, type BaseProps, ToneKey } from "@ui/react";');
	});

	it("imports a child named like a Vue built-in from the package by its name on Vue", async () => {
		const result = await compile(
			'import KeepAlive from "./KeepAlive.uf.tsx";\nexport default function Page() {\n  return <KeepAlive />;\n}\n',
			{
				filename: "Page.uf.tsx",
				targets: ["vue"],
				resolve: createFileResolver({
					root: "/project",
					readFile: (path) =>
						Promise.resolve(
							path === "/project/KeepAlive.uf.tsx"
								? "export default function KeepAlive() {\n  return <i />;\n}\n"
								: undefined,
						),
				}),
				childPackage: (_file, target) => `@ui/${target}`,
			},
		);
		const [page] = ownOutputs(result, "vue");
		expect(page!.contents).toContain('import { KeepAlive as KeepAliveComponent } from "@ui/vue";');
		expect(page!.contents).toContain("<KeepAliveComponent />");
	});

	it("imports the output files of a child it gives no package for", async () => {
		const texts = await outputs({ childPackage: () => undefined });
		expect(texts).toEqual(await outputs());
		expect(texts.react).toContain('from "../headless/Base"');
	});
});
