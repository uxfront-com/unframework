// Real ngtsc AOT for virtual modules. Analog compiles only the files of its tsconfig program on
// disk, and an Angular module from the unframework plugin exists only through `load`, so this
// plugin compiles it with `NgtscProgram` over an in-memory host, before Analog sees it. Analog
// then finds no decorators left and passes the module through (the Angular+Qwik ADR). A child
// that a module imports is a virtual module too, so it is resolved and loaded first (ADR-0053).
// So is a shared helper module in `_unframework/` (ADR-0121): the plugin holds its text once the
// compile that emitted it has run, a module's compile reads it, and it is compiled on its own.
// The compile itself runs in a worker (ngtsc-worker): Vitest serves every project's transforms
// from one main thread, and a compile there would stall all of them while it runs. The workers
// are a small pool, so the compiles that several test files ask for at once run at once
// (ADR-0093). The pool compiles each module once per process: the ssr, browser and hydrate
// projects' plugins ask for the same module, and get the first compile's outcome (ADR-0166).
import { createHash } from "node:crypto";
import { availableParallelism } from "node:os";
import { dirname, extname, resolve } from "node:path";
import { Worker } from "node:worker_threads";

import type { Plugin } from "vite";

import type { AngularCompiler } from "./tools.ts";

/**
 * The Angular id scheme of the unframework plugin, not on disk: `<abs>/X.uf.tsx.ts` for a file's
 * main component, `<abs>/X.uf.tsx.<output file>` for any other (`Card.uf.tsx.card-icon.ts`,
 * ADR-0053), and `<abs>/X.uf.ts.ts` for a module of composables, which a component's program
 * reads to check its template against the composable's types (ADR-0069).
 */
const VIRTUAL_ID = /\.uf\.tsx?(?:\.[^/?]+)?\.ts$/;
/**
 * A shared helper module's id (ADR-0121), `<helper root>/_unframework/angular/ScopeAttributes.ts`,
 * which the unframework plugin serves too, or the path an output imports it by,
 * `<helper root>/_unframework/ScopeAttributes.ts`, whose text `getCompiled` gives as well. A helper
 * module imports its siblings (`./looseToNumber`) beside its id. It is one of ours only while
 * `getCompiled` gives its text: a project file at the path is the project's.
 */
const HELPER_ID = /\/_unframework\/(?:[^/?]+\/)?[^/?]+\.ts$/;
/**
 * A relative import or re-export in generated code, of a child's output (`./field`, ADR-0053)
 * or of a file on disk: `import … from "./x"`, `export … from "./x"` or `import "./x"`. Its
 * specifier is the first group.
 */
