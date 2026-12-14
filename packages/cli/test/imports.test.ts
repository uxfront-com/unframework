import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { project, run, tree } from "./helpers.ts";

const TARGETS = ["react", "vue", "svelte", "solid", "angular", "qwik", "astro"] as const;

const FIXTURE = {
	"src/Parent.uf.tsx": `import Child, { ChildBadge } from "./child/Child.uf.tsx";

export default function Parent() {
  return (
    <section>
      <Child label="One" />
      <ChildBadge label="Two" />
    </section>
  );
}
`,
	"src/child/Child.uf.tsx": `export function ChildBadge(props: { label: string }) {
  return <span>{props.label}</span>;
}

export default function Child(props: { label: string }) {
  return (
    <div>
      <ChildBadge label={props.label} />
    </div>
  );
}
`,
	"unframework.config.mjs": "export default {};\n",
	"unframework.registry.config.mjs": `export default {
  outDir: "registry",
  imports: { "child/*.uf.tsx": "pkg-{target}" },
};
`,
};

/**
 * The text of every output a target's tree holds, joined: a sidecar map quotes the source, whose
 * import names the child's file.
 */
function treeText(root: string, outDir: string, target: string): string {
	return Object.entries(tree(join(root, outDir, target)))
		.filter(([path]) => !path.endsWith(".map"))
		.map(([, text]) => text)
		.join("\n");
}

describe("build with imports (ADR-0145)", () => {
	it("imports a mapped child from its package on every target, by the child's names", async () => {
		const root = project(FIXTURE);
		const { code, stderr } = await run(
			root,
			"build",
			"--config",
			"unframework.registry.config.mjs",
		);
		expect(stderr).toBe("");
		expect(code).toBe(0);
		for (const target of TARGETS) {
			const text = treeText(root, "registry", target);
			expect(text, target).toMatch(
				new RegExp(`import \\{[^}]*\\bChild\\b[^}]*\\} from "pkg-${target}"`),
			);
			expect(text, target).toMatch(
				new RegExp(`import \\{[^}]*\\bChildBadge\\b[^}]*\\} from "pkg-${target}"`),
			);
			expect(text, target).not.toContain("child/Child");
			expect(text, target).not.toMatch(/import Child\b/);
		}
	});

	it("leaves the outputs of the modules it maps out of the tree and the barrel", async () => {
		const root = project(FIXTURE);
		await run(root, "build", "--config", "unframework.registry.config.mjs");
		expect(Object.keys(tree(join(root, "registry", "react")))).toEqual([
			"Parent.tsx",
			"Parent.tsx.map",
			"index.ts",
		]);
	});

	it("still imports the child's output files in the build without the mapping", async () => {
		const root = project(FIXTURE);
		const { code } = await run(root, "build");
		expect(code).toBe(0);
		expect(treeText(root, "dist", "react")).toContain('import Child from "./child/Child";');
		expect(treeText(root, "dist", "react")).toContain(
			'import { ChildBadge } from "./child/ChildBadge";',
		);
		expect(treeText(root, "dist", "vue")).toContain('import Child from "./child/Child.vue";');
		expect(Object.keys(tree(join(root, "dist", "react")))).toContain("child/Child.tsx");
	});

	it("imports a mapped child outside srcDir from its package, with no UF7002", async () => {
		const root = project({
			"src/Parent.uf.tsx": `import Child from "../shared/Child.uf.tsx";

export default function Parent() {
  return <Child />;
}
`,
			"shared/Child.uf.tsx": "export default function Child() {\n  return <i />;\n}\n",
			"unframework.config.mjs": `export default {
  targets: ["react"],
  imports: { "../shared/*.uf.tsx": "pkg-{target}" },
};
`,
		});
		const { code, stderr } = await run(root, "build");
		expect(stderr).toBe("");
		expect(code).toBe(0);
		expect(treeText(root, "dist", "react")).toContain('import { Child } from "pkg-react";');
	});

	it("reads the child's API from its source, so a prop it doesn't declare is still an error", async () => {
		const root = project({
			...FIXTURE,
			"src/Parent.uf.tsx": `import Child from "./child/Child.uf.tsx";

export default function Parent() {
  return <Child label="One" tone="loud" />;
}
`,
		});
		const { code, stderr } = await run(
			root,
			"build",
			"--config",
			"unframework.registry.config.mjs",
		);
		expect(code).toBe(1);
		expect(stderr).toContain("tone");
	});

	it.each([
		[{ imports: [] }, "/imports"],
		[{ imports: { "child/*": "pkg-{target}" } }, "/imports/child~1*"],
		[{ imports: { "/abs/*.uf.tsx": "pkg-{target}" } }, "/imports/~1abs~1*.uf.tsx"],
		[{ imports: { "./child/*.uf.tsx": "pkg-{target}" } }, "/imports/.~1child~1*.uf.tsx"],
		[{ imports: { "child/*.uf.tsx": "./pkg" } }, "/imports/child~1*.uf.tsx"],
		[{ imports: { "child/*.uf.tsx": "" } }, "/imports/child~1*.uf.tsx"],
		[{ imports: { "child/*.uf.tsx": 1 } }, "/imports/child~1*.uf.tsx"],
	])("rejects %j at %s with UF7002, and exits 2", async (config, pointer) => {
		const root = project({
			...FIXTURE,
			"unframework.config.mjs": `export default ${JSON.stringify(config)};\n`,
		});
		const { code, stderr } = await run(root, "build");
		expect(code).toBe(2);
		expect(stderr).toContain("UF7002");
		expect(stderr).toContain(JSON.stringify(pointer));
	});

	it("reports a --config file that doesn't exist as UF7001, and exits 2", async () => {
		const root = project(FIXTURE);
		const { code, stderr } = await run(root, "build", "--config", "missing.config.mjs");
		expect(code).toBe(2);
		expect(stderr).toContain("UF7001");
		expect(stderr).toContain("missing.config.mjs");
	});
});
