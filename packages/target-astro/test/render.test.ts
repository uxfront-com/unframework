import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import { createServer } from "vite";
import type { Plugin, ViteDevServer } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { astroBrowserRef } from "../src/toolchain/browser.ts";
import { toolchain } from "../src/toolchain/index.ts";
import { ASTRO_VIRTUAL_ID } from "../src/toolchain/protocol.ts";
import { closeAstroRenderServers, renderAstroComponent } from "../src/toolchain/render.ts";
import { compiledAstroSource } from "../src/toolchain/sources.ts";

const root = join(import.meta.dirname, "..", ".uf-tmp", `render-${process.pid}`);
const idOf = (name: string) => join(root, `${name}.uf.tsx.astro`);
const sheetOf = (name: string) => join(root, `${name}.uf.tsx.css`);

/** What a browser project does when it imports a component: the ref plugin's transform. */
function compileInBrowserProject(name: string, source: string): unknown {
	const plugin = astroBrowserRef();
	const transform = plugin.transform as {
		handler(this: unknown, code: string, id: string): { code: string };
	};
	const { code } = transform.handler.call(undefined, source, idOf(name));
	return JSON.parse(code.replace(/^export default /, "").replace(/;\n$/, ""));
}

describe("the ufAstroRender command", { timeout: 60_000 }, () => {
	beforeAll(() => mkdirSync(root, { recursive: true }));
	afterAll(async () => {
		await closeAstroRenderServers();
		rmSync(root, { recursive: true, force: true });
	});

	it("turns the browser module into a reference and records its source", () => {
		const source = '<p class="greeting">Hello, world!</p>\n';
		expect(compileInBrowserProject("Hello", source)).toEqual({
			__ufTarget: "astro",
			id: idOf("Hello"),
			name: "Hello",
		});
		expect(compiledAstroSource(idOf("Hello"))).toBe(source);
	});

	it("renders what the browser project compiled, with props, through Astro's pipeline", async () => {
		compileInBrowserProject(
			"Greeting",
			'---\nconst { name = "world" } = Astro.props;\n---\n\n<p class="greeting">Hello, {name}!</p>\n',
		);
		const result = await renderAstroComponent(root, {
			id: idOf("Greeting"),
			props: { name: "<Astro>" },
		});
		// No `data-astro-source-*`: the dev toolbar is off.
		expect(result).toEqual({ html: '<p class="greeting">Hello, &lt;Astro&gt;!</p>', console: [] });
	});

	it("puts the component's own styles first", async () => {
		compileInBrowserProject("Styled", "<p>styled</p>\n<style>p { padding: 8px; }</style>\n");
		const { html } = await renderAstroComponent(root, { id: idOf("Styled"), props: {} });
		expect(html).toMatch(
			/^<style>p\[data-astro-cid-(\w+)\] \{\s*padding: 8px;\s*\}\s*<\/style><p data-astro-cid-\1>styled<\/p>$/,
		);
	});

	it("returns the warnings and errors the render logged, and leaves the console as it was", async () => {
		compileInBrowserProject(
			"Noisy",
			'---\nconsole.warn("careful:", 1);\nconsole.error("broken", { at: "frontmatter" });\n---\n\n<p>noisy</p>\n',
		);
		const { warn, error } = console;
		const result = await renderAstroComponent(root, { id: idOf("Noisy"), props: {} });
		expect(result.console).toEqual([
			{ level: "warn", message: "careful: 1" },
			{ level: "error", message: "broken { at: 'frontmatter' }" },
		]);
		expect([console.warn, console.error]).toEqual([warn, error]);
	});

	it("captures only the render's own calls, not those other work makes meanwhile", async () => {
		let entered!: () => void;
		let release!: () => void;
		const started = new Promise<void>((resolve) => {
			entered = resolve;
		});
		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});
		Object.assign(globalThis, { __ufTestGate: { entered, gate } });
		compileInBrowserProject(
			"Gated",
			'---\nconst { entered, gate } = (globalThis as any).__ufTestGate;\nentered();\nawait gate;\nconsole.warn("inside");\n---\n\n<p>gated</p>\n',
		);
		const original = console.warn;
		const elsewhere: Array<Array<unknown>> = [];
		console.warn = (...args: Array<unknown>) => void elsewhere.push(args);
		try {
			const rendering = renderAstroComponent(root, { id: idOf("Gated"), props: {} });
			await started;
			console.warn("outside");
			release();
			expect((await rendering).console).toEqual([{ level: "warn", message: "inside" }]);
			expect(elsewhere).toEqual([["outside"]]);
		} finally {
			console.warn = original;
			Reflect.deleteProperty(globalThis, "__ufTestGate");
		}
	});

	it("renders the new source after the browser project recompiles", async () => {
		compileInBrowserProject("Live", "<p>v1</p>\n");
		expect((await renderAstroComponent(root, { id: idOf("Live"), props: {} })).html).toBe(
			"<p>v1</p>",
		);
		compileInBrowserProject("Live", "<p>v2</p>\n");
		expect((await renderAstroComponent(root, { id: idOf("Live"), props: {} })).html).toBe(
			"<p>v2</p>",
		);
	});

	it("rejects with the component's error when the render throws", async () => {
		compileInBrowserProject("Throws", '---\nthrow new Error("boom");\n---\n\n<p>never</p>\n');
		await expect(renderAstroComponent(root, { id: idOf("Throws"), props: {} })).rejects.toThrow(
			"boom",
		);
	});

	// ADR-0057: the browser imports only the component a spec mounts; its children are resolved
	// and compiled by the browser project's pipeline when the render server meets their import.
	describe("a component that imports a child", () => {
		const parent = (name: string, child = "Field") =>
			`---\nimport ${child} from "./${child}.astro";\n---\n\n<form aria-label="${name}"><${child} label="Name" /></form>\n`;
		const field = '---\nconst { label } = Astro.props;\n---\n\n<p class="field">{label}</p>\n';

		it("renders the child the browser project resolves and compiles on request", async () => {
			compileInBrowserProject("Form", parent("Form"));
			const asked: Array<string> = [];
			const children = {
				resolve: (specifier: string, importer: string) => {
					asked.push(`resolve ${specifier} from ${importer}`);
					return Promise.resolve(specifier === "./Field.astro" ? idOf("Field") : undefined);
				},
				load: (id: string) => {
					asked.push(`load ${id}`);
					compileInBrowserProject("Field", field);
					return Promise.resolve();
				},
				sheet: () => Promise.reject(new Error("no sheet")),
				composable: () => Promise.reject(new Error("no composables")),
				helper: () => Promise.reject(new Error("no helper")),
			};
			const result = await renderAstroComponent(root, { id: idOf("Form"), props: {} }, children);
			expect(result).toEqual({
				html: '<form aria-label="Form"><p class="field">Name</p></form>',
				console: [],
			});
			expect(asked).toEqual([
				`resolve ./Field.astro from ${idOf("Form")}`,
				`load ${idOf("Field")}`,
			]);
		});

		it("renders a child the browser project compiled again", async () => {
			compileInBrowserProject("Form", parent("Again"));
			compileInBrowserProject("Field", field.replace("field", "changed"));
			const children = {
				resolve: () => Promise.resolve(idOf("Field")),
				load: () => Promise.reject(new Error("already compiled")),
				sheet: () => Promise.reject(new Error("no sheet")),
				composable: () => Promise.reject(new Error("no composables")),
				helper: () => Promise.reject(new Error("no helper")),
			};
			const { html } = await renderAstroComponent(root, { id: idOf("Form"), props: {} }, children);
			expect(html).toBe('<form aria-label="Again"><p class="changed">Name</p></form>');
		});

		// ADR-0063: `?container` leaves out the sheets a frontmatter imports, so the render puts
		// them first, as the browser project serves them on each render.
		it("puts the sheets the component and its children import first, a child's before", async () => {
			const sheets = new Map([
				[sheetOf("Card"), ".card[data-uf-1] { padding: 8px }"],
				[sheetOf("Badge"), ".badge[data-uf-2] { color: red }"],
			]);
			compileInBrowserProject(
				"Card",
				'---\nimport Badge from "./Badge.astro";\nimport "./Card.uf.tsx.css";\n---\n\n<section class="card"><Badge /></section>\n',
			);
			const children = {
				resolve: (specifier: string) =>
					Promise.resolve(
						specifier === "./Badge.astro"
							? idOf("Badge")
							: specifier === "./Card.uf.tsx.css"
								? sheetOf("Card")
								: specifier === "./Badge.uf.tsx.css"
									? sheetOf("Badge")
									: undefined,
					),
				load: () => {
					compileInBrowserProject(
						"Badge",
						'---\nimport "./Badge.uf.tsx.css";\n---\n\n<b class="badge">New</b>\n',
					);
					return Promise.resolve();
				},
				sheet: (id: string) => Promise.resolve(sheets.get(id)!),
				composable: () => Promise.reject(new Error("no composables")),
				helper: () => Promise.reject(new Error("no helper")),
			};
			const render = () => renderAstroComponent(root, { id: idOf("Card"), props: {} }, children);
			expect((await render()).html).toBe(
				'<style>.badge[data-uf-2] { color: red }</style><style>.card[data-uf-1] { padding: 8px }</style><section class="card"><b class="badge">New</b></section>',
			);
			sheets.set(sheetOf("Card"), ".card[data-uf-1] { padding: 4px }");
			expect((await render()).html).toBe(
				'<style>.badge[data-uf-2] { color: red }</style><style>.card[data-uf-1] { padding: 4px }</style><section class="card"><b class="badge">New</b></section>',
			);
		});

		// ADR-0069: a module of composables is a plain TypeScript module, which the browser
		// project compiles from its `.uf.ts` file, and the render serves as it does, on each render.
		it("renders a component that calls a composable the browser project compiles", async () => {
			const composableId = join(root, "useToggle.uf.ts");
			let composable =
				"export function useToggle(initial: boolean) {\n  const on = initial;\n  return { on };\n}\n";
			compileInBrowserProject(
				"Disclosure",
				'---\nimport { useToggle } from "./useToggle";\n\nconst { on } = useToggle(false);\n---\n\n<p>{on ? "open" : "closed"}</p>\n',
			);
			const asked: Array<string> = [];
			const children = {
				resolve: (specifier: string) =>
					Promise.resolve(specifier === "./useToggle" ? composableId : undefined),
				load: () => Promise.reject(new Error("no child")),
				sheet: () => Promise.reject(new Error("no sheet")),
				composable: (id: string) => {
					asked.push(id);
					return Promise.resolve(composable);
				},
				helper: () => Promise.reject(new Error("no helper")),
			};
			const render = () =>
				renderAstroComponent(root, { id: idOf("Disclosure"), props: {} }, children);
			expect(await render()).toEqual({ html: "<p>closed</p>", console: [] });
			expect(asked).toEqual([composableId]);
			composable = composable.replace("const on = initial;", "const on = !initial;");
			expect((await render()).html).toBe("<p>open</p>");
		});

		// ADR-0121: a shared helper module is a plain TypeScript module in `_unframework/`, which the
		// browser project's compile emitted, and the render serves as it does, on each render.
		it("renders a component that imports a shared helper module", async () => {
			const helperId = join(root, "_unframework", "astro", "scopeAttributes.ts");
			let helper =
				'export function scopeAttributes(props: object): Record<string, ""> {\n  return Object.fromEntries(Object.keys(props).filter((name) => name.startsWith("data-uf-")).map((name) => [name, ""]));\n}\n';
			compileInBrowserProject(
				"Scoped",
				'---\nimport { scopeAttributes } from "./_unframework/scopeAttributes";\n---\n\n<p {...scopeAttributes(Astro.props)}>scoped</p>\n',
			);
			const asked: Array<string> = [];
			const children = {
				resolve: (specifier: string) =>
					Promise.resolve(specifier === "./_unframework/scopeAttributes" ? helperId : undefined),
				load: () => Promise.reject(new Error("no child")),
				sheet: () => Promise.reject(new Error("no sheet")),
				composable: () => Promise.reject(new Error("no composables")),
				helper: (id: string) => {
					asked.push(id);
					return Promise.resolve(helper);
				},
			};
			const render = () =>
				renderAstroComponent(
					root,
					{ id: idOf("Scoped"), props: { "data-uf-1": "", title: "x" } },
					children,
				);
			expect(await render()).toEqual({ html: "<p data-uf-1>scoped</p>", console: [] });
			expect(asked).toEqual([helperId]);
			helper = helper.replace('name.startsWith("data-uf-")', 'name === "title"');
			expect((await render()).html).toBe("<p title>scoped</p>");
		});

		// A real Vite client environment, as Vitest's browser project has: a stubbed plugin
		// container would skip Vite's own checks, such as import analysis's module-graph entry.
		describe("through a browser project's real Vite server", () => {
			/** The guard's failing module, as the unplugin's post plugin writes it. */
			const failing = 'throw new Error("[uf guard] Answer differs");\nexport default undefined;\n';
			let vite: ViteDevServer | undefined;
			const sources = new Map<string, string>();
			const guarded = new Set<string>();

			beforeAll(async () => {
				// A stand-in for the unframework plugin: it serves each virtual id's Astro source,
				// resolves a parent's import of `./<Name>.astro`, and fails what the guard fails.
				const unframework: Plugin = {
					name: "unframework",
					resolveId: (id, importer) => {
						if (ASTRO_VIRTUAL_ID.test(id)) {
							return id;
						}
						const name = /^\.\/(\w+)\.astro$/.exec(id)?.[1];
						return name && importer && ASTRO_VIRTUAL_ID.test(importer) ? idOf(name) : null;
					},
					load: (id) => sources.get(id) ?? null,
				};
				const guard: Plugin = {
					name: "unframework:guard",
					enforce: "post",
					transform: (_code, id) => (guarded.has(id) ? { code: failing, map: null } : null),
				};
				vite = await createServer({
					root,
					configFile: false,
					logLevel: "silent",
					cacheDir: join(root, "node_modules", ".vite", "browser"),
					plugins: [unframework, astroBrowserRef(), guard],
					optimizeDeps: { noDiscovery: true },
					server: { middlewareMode: true, hmr: false, ws: false, watch: null },
				});
			});
			afterAll(() => vite?.close());

			const render = (id: string) =>
				(
					toolchain.browserCommands!({ toolchainDir: root, root }).ufAstroRender as (
						context: unknown,
						request: { id: string; props: Record<string, unknown> },
					) => Promise<{ html: string }>
				)({ project: { browser: { vite } } }, { id, props: {} });

			it("resolves and compiles the child there", async () => {
				compileInBrowserProject("Survey", parent("Survey", "Answer"));
				sources.set(idOf("Answer"), field.replace("field", "answer"));
				expect((await render(idOf("Survey"))).html).toBe(
					'<form aria-label="Survey"><p class="answer">Name</p></form>',
				);
				expect(compiledAstroSource(idOf("Answer"))).toBe(sources.get(idOf("Answer")));
			});

			it("fails with the golden guard's message when the guard fails the child", async () => {
				compileInBrowserProject("Quiz", parent("Quiz", "Guarded"));
				sources.set(idOf("Guarded"), field);
				guarded.add(idOf("Guarded"));
				await expect(render(idOf("Quiz"))).rejects.toThrow("[uf guard] Answer differs");
			});
		});

		it("fails when nothing resolves the child", async () => {
			compileInBrowserProject("Lonely", parent("Lonely"));
			await expect(renderAstroComponent(root, { id: idOf("Lonely"), props: {} })).rejects.toThrow(
				/Field\.astro/,
			);
		});
	});

	it("rejects with Astro's compile error", async () => {
		compileInBrowserProject("Broken", "<div><p>Hello</span></div>\n");
		await expect(renderAstroComponent(root, { id: idOf("Broken"), props: {} })).rejects.toThrow(
			"Closing tag '</span>' has no matching opening tag.",
		);
	});

	it("rejects a component no browser project compiled", async () => {
		await expect(renderAstroComponent(root, { id: idOf("Unknown"), props: {} })).rejects.toThrow(
			"was never compiled by a browser project",
		);
	});

	it("rejects an id that is not an Astro output", async () => {
		await expect(
			renderAstroComponent(root, { id: join(root, "Hello.uf.tsx"), props: {} }),
		).rejects.toThrow("is not an Astro output id");
		await expect(
			renderAstroComponent(root, { id: `${idOf("Hello")}?container`, props: {} }),
		).rejects.toThrow("is not an Astro output id");
	});

	// ADR-0064: a styling engine's sheet comes from a plugin of the render server's own.
	describe("a component that imports a styling engine's sheet", () => {
		const engineId = "\0virtual:engine.css";
		/** A module that invalidates the sheet as it loads, as an engine that finds a new class does. */
		const lateId = "\0virtual:late";

		/** A project whose engine's sheet says how many times it was loaded. */
		function project(name: string, immutable?: boolean) {
			const directory = join(root, name);
			mkdirSync(directory, { recursive: true });
			let loads = 0;
			let server: ViteDevServer | undefined;
			const invalidate = () => {
				const graph = server!.environments.ssr.moduleGraph;
				graph.invalidateModule(graph.getModuleById(engineId)!);
			};
			const engine: Plugin = {
				name: "engine",
				enforce: "pre",
				configureServer: (created) => void (server = created),
				resolveId: (id) => (/^virtual:(?:engine\.css|late)$/.test(id) ? `\0${id}` : null),
				load(id) {
					if (id === lateId) {
						invalidate();
						return "export {};";
					}
					return id === engineId ? `.e { order: ${++loads} }` : null;
				},
				// Even a transform that runs first stays out of the render: it holds what `load` gave.
				transform: {
					order: "pre",
					handler: (code, id) => (id === engineId ? `${code} .transformed {}` : null),
				},
			};
			const command = toolchain.browserCommands!({
				toolchainDir: directory,
				root: directory,
				plugins: () => Promise.resolve([engine]),
				...(immutable === undefined ? {} : { immutable }),
			}).ufAstroRender as (
				context: unknown,
				request: { id: string; props: Record<string, unknown> },
			) => Promise<{ html: string }>;
			return {
				loads: () => loads,
				render: async (component: string, imports = ["virtual:engine.css"]) => {
					compileInBrowserProject(
						`${name}/${component}`,
						`---\n${imports.map((id) => `import "${id}";`).join("\n")}\n---\n\n<p>${component}</p>\n`,
					);
					return (await command({}, { id: idOf(`${name}/${component}`), props: {} })).html;
				},
				invalidate,
			};
		}

		it("loads it once for every render of an immutable project, until it's invalidated", async () => {
			const { render, loads, invalidate } = project("immutable", true);
			expect(await render("One")).toBe("<style>.e { order: 1 }</style><p>One</p>");
			expect(await render("Two")).toBe("<style>.e { order: 1 }</style><p>Two</p>");
			expect(loads()).toBe(1);
			invalidate();
			expect(await render("Three")).toBe("<style>.e { order: 2 }</style><p>Three</p>");
		});

		it("loads it again when a module the same render imports after it invalidates it", async () => {
			const { render } = project("late", true);
			expect(await render("One", ["virtual:engine.css", "virtual:late"])).toBe(
				"<style>.e { order: 2 }</style><p>One</p>",
			);
		});

		it("loads it again on each render otherwise", async () => {
			const { render, loads } = project("live");
			await render("One");
			const before = loads();
			await render("Two");
			expect(loads()).toBeGreaterThan(before);
		});
	});

	it("is the toolchain's browser command, rendering in the project root", async () => {
		compileInBrowserProject("Command", "<p>from the command</p>\n");
		const commands = toolchain.browserCommands!({ toolchainDir: root, root });
		const render = commands.ufAstroRender as (
			context: unknown,
			request: { id: string; props: Record<string, unknown> },
		) => Promise<unknown>;
		await expect(render({}, { id: idOf("Command"), props: {} })).resolves.toEqual({
			html: "<p>from the command</p>",
			console: [],
		});
	});
});