const RELATIVE_IMPORT =
	/^\s*(?:(?:import|export)\b[^"';]*?\bfrom\s*|import\s*)["'](\.\.?\/[^"']+)["']/gm;
/**
 * A component's scoped sheet in generated code, `styleUrl: "./Card.uf.tsx.css"` (ADR-0063): its
 * specifier is the first group.
 */
const STYLE_URL = /\bstyleUrl:\s*["'](\.\/[^"']+\.uf\.tsx\.css)["']/g;
/** An import of another component in generated code: `./Child.uf.tsx`. */
export const COMPONENT_IMPORT: RegExp = /^\.\.?\/.*\.uf\.tsx$/;

/** What the unframework plugin exposes for reading the code it compiled. */
export interface UnframeworkApi {
	getCompiled(id: string): string | undefined;
	getSheet(file: string): string | undefined;
}

/** One compile, as the worker receives it. */
export interface CompileRequest {
	/**
	 * The plugin it comes from: each plugin's compiles reuse its own previous program. It is not
	 * part of what a compile's outcome depends on, since every plugin compiles with one set of
	 * options.
	 */
	plugin: number;
	id: string;
	/**
	 * The module's source and the generated source of each virtual module it imports, directly or
	 * not, by id, and the scoped sheet each of them names as its `styleUrl`, by its path: the
	 * worker cannot ask the unframework plugin.
	 */
	sources: Array<[id: string, source: string]>;
	/** The virtual module each relative import among them resolved to, by `childKey`. */
	children: Array<[key: string, id: string]>;
	/** The ambient declarations the program reads beside the module, from the disk (ADR-0064). */
	declarations: Array<string>;
}

/** What a worker receives: a compile, or a plugin whose program it can drop. */
export type WorkerRequest = (CompileRequest & { request: number }) | { release: number };

/** The outcome of one compile: JavaScript and its source map, or what stopped it. */
export interface Compiled {
	code?: string;
	map?: string;
	/** The errors as ngc prints them, and their codes: none when it compiled. */
	errors: string;
	codes: Array<string>;
	warnings: string;
	/** The module's export names, for a module that has to stand in for a rejected one. */
	exports: Array<string>;
}

/** What a worker replies to a compile: its outcome, or what it threw. */
export type WorkerReply = { request: number } & ({ compiled: Compiled } | { failure: unknown });

/**
 * Compiles `<abs>/X.uf.tsx.ts` and `<abs>/X.uf.ts.ts` ids with Angular's AOT compiler under the
 * strict options L3 checks with, failing the module on any error (template type errors included)
 * and passing warnings to Vite. Compiles run in a pool of workers (`compilePool`), as many at once
 * as it has workers, and each worker's compiles for a plugin reuse its previous program, so each
 * worker analyses the libraries once. A module that another plugin on the same compiler already
 * compiled, from the same sources, gets that compile's outcome. `declarations` are the ambient declarations each program
 * reads beside the module (`ToolchainContext.declarations`).
 */
export function ngtscVirtual(
	compiler: AngularCompiler,
	declarations: ReadonlyArray<string> = [],
): Plugin {
	const pluginId = nextPlugin++;
	let api: UnframeworkApi | undefined;
	/** The virtual module each relative import of a virtual module resolved to, by importer. */
	const children = new Map<string, string>();

	/** The shared helper module a path names, without its extension, while the plugin serves it. */
	function helperModule(path: string): string | undefined {
		const id = `${path}.ts`;
		return HELPER_ID.test(id) && api!.getCompiled(id) !== undefined ? id : undefined;
	}

	function compile(id: string, code: string): Promise<Compiled> {
		const sources = new Map([[id, code]]);
		const sheets = new Map<string, string>();
		const resolved = new Map<string, string>();
		// A Map iterates over the entries added while it iterates: each child's imports in turn.
		for (const [file, text] of sources) {
			// The sheet is in no file on disk, and ngtsc reads a `styleUrl` through its host.
			for (const [, specifier = ""] of text.matchAll(STYLE_URL)) {
				const path = resolve(dirname(file), specifier);
				const sheet = api!.getSheet(path.slice(0, -".css".length));
				if (sheet !== undefined) {
					sheets.set(path, sheet);
				}
			}
			for (const [, specifier = ""] of text.matchAll(RELATIVE_IMPORT)) {
				const key = childKey(file, specifier);
				const child = COMPONENT_IMPORT.test(specifier)
					? `${resolve(dirname(file), specifier)}.ts`
					: (children.get(key) ?? helperModule(resolve(dirname(file), specifier)));
				if (!child) {
					continue;
				}
				if (!COMPONENT_IMPORT.test(specifier)) {
					resolved.set(key, child);
				}
				const source = sources.has(child) ? undefined : api!.getCompiled(child);
				if (source !== undefined) {
					sources.set(child, source);
				}
			}
		}
		return compilePoolOf(compiler).compile({
			plugin: pluginId,
			id,
			sources: [...sources, ...sheets],
			children: [...resolved],
			declarations: [...declarations],
		});
	}

	const result: Plugin = {
		name: "unframework:angular-ngtsc",
		enforce: "pre",
		configResolved(config) {
			const plugin = config.plugins.find((candidate) => candidate.name === "unframework");
			const candidate = (plugin as { api?: Partial<UnframeworkApi> } | undefined)?.api;
			if (
				typeof candidate?.getCompiled !== "function" ||
				typeof candidate.getSheet !== "function"
			) {
				throw new Error(
					"The Angular toolchain compiles the unframework plugin's output, but this Vite config " +
						'has no plugin named "unframework" exposing api.getCompiled(id) and api.getSheet(file). Add ' +
						"@unframework.dev/unplugin/vite before the Angular toolchain's plugins.",
				);
			}
			api = candidate as UnframeworkApi;
		},
		transform: {
			// A shared helper module is compiled ahead of time too, so its `@Directive` or `@Pipe`
			// reaches the browser as a definition, never as a JIT decorator (ADR-0121).
			filter: { id: /(?:\.uf\.tsx?(?:\.[^/?]+)?|\/_unframework\/(?:[^/?]+\/)?[^/?]+)\.ts(?:\?|$)/ },
			async handler(code, rawId) {
				const id = rawId.split("?")[0]!;
				if (HELPER_ID.test(id) && api!.getCompiled(id) === undefined) {
					return null;
				}
				// ngtsc reads a child's source from the unframework plugin, which has it only once Vite
				// has loaded the child (ADR-0027's negative): resolve each relative import with Vite
				// and load the virtual modules it names before this module compiles (ADR-0053). A child
				// whose source the plugin holds is loaded, or being loaded, already: that also ends a
				// cycle of imports.
				const client =
					this.environment.mode === "dev" && this.environment.config.consumer === "client";
				for (const [, fileName = ""] of code.matchAll(RELATIVE_IMPORT)) {
					if (COMPONENT_IMPORT.test(fileName)) {
						continue;
					}
					const resolved = await this.resolve(fileName, id);
					const child = resolved?.id.split("?")[0];
					if (!resolved || !child || !VIRTUAL_ID.test(child)) {
						continue;
					}
					children.set(childKey(id, fileName), child);
					if (api!.getCompiled(child) !== undefined) {
						continue;
					}
					try {
						await this.load({ id: resolved.id });
					} catch (error) {
						// A child that cannot load fails its parent with the child's reason (the golden
						// guard's, say), which a page would otherwise get only as a failed fetch.
						const reason = error instanceof Error ? error.message : String(error);
						const message = `${id} imports ${fileName}, which failed to load:\n${reason}`;
						if (!client) {
							this.error(message);
						}
						this.environment.logger.error(message);
						return { code: failingModule(message, exportedNames(code)), map: null };
					}
				}
				// Compiles need no order among themselves: the sources one reads are collected here,
				// after the loop above has loaded every child it imports, so the unframework plugin
				// holds them, and the worker reads nothing else of the plugin. Two transforms that
				// compile at once go to two workers, or wait in one, each with its own outcome.
				const compiled = await compile(id, code);
				if (compiled.warnings) {
					this.warn(compiled.warnings);
				}
				if (compiled.codes.length) {
					const message = `ngtsc rejected ${id} (${compiled.codes.join(", ")}):\n${compiled.errors}`;
					// A page gets a module that failed to transform only as "Failed to fetch dynamically
					// imported module", without the reason. Served to a browser, the module throws the
					// reason instead, so it reaches the test report; the server log keeps it too.
					if (client) {
						this.environment.logger.error(message);
						return { code: failingModule(message, compiled.exports), map: null };
					}
					this.error(message);
				}
				if (compiled.code === undefined) {
					this.error(`ngtsc emitted no JavaScript for ${id}`);
				}
				return { code: compiled.code, map: compiled.map ?? null };
			},
		},
	};
	// The workers keep each plugin's previous program: a plugin that is gone needs it no more.
	released.register(result, () => pools.get(compiler)?.release(pluginId));
	return result;
}

/**
 * The URL of the compile worker beside the module at `moduleUrl`, with the module's own
 * extension: the source worker from `src`, and the built one from `dist`.
 */
export function workerUrl(moduleUrl: string): URL {
	return new URL(`./ngtsc-worker${extname(new URL(moduleUrl).pathname)}`, moduleUrl);
}

/** A thread the pool compiles on: a `Worker` running ngtsc-worker, or a stand-in in tests. */
export interface CompileThread {
	postMessage(message: WorkerRequest): void;
	on(event: "message", listener: (reply: WorkerReply) => void): unknown;
	on(event: "error", listener: (error: Error) => void): unknown;
	on(event: "exit", listener: (code: number) => void): unknown;
	ref(): unknown;
	unref(): unknown;
}

/** Workers that compile for every plugin on one compiler. */
export interface CompilePool {
	compile(request: CompileRequest): Promise<Compiled>;
	/** Tells every worker started so far that `plugin` is gone, so it drops its program. */
	release(plugin: number): void;
	/** How many workers are alive. */
	readonly threads: number;
}

/**
 * How many workers a pool may start: one, or two on a machine with four cores or more. Vitest's
 * own workers render and test while ngtsc compiles, and each compile worker holds about 400 MB,
 * a TypeScript program with Angular's declarations for each plugin. On the ssr run, three or
 * four workers took the peak memory past 1.5 times that of a single worker, and saved no time
 * that a loaded machine's measurements could tell apart from two's (ADR-0093).
 */
export function poolSize(parallelism: number = availableParallelism()): number {
	return Math.min(2, Math.max(1, Math.floor(parallelism / 2)));
}

/**
 * A pool of at most `size` threads, each started by `start` only when every thread alive is
 * busy. A compile goes to an idle thread, the one started first, so a light load keeps reusing
 * one program, or else to a new thread, or else to the thread with the fewest compiles waiting.
 * Each thread compiles one request at a time, in the order it gets them. A thread holds the
 * process open only while a compile waits on it. A thread that dies fails only the compiles it
 * holds, or exits, and the next compile starts another in its place.
 *
 * A request whose content, all but its plugin, matches an earlier one gets the earlier one's
 * outcome, or waits for it, and reaches no thread (ADR-0166). The key is the text the worker
 * compiles, so a module whose source changed compiles again. An outcome lives as long as the pool,
 * one process: a compile that failed or whose thread died is not kept.
 */
export function compilePool(start: () => CompileThread, size: number): CompilePool {
	if (!Number.isInteger(size) || size < 1) {
		throw new Error(`A compile pool needs at least one thread, not ${size}.`);
	}
	interface Slot {
		thread: CompileThread;
		pending: Map<number, { resolve(compiled: Compiled): void; reject(e: unknown): void }>;
	}
	const slots: Array<Slot> = [];
	let nextRequest = 0;
	const outcomes = new Map<string, Promise<Compiled>>();

	function open(): Slot {
		const thread = start();
		thread.unref();
		const slot: Slot = { thread, pending: new Map() };
		thread.on("message", (reply: WorkerReply) => {
			const waiting = slot.pending.get(reply.request);
			if (!waiting) {
				return;
			}
			slot.pending.delete(reply.request);
			if (!slot.pending.size) {
				thread.unref();
			}
			if ("failure" in reply) {
				waiting.reject(reply.failure);
			} else {
				waiting.resolve(reply.compiled);
			}
		});
		const end = (error: unknown) => {
			const index = slots.indexOf(slot);
			if (index !== -1) {
				slots.splice(index, 1);
			}
			for (const waiting of slot.pending.values()) {
				waiting.reject(error);
			}
			slot.pending.clear();
		};
		thread.on("error", end);
		// A thread that exits without an error would otherwise leave its compiles waiting forever.
		thread.on("exit", (code) => end(new Error(`An ngtsc worker exited with code ${code}.`)));
		slots.push(slot);
		return slot;
	}

	function pick(): Slot {
		const idle = slots.find((slot) => !slot.pending.size);
		if (idle) {
			return idle;
		}
		if (slots.length < size) {
			return open();
		}
		return slots.reduce((least, slot) => (slot.pending.size < least.pending.size ? slot : least));
	}

	function send(request: CompileRequest): Promise<Compiled> {
		const slot = pick();
		const number = nextRequest++;
		if (!slot.pending.size) {
			slot.thread.ref();
		}
		return new Promise((fulfil, reject) => {
			slot.pending.set(number, { resolve: fulfil, reject });
			slot.thread.postMessage({ ...request, request: number } satisfies WorkerRequest);
		});
	}

	return {
		compile(request) {
			const key = contentKey(request);
			const kept = outcomes.get(key);
			if (kept) {
				return kept;
			}
			const outcome = send(request);
			outcomes.set(key, outcome);
			outcome.catch(() => outcomes.delete(key));
			return outcome;
		},
		release(plugin) {
			for (const { thread } of slots) {
				thread.postMessage({ release: plugin } satisfies WorkerRequest);
			}
		},
		get threads() {
			return slots.length;
		},
	};
}

/** What a compile's outcome depends on: everything in `request` but the plugin that sent it. */
function contentKey({ id, sources, children, declarations }: CompileRequest): string {
	return createHash("sha256")
		.update(JSON.stringify([id, sources, children, declarations]))
		.digest("base64");
}

let nextPlugin = 0;
const pools = new WeakMap<AngularCompiler, CompilePool>();
const released = new FinalizationRegistry<() => void>((release) => release());

/**
 * The pool of `compiler`, made on its first compile. One per compiler and so per process: each
 * of its workers loads the compiler and parses the library declarations once, for every plugin.
 */
function compilePoolOf(compiler: AngularCompiler): CompilePool {
	const existing = pools.get(compiler);
	if (existing) {
		return existing;
	}
	// `angularScope` is the toolchain directory's `node_modules/@angular` (tools.ts).
	const toolchainDir = dirname(dirname(compiler.angularScope));
	const pool = compilePool(
		() => new Worker(workerUrl(import.meta.url), { workerData: { toolchainDir } }),
		poolSize(),
	);
	pools.set(compiler, pool);
	return pool;
}

/** The values a module's code exports by name, for a module that stands in for it. */
function exportedNames(code: string): Array<string> {
	return [...code.matchAll(/^export\s+(?:default\s+)?(?:class|const|function)\s+(\w+)/gm)]
		.filter(([whole]) => !/^export\s+default\b/.test(whole))
		.map(([, name]) => name!);
}

/** The key of an import in `children`: the importing file and the specifier. */
export function childKey(importer: string, specifier: string): string {
	return `${importer}\0${specifier}`;
}

/**
 * A module that throws `message` when it runs and still provides every export of the module it
 * stands in for, so its importers link and the message is what they see.
 */
function failingModule(message: string, exports: ReadonlyArray<string>): string {
	const lines = [`throw new Error(${JSON.stringify(message)});`, "export default undefined;"];
	const named = exports.filter((name) => name !== "default");
	if (named.length) {
		lines.push(
			"const failed = undefined;",
			`export { ${named.map((name) => `failed as ${JSON.stringify(name)}`).join(", ")} };`,
		);
	}
	return `${lines.join("\n")}\n`;
}
