// The configuration (plan §8.1, ADR-0076): loading a file through Node's type stripping, checking
// its shape, and applying the defaults.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_TARGETS, resolveConfig } from "../src/index.ts";
import type { LoadedConfig } from "../src/index.ts";
import type * as Targets from "../src/targets.ts";

// No built-in target declares a schema yet, so these two lend React and Vue one each.
vi.mock("../src/targets.ts", async (original) => {
	const module = await original<typeof Targets>();
	const schema = (validate: (value: unknown) => unknown) => ({
		"~standard": { version: 1, vendor: "test", validate },
	});
	return {
		...module,
		builtinTargets: {
			...module.builtinTargets,
			react: {
				...module.builtinTargets.react,
				options: schema((value) =>
					(value as { compiler?: unknown }).compiler === true
						? { value: { compiler: true, normalized: true } }
						: {
								issues: [
									{ message: "Expected true", path: ["compiler"] },
									{ message: "Expected a list", path: [{ key: "a/b" }, 0] },
								],
							},
				),
			},
			vue: {
				...module.builtinTargets.vue,
				options: schema(() => {
					throw new Error("schema broke");
				}),
			},
		},
	};
});

const SEVEN = ["react", "vue", "svelte", "solid", "angular", "qwik", "astro"];
const ENTRY = new URL("../src/index.ts", import.meta.url).href;
const directories: Array<string> = [];

afterEach(() => {
	for (const directory of directories.splice(0)) {
		rmSync(directory, { recursive: true, force: true });
	}
});

/**
 * Runs `loadConfig` in Node itself: Vitest's module runner compiles what it imports, so only a
 * real `import()` meets the type stripping a project's config goes through.
 */
function load(
	files: Record<string, string>,
	file?: string,
): { root: string; result: LoadedConfig } {
	const root = mkdtempSync(join(tmpdir(), "uf-config-"));
	directories.push(root);
	for (const [name, text] of Object.entries(files)) {
		mkdirSync(dirname(join(root, name)), { recursive: true });
		writeFileSync(join(root, name), text);
	}
	const script = `import { loadConfig } from ${JSON.stringify(ENTRY)};
console.log(JSON.stringify(await loadConfig(...process.argv.slice(1))));`;
	const run = spawnSync(
		process.execPath,
		["--input-type=module", "-e", script, root, ...(file === undefined ? [] : [file])],
		{ encoding: "utf8" },
	);
	expect(run.stderr).not.toContain("ERR_MODULE_NOT_FOUND");
	return { root, result: JSON.parse(run.stdout) as LoadedConfig };
}

/** The only diagnostic of a config that fails to load. */
function failure(files: Record<string, string>, file?: string) {
	const { result } = load(files, file);
	expect(result.raw).toBeUndefined();
	expect(result.diagnostics).toHaveLength(1);
	expect(result.diagnostics[0]).toMatchObject({ code: "UF7001", severity: "error" });
	return result.diagnostics[0]!;
}

/** The codes and messages of a raw config's diagnostics. */
async function problems(raw: unknown): Promise<Array<[string, string]>> {
	const { config, diagnostics } = await resolveConfig(raw);
	expect(config).toBeUndefined();
	return diagnostics.map(({ code, message }) => [code, message]);
}

