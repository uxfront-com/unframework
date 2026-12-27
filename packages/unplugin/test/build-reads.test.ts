// A one-off build compares each file with the disk once (ADR-0181), so its reads follow the number
// of files, not the number of requests that reach them. A second build and a watch build still see
// an edit.
import { join } from "node:path";

import { build, createBuilder } from "vite";
import type { InlineConfig, Plugin, Rolldown } from "vite";
import { afterEach, describe, expect, it } from "vitest";

import type { UnframeworkOptions } from "../src/index.ts";
import unframework from "../src/vite.ts";
import { codeOf, createProject, fakeVue, startServer } from "./fixtures.ts";
import type { Project } from "./fixtures.ts";

const CHILD = "export default function Child() {\n  return <i>First</i>;\n}\n";
const EDITED = CHILD.replace("First", "Second");
const parentOf = (name: string) =>
	`import Child from "./Child.uf.tsx";\nexport default function ${name}() {\n  return <p><Child /></p>;\n}\n`;

let project: Project | undefined;
afterEach(() => project?.remove());

/** A project whose entry imports the child and `count` components that render it. */
function createParents(count: number): Project {
	const names = Array.from({ length: count }, (_, index) => `Parent${index}`);
	const files = ["Child", ...names].map((name) => `./${name}.uf.tsx`);
	project = createProject({
		"Child.uf.tsx": CHILD,
		...Object.fromEntries(names.map((name) => [`${name}.uf.tsx`, parentOf(name)])),
		"main.ts": `${files.map((file, index) => `import c${index} from "${file}";`).join("\n")}\nconsole.log(${files.map((_, index) => `c${index}`).join(", ")});\n`,
	});
	return project;
}

/**
 * Loads the entry's components one after another: requests that run at the same time may each read
 * a file before the first of them records it.
 */
const inTurn: Plugin = {
	name: "in-turn",
	async transform(code, id) {
		if (!id.endsWith("/main.ts")) {
			return;
		}
		for (const [, specifier] of code.matchAll(/from "([^"]+)"/g)) {
			const resolved = await this.resolve(specifier!, id);
			await this.load({ id: resolved!.id });
		}
	},
};

const configOf = (root: string, plugins: InlineConfig["plugins"]): InlineConfig => ({
	root,
	configFile: false,
	logLevel: "silent",
	plugins: [plugins, fakeVue, inTurn],
	build: { write: false, minify: false, rolldownOptions: { input: join(root, "main.ts") } },
});

/** The code of the chunks a build gave. */
const codeIn = (output: unknown): string =>
	(output as Rolldown.RolldownOutput).output
		.map((file) => (file.type === "chunk" ? file.code : ""))
		.join("\n");

const codeOfBuild = async (config: InlineConfig): Promise<string> => codeIn(await build(config));

/** Options that count the child's reads: `transformSource` runs on each. */
function countingChild() {
	const reads = { count: 0 };
	const options: UnframeworkOptions = {
		target: "vue",
		transformSource: (file) => {
			if (file.endsWith("/Child.uf.tsx")) {
				reads.count++;
			}
			return undefined;
		},
	};
	return { reads, options };
}

/** Asks for the parent's child again and again, as a component's segments do on Qwik. */
const askingFor = (root: string, requests: number): Plugin => ({
	name: "asking-for",
	async buildStart() {
		for (let index = 0; index < requests; index++) {
			await this.resolve("./Child.vue", join(root, "Parent0.uf.tsx.vue"));
		}
	},
});

describe("a one-off build", () => {
	it("reads a child as often for ten parents as for two", async () => {
		const readsWith = async (count: number) => {
			const { root, remove } = createParents(count);
			const { reads, options } = countingChild();
			expect(await codeOfBuild(configOf(root, unframework(options)))).toContain("First");
			remove();
			return reads.count;
		};
		const two = await readsWith(2);
		expect(two).toBeGreaterThan(0);
		expect(await readsWith(10)).toBe(two);
	});

	it("reads a child as often for twenty requests as for two", async () => {
		const readsWith = async (requests: number) => {
			const { root, remove } = createParents(1);
			const { reads, options } = countingChild();
			expect(
				await codeOfBuild(configOf(root, [unframework(options), askingFor(root, requests)])),
			).toContain("First");
			remove();
			return reads.count;
		};
		const two = await readsWith(2);
		expect(two).toBeGreaterThan(0);
		expect(await readsWith(20)).toBe(two);
	});

	it("sees an edit made since the last build with the same plugin", async () => {
		const { root, write } = createParents(2);
		// One builder resolves its configuration once, for both builds.
		const builder = await createBuilder(configOf(root, unframework({ target: "vue" })));
		const built = async () => codeIn(await builder.build(builder.environments.client!));
		expect(await built()).toContain("First");
		write("Child.uf.tsx", EDITED);
		const code = await built();
		expect(code).toContain("Second");
		expect(code).not.toContain("First");
	});

	it("leaves a dev server with the same plugin comparing on each request", async () => {
		const { root, write } = createParents(1);
		const plugins = unframework({ target: "vue" });
		const server = await startServer(root, plugins);
		try {
			expect(await codeOfBuild(configOf(root, plugins))).toContain("First");
			write("Child.uf.tsx", EDITED);
			const loaded = await server.client.pluginContainer.load(join(root, "Child.uf.tsx.vue"));
			expect(codeOf(loaded)).toContain("Second");
		} finally {
			await server.close();
		}
	});

	it("compares a file again after a read of it that failed", async () => {
		// The first read compares the file, and the second is the project's `update`.
		for (const failingRead of [1, 2]) {
			const { root, write, remove } = createParents(1);
			let left = 0;
			const plugins = unframework({
				target: "vue",
				transformSource: (file) => {
					if (left > 0 && file.endsWith("/Child.uf.tsx") && --left === 0) {
						throw new Error("EBUSY");
					}
					return undefined;
				},
			});
			expect(await codeOfBuild(configOf(root, plugins))).toContain("First");
			write("Child.uf.tsx", EDITED);
			left = failingRead;
			const failures: Array<string> = [];
			// The parent's output asks for its child, which compares the files the parent reached.
			const asking: Plugin = {
				name: "asking",
				async buildStart() {
					await this.resolve("./Child.vue", join(root, "Parent0.uf.tsx.vue")).catch(
						(error: unknown) => failures.push(String(error instanceof Error ? error.cause : error)),
					);
				},
			};
			expect(await codeOfBuild(configOf(root, [plugins, asking]))).toContain("Second");
			expect(failures).toEqual([expect.stringContaining("EBUSY")]);
			remove();
		}
	});
});

describe("a watch build", () => {
	it("compares on each request, and sees an edit", async () => {
		const { root, write } = createParents(2);
		const first = Promise.withResolvers<void>();
		const second = Promise.withResolvers<void>();
		const report: Plugin = {
			name: "report",
			generateBundle(_options, bundle) {
				const code = codeIn({ output: Object.values(bundle) });
				(code.includes("Second") ? second : first).resolve();
			},
		};
		const requests = 20;
		const { reads, options } = countingChild();
		const config = configOf(root, [unframework(options), askingFor(root, requests), report]);
		const watcher = (await build({
			...config,
			build: { ...config.build, watch: {} },
		})) as Rolldown.RolldownWatcher;
		try {
			await first.promise;
			expect(reads.count).toBeGreaterThanOrEqual(requests);
			write("Child.uf.tsx", EDITED);
			await second.promise;
		} finally {
			await watcher.close();
		}
	});
});