describe("loadConfig", { timeout: 30_000 }, () => {
	it("imports a TypeScript config through Node's type stripping", () => {
		const { root, result } = load({
			"unframework.config.ts": `const targets: string[] = ["vue"];
export default { targets } satisfies { targets: string[] };
`,
		});
		expect(result).toEqual({
			raw: { targets: ["vue"] },
			directory: root,
			file: "unframework.config.ts",
			diagnostics: [],
		});
	});

	it.each(["unframework.config.mts", "unframework.config.js", "unframework.config.mjs"])(
		"finds %s",
		(name) => {
			const { result } = load({ [name]: `export default { strict: true };\n` });
			expect(result.file).toBe(name);
			expect(result.raw).toEqual({ strict: true });
		},
	);

	it("takes the first file in the documented order", () => {
		const ts = `export default { outDir: "ts" };\n`;
		const mts = `export default { outDir: "mts" };\n`;
		const js = `export default { outDir: "js" };\n`;
		const mjs = `export default { outDir: "mjs" };\n`;
		const raw = (files: Record<string, string>) => load(files).result.raw;
		expect(
			raw({
				"unframework.config.mjs": mjs,
				"unframework.config.js": js,
				"unframework.config.mts": mts,
				"unframework.config.ts": ts,
			}),
		).toEqual({ outDir: "ts" });
		expect(raw({ "unframework.config.ts": ts, "unframework.config.mts": mts })).toEqual({
			outDir: "ts",
		});
		expect(raw({ "unframework.config.mts": mts, "unframework.config.js": js })).toEqual({
			outDir: "mts",
		});
		expect(raw({ "unframework.config.js": js, "unframework.config.mjs": mjs })).toEqual({
			outDir: "js",
		});
	});

	it.each([
		["unframework.config.js", `module.exports = { strict: true };\n`, { strict: true }],
		["unframework.config.js", `exports.a = 1;\n`, { a: 1 }],
		["unframework.config.js", `module.exports = [];\n`, []],
		["unframework.config.ts", `export default {};\n`, {}],
	])("keeps what %s exports: %j", (name, text, raw) => {
		const { result } = load({ [name]: text });
		expect(result.diagnostics).toEqual([]);
		expect(result.raw).toEqual(raw);
	});

	it("gives an empty config when the project has no file", () => {
		const { root, result } = load({ "other.ts": "export default {};\n" });
		expect(result).toEqual({ raw: {}, directory: root, diagnostics: [] });
	});

	it("loads a named file, whose directory is the config's", () => {
		const { root, result } = load(
			{ "config/custom.ts": `export default { srcDir: "components" };\n` },
			"config/custom.ts",
		);
		expect(result.raw).toEqual({ srcDir: "components" });
		expect(result.directory).toBe(join(root, "config"));
		expect(result.file).toBe(join("config", "custom.ts"));
	});

	describe("UF7001", () => {
		it("reports syntax type stripping cannot erase, and says why", () => {
			const { file, message } = failure({
				"unframework.config.ts": `enum Target { React }\nexport default { targets: [Target.React] };\n`,
			});
			expect(file).toBe("unframework.config.ts");
			expect(message).toContain("unframework.config.ts could not be loaded");
			expect(message).toContain("stripping its types");
			expect(message).toContain("such as an enum");
			expect(message).toMatch(/\. Node loads a TypeScript configuration/);
		});

		it("reports a named file that is missing", () => {
			const { file, message } = failure({}, "missing.config.ts");
			expect(file).toBe("missing.config.ts");
			expect(message).toContain("missing.config.ts could not be loaded");
		});

		it("reports a file that throws", () => {
			const { message } = failure({
				"unframework.config.js": `throw new Error("config exploded");\n`,
			});
			expect(message).toContain("config exploded");
			expect(message).not.toContain("stripping its types");
		});

		it.each([
			["it ends here.", /it ends here\.$/],
			["it ends a line.\n", /it ends a line\.$/],
			["it has no stop", /it has no stop\.$/],
			["", /it threw an error with no message\.$/],
		])("ends the sentence of the message %j once", (text, ending) => {
			const { message } = failure({
				"unframework.config.mjs": `throw new Error(${JSON.stringify(text)});\n`,
			});
			expect(message).toMatch(ending);
		});

		it("reports a file that throws something other than an error", () => {
			expect(failure({ "unframework.config.mjs": `throw null;\n` }).message).toContain("null");
		});

		it("reports a syntax error", () => {
			expect(failure({ "unframework.config.mjs": `export default {\n` }).code).toBe("UF7001");
		});

		it("reports a file that throws a value with no text", () => {
			const { message } = failure({
				"unframework.config.mjs": `throw Object.create(null);\n`,
			});
			expect(message).toContain("can't be read");
		});

		it("reports a thrown error whose message is no string", () => {
			const { message } = failure({
				"unframework.config.mjs": `const error = new Error("x");
error.message = Symbol("odd");
throw error;
`,
			});
			expect(message).toContain("Symbol(odd)");
		});

		it("reports a thrown error whose code can't be read", () => {
			const { message } = failure({
				"unframework.config.mjs": `const error = new Error("x");
Object.defineProperty(error, "code", {
  get() {
    throw new Error("code broke");
  },
});
throw error;
`,
			});
			expect(message).toContain("can't be read");
		});

		// With no ES module syntax left once its types are stripped, Node loads each of these as
		// CommonJS, and gives it a `default`.
		it.each([
			["unframework.config.ts", `const config: { strict: boolean } = { strict: true };\n`],
			[
				"unframework.config.ts",
				`import type { Config } from "./types.ts";\nconst config: Config = {};\n`,
			],
			["unframework.config.js", `const config = { strict: true };\n`],
			["unframework.config.js", `module.exports = {};\n`],
		])("reports %s with no default export: %j", (name, text) => {
			expect(failure({ [name]: text }).message).toContain("no default export");
		});

		it("reports a file with no default export", () => {
			const { message } = failure({ "unframework.config.mjs": `export const targets = [];\n` });
			expect(message).toContain("no default export");
		});
	});
});

describe("resolveConfig", () => {
	it("applies the defaults", async () => {
		const { config, diagnostics } = await resolveConfig({}, { directory: "/project" });
		expect(diagnostics).toEqual([]);
		expect(config).toEqual({
			targets: SEVEN,
			srcDir: resolve("/project", "src"),
			outDir: resolve("/project", "dist"),
			targetOptions: {},
			typeOracle: "syntactic",
			strict: false,
			liveFonts: [],
		});
	});

	it("resolves against the working directory without an origin", async () => {
		const { config } = await resolveConfig({});
		expect(config?.srcDir).toBe(resolve("src"));
	});

	it("keeps what the config sets, in its order, and treats undefined as absent", async () => {
		const { config, diagnostics } = await resolveConfig(
			{
				targets: ["vue", "react"],
				srcDir: "../components",
				outDir: "/elsewhere/out",
				typeOracle: "tsgo",
				strict: true,
				targetOptions: { react: undefined },
				package: undefined,
			},
			{ directory: "/project/config" },
		);
		expect(diagnostics).toEqual([]);
		expect(config).toEqual({
			targets: ["vue", "react"],
			srcDir: resolve("/project", "components"),
			outDir: resolve("/elsewhere/out"),
			targetOptions: {},
			typeOracle: "tsgo",
			strict: true,
			liveFonts: [],
		});
	});

	it("keeps the project's Vite config as the function that makes it", async () => {
		const vite = () => ({ plugins: [{ name: "engine" }] });
		const { config, diagnostics } = await resolveConfig({ vite });
		expect(diagnostics).toEqual([]);
		expect(config?.vite).toBe(vite);
	});

	it("keeps the font families a live capture may take, in their order", async () => {
		const { config, diagnostics } = await resolveConfig({
			liveFonts: ["Inkline Sans", "Inkline Mono"],
		});
		expect(diagnostics).toEqual([]);
		expect(config?.liveFonts).toEqual(["Inkline Sans", "Inkline Mono"]);
	});

	it("resolves package.resolveFrom against the config's directory", async () => {
		const one = await resolveConfig(
			{ package: { resolveFrom: "../tools", targets: ["vue"] } },
			{ directory: "/project/config" },
		);
		expect(one.config?.package).toEqual({
			targets: ["vue"],
			resolveFrom: resolve("/project", "tools"),
		});
		const each = await resolveConfig(
			{ package: { resolveFrom: { vue: "tools/vue", react: "/abs", svelte: undefined } } },
			{ directory: "/project" },
		);
		expect(each.config?.package).toEqual({
			resolveFrom: { vue: resolve("/project", "tools/vue"), react: resolve("/abs") },
		});
	});

	it("reads the preview's references, by URL with a final slash or by path, and its shells", async () => {
		const { config, diagnostics } = await resolveConfig(
			{
				preview: {
					references: {
						react: "https://react.example.com",
						vue: "../vue-preview",
						"solid-2": "http://localhost:8080/previews/solid/",
						angular: "/abs/angular",
					},
					shells: ["https://preview.example.com", "https://*.example.com", "http://127.0.0.1:4180"],
				},
			},
			{ directory: "/project" },
		);
		expect(diagnostics).toEqual([]);
		expect(config?.preview).toEqual({
			references: [
				{ name: "react", url: "https://react.example.com/" },
				{ name: "vue", directory: resolve("/vue-preview") },
				{ name: "solid-2", url: "http://localhost:8080/previews/solid/" },
				{ name: "angular", directory: resolve("/abs/angular") },
			],
			shells: ["https://preview.example.com", "https://*.example.com", "http://127.0.0.1:4180"],
		});
		const empty = await resolveConfig({ preview: {} });
		expect(empty.config?.preview).toEqual({ references: [], shells: [] });
	});

	it("reads how many targets the preview builds at once, and leaves the default out", async () => {
		const { config, diagnostics } = await resolveConfig({ preview: { concurrency: 2 } });
		expect(diagnostics).toEqual([]);
		expect(config?.preview).toEqual({ references: [], shells: [], concurrency: 2 });
	});

	it("names the origin's file in its diagnostics", async () => {
		const { diagnostics } = await resolveConfig({ strict: 1 }, { file: "config/custom.ts" });
		expect(diagnostics[0]?.file).toBe("config/custom.ts");
	});

	describe("UF7002", () => {
		it.each([
			[undefined, ""],
			[null, ""],
			[[], ""],
			[() => ({}), ""],
			[new Date(0), ""],
			[{ targets: "react" }, "/targets"],
			[{ targets: [] }, "/targets"],
			[{ targets: [1] }, "/targets/0"],
			[{ targets: ["react", "react"] }, "/targets/1"],
			[{ srcDir: 1 }, "/srcDir"],
			[{ srcDir: "" }, "/srcDir"],
			[{ srcDir: null }, "/srcDir"],
			[{ outDir: false }, "/outDir"],
			[{ targetOptions: [] }, "/targetOptions"],
			[{ typeOracle: "ts" }, "/typeOracle"],
			[{ typeOracle: "toString" }, "/typeOracle"],
			[{ strict: "yes" }, "/strict"],
			[{ strict: null }, "/strict"],
			[{ package: "x" }, "/package"],
			[{ package: { targets: "react" } }, "/package/targets"],
			[{ package: { targets: ["vue", "vue"] } }, "/package/targets/1"],
			[{ targets: ["react"], package: { targets: ["vue"] } }, "/package/targets/0"],
			[{ package: { resolveFrom: 1 } }, "/package/resolveFrom"],
			[{ package: { resolveFrom: "" } }, "/package/resolveFrom"],
			[{ package: { resolveFrom: [] } }, "/package/resolveFrom"],
			[{ package: { resolveFrom: { vue: 1 } } }, "/package/resolveFrom/vue"],
			[{ package: { extra: 1 } }, "/package/extra"],
			[{ preview: [] }, "/preview"],
			[{ preview: { reference: {} } }, "/preview/reference"],
			[{ preview: { references: ["../vue"] } }, "/preview/references"],
			[{ preview: { references: { "a/b": "../vue" } } }, "/preview/references/a~1b"],
			[{ preview: { references: { "..": "../vue" } } }, "/preview/references/.."],
			[{ preview: { references: { "-vue": "../vue" } } }, "/preview/references/-vue"],
			[{ preview: { references: { vue: "a", Vue: "b" } } }, "/preview/references/Vue"],
			[{ preview: { references: { vue: "" } } }, "/preview/references/vue"],
			[{ preview: { references: { vue: 1 } } }, "/preview/references/vue"],
			[{ preview: { references: { vue: "ftp://example.com/" } } }, "/preview/references/vue"],
			[{ preview: { references: { vue: "file:///vue" } } }, "/preview/references/vue"],
			[{ preview: { references: { vue: "https://" } } }, "/preview/references/vue"],
			[{ preview: { references: { vue: "https://a:b@example.com" } } }, "/preview/references/vue"],
			[{ preview: { references: { vue: "https://example.com/?a" } } }, "/preview/references/vue"],
			[{ preview: { references: { vue: "https://example.com/#a" } } }, "/preview/references/vue"],
			[{ preview: { concurrency: 0 } }, "/preview/concurrency"],
			[{ preview: { concurrency: 1.5 } }, "/preview/concurrency"],
			[{ preview: { concurrency: Number.NaN } }, "/preview/concurrency"],
			[{ preview: { concurrency: "2" } }, "/preview/concurrency"],
			[{ preview: { concurrency: null } }, "/preview/concurrency"],
			[{ preview: { shells: "https://example.com" } }, "/preview/shells"],
			[{ preview: { shells: ["*"] } }, "/preview/shells/0"],
			[{ preview: { shells: [1] } }, "/preview/shells/0"],
			[{ preview: { shells: ["https://*"] } }, "/preview/shells/0"],
			[{ preview: { shells: ["https://*.*.example.com"] } }, "/preview/shells/0"],
			[{ preview: { shells: ["https://a*.example.com"] } }, "/preview/shells/0"],
			[{ preview: { shells: ["https://example.com/"] } }, "/preview/shells/0"],
			[{ preview: { shells: ["https://Example.com"] } }, "/preview/shells/0"],
			[{ preview: { shells: ["https://example.com:443"] } }, "/preview/shells/0"],
			[{ preview: { shells: ["null"] } }, "/preview/shells/0"],
			[{ preview: { shells: ["https://a.example.com", "example.com"] } }, "/preview/shells/1"],
			[{ vite: {} }, "/vite"],
			[{ vite: [{ name: "engine" }] }, "/vite"],
			[{ vite: null }, "/vite"],
			// The fields ADR-0104 and ADR-0105 replaced before the first release.
			[{ vitePlugins: () => [] }, "/vitePlugins"],
			[{ declarations: [] }, "/declarations"],
			[{ liveFonts: "any" }, "/liveFonts"],
			[{ liveFonts: true }, "/liveFonts"],
			[{ liveFonts: [""] }, "/liveFonts/0"],
			[{ liveFonts: ["Inkline Sans", 1] }, "/liveFonts/1"],
			[{ liveFonts: ["  "] }, "/liveFonts/0"],
			[{ liveFonts: [" Inkline Sans"] }, "/liveFonts/0"],
			[{ liveFonts: ["Inkline Sans", "Inkline Mono "] }, "/liveFonts/1"],
		])("reports %j at its JSON pointer", async (raw, pointer) => {
			const reported = await problems(raw);
			expect(reported).toHaveLength(1);
			expect(reported[0]![0]).toBe("UF7002");
			expect(reported[0]![1]).toContain(`The configuration at ${JSON.stringify(pointer)} `);
		});

		it("reports a field that throws as it is read", async () => {
			const raw = {
				get targets(): never {
					throw new Error("getter broke");
				},
			};
			const reported = await problems(raw);
			expect(reported).toHaveLength(1);
			expect(reported[0]![0]).toBe("UF7002");
			expect(reported[0]![1]).toContain("getter broke");
		});

		it("reports a field that throws an error whose message is no string", async () => {
			const raw = {
				get targets(): never {
					const error = new Error("x");
					error.message = Symbol("odd") as unknown as string;
					throw error;
				},
			};
			const [[code, message] = []] = await problems(raw);
			expect(code).toBe("UF7002");
			expect(message).toContain("Symbol(odd)");
		});

		it("suggests the field a misspelt one means, and escapes its pointer", async () => {
			expect(await problems({ tragets: ["vue"] })).toEqual([
				[
					"UF7002",
					'The configuration at "/tragets" is not a field of the configuration. Did you mean `targets`?',
				],
			]);
			expect(await problems({ "a/b~c": 1 })).toEqual([
				["UF7002", 'The configuration at "/a~1b~0c" is not a field of the configuration.'],
			]);
		});

		it("reports every invalid field", async () => {
			const reported = await problems({ strict: 1, srcDir: 1, targets: ["reac"] });
			expect(reported.map(([code]) => code)).toEqual(["UF7003", "UF7002", "UF7002"]);
		});
	});

	describe("solid@2, the versioned selector (ADR-0102)", () => {
		it("selects solid2 for solid@2, and solid for solid and solid@1", async () => {
			const { config } = await resolveConfig({ targets: ["vue", "solid@2"] });
			expect(config?.targets).toEqual(["vue", "solid2"]);
			expect((await resolveConfig({ targets: ["solid"] })).config?.targets).toEqual(["solid"]);
			expect((await resolveConfig({ targets: ["solid@1"] })).config?.targets).toEqual(["solid"]);
			expect((await resolveConfig({ targets: ["solid@1", "solid@2"] })).config?.targets).toEqual([
				"solid",
				"solid2",
			]);
		});

		it("keeps the seven targets without solid@2 when none is given", async () => {
			const { config } = await resolveConfig({});
			expect(config?.targets).toEqual([
				"react",
				"vue",
				"svelte",
				"solid",
				"angular",
				"qwik",
				"astro",
			]);
			expect(config?.targets).toEqual([...DEFAULT_TARGETS]);
		});

		it("reports solid and solid@1 together as one target named twice, beside solid@2", async () => {
			expect(await problems({ targets: ["solid", "solid@1", "solid@2"] })).toEqual([
				["UF7002", 'The configuration at "/targets/1" repeats the target "solid" ("solid@1").'],
			]);
		});

		it("takes solid@2 in package.targets, by its id, and solid2 in resolveFrom", async () => {
			const { config } = await resolveConfig({
				targets: ["vue", "solid@2"],
				package: { targets: ["solid@2"], resolveFrom: { solid2: "toolchains/solid2" } },
			});
			expect(config?.package?.targets).toEqual(["solid2"]);
			expect(config?.package?.resolveFrom).toEqual({ solid2: resolve("toolchains/solid2") });
		});
	});

	describe("UF7003", () => {
		it("suggests the target a typo means", async () => {
			expect(await problems({ targets: ["vue", "reac"] })).toEqual([
				[
					"UF7003",
					'The configuration at "/targets/1" names the unknown target "reac". Did you mean `react`?',
				],
			]);
		});

		it("lists the targets when none is close", async () => {
			const [[code, message] = []] = await problems({ targets: ["flutter"] });
			expect(code).toBe("UF7003");
			expect(message).toContain(
				"The built-in targets are react, vue, svelte, solid, solid2, angular, qwik, astro, solid@2, solid@1.",
			);
		});

		it("names solid@2 for a major Solid has none of, solid@3", async () => {
			expect(await problems({ targets: ["solid@3"] })).toEqual([
				[
					"UF7003",
					'The configuration at "/targets/0" names the unknown target "solid@3". Did you mean `solid@2`?',
				],
			]);
		});

		it("does not take an inherited name for a target", async () => {
			const [[code] = []] = await problems({ targets: ["toString"] });
			expect(code).toBe("UF7003");
		});

		it.each([
			[{ package: { targets: ["sevlte"] } }, "/package/targets/0", "svelte"],
			[{ targetOptions: { sold: {} } }, "/targetOptions/sold", "solid"],
			[{ targetOptions: { constructor_: {} } }, "/targetOptions/constructor_", ""],
			[{ package: { resolveFrom: { qwk: "x" } } }, "/package/resolveFrom/qwk", "qwik"],
		])("reports the name in %j", async (raw, pointer, meant) => {
			const reported = await problems(raw);
			expect(reported).toHaveLength(1);
			expect(reported[0]![0]).toBe("UF7003");
			expect(reported[0]![1]).toContain(`at ${JSON.stringify(pointer)} `);
			if (meant) {
				expect(reported[0]![1]).toContain(`Did you mean \`${meant}\`?`);
			}
		});
	});

	describe("UF7004", () => {
		it("reports each issue the target's schema raises, with the option's path", async () => {
			expect(await problems({ targetOptions: { react: { compiler: 1 } } })).toEqual([
				[
					"UF7004",
					'The configuration at "/targetOptions/react/compiler" is not valid: Expected true',
				],
				[
					"UF7004",
					'The configuration at "/targetOptions/react/a~1b/0" is not valid: Expected a list',
				],
			]);
		});

		it("reports a schema that throws", async () => {
			const [[code, message] = []] = await problems({ targetOptions: { vue: {} } });
			expect(code).toBe("UF7004");
			expect(message).toContain('"/targetOptions/vue"');
			expect(message).toContain("schema broke");
		});

		it("keeps what the schema returns", async () => {
			const { config } = await resolveConfig({ targetOptions: { react: { compiler: true } } });
			expect(config?.targetOptions).toEqual({ react: { compiler: true, normalized: true } });
		});

		it("reports each option of a target that declares none", async () => {
			const { config, diagnostics } = await resolveConfig({
				targetOptions: { solid: { typo: 1, "a/b": 2 } },
			});
			expect(config).toBeUndefined();
			expect(diagnostics.map(({ code, message }) => [code, message])).toEqual([
				[
					"UF7004",
					'The configuration at "/targetOptions/solid/typo" is not valid: `solid` declares no options.',
				],
				[
					"UF7004",
					'The configuration at "/targetOptions/solid/a~1b" is not valid: `solid` declares no options.',
				],
			]);
		});

		it("reports a symbol key, which a list of names would pass over", async () => {
			expect(await problems({ targetOptions: { solid: { [Symbol("typo")]: 1 } } })).toEqual([
				[
					"UF7004",
					'The configuration at "/targetOptions/solid/Symbol(typo)" is not valid: `solid` declares no options.',
				],
			]);
		});

		it.each([[1], ["compiler"], [false], [null], [[]]])(
			"reports %j, which isn't an object of options, for a target that declares none",
			async (options) => {
				expect(await problems({ targetOptions: { solid: options } })).toEqual([
					[
						"UF7004",
						'The configuration at "/targetOptions/solid" is not valid: `solid` declares no options.',
					],
				]);
			},
		);

		it("takes an entry with no options for a target that declares none", async () => {
			const { config, diagnostics } = await resolveConfig({
				targetOptions: { solid: {}, svelte: undefined },
			});
			expect(diagnostics).toEqual([]);
			expect(config?.targetOptions).toEqual({});
		});
	});
});
