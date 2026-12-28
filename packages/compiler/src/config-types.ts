// The configuration's types, in a file with no imports. `@uxfront/unframework/config` reaches them through
// `@unframework.dev/compiler/config-types`, so that a project's config type-checks without the
// compiler's whole type graph, which `skipLibCheck: false` would hold against it (ADR-0076).

/**
 * The ids of the built-in targets. An id names a target wherever it becomes a path, a package or a
 * project: `solid2` is Solid 2, which a configuration selects as `solid@2` (ADR-0102).
 */
export type TargetName =
	| "react"
	| "vue"
	| "svelte"
	| "solid"
	| "solid2"
	| "angular"
	| "qwik"
	| "astro";

/**
 * What a configuration, the CLI and `compile()` accept: a target's id, or its framework and major
 * (ADR-0102). `solid` and `solid@1` select Solid 1, and `solid@2` selects Solid 2.
 */
export type TargetSelector = TargetName | "solid@1" | "solid@2";

/** The targets packaging covers, and where each packager resolves from (ADR-0076). */
export interface PackageConfig {
	targets?: ReadonlyArray<TargetSelector>;
	/** One directory, or one per target. */
	resolveFrom?: string | Partial<Record<TargetName, string>>;
}

/**
 * One entry of Vite's `plugins`, as far as the configuration reads it: a plugin, which has a
 * name, nothing, a list of them, or a promise of one. This file imports nothing, so Vite's own
 * `PluginOption`, which every Vite plugin matches, stands here as its shape (ADR-0104).
 */
export type VitePluginOption =
	| { readonly name: string }
	| false
	| null
	| undefined
	| ReadonlyArray<VitePluginOption>
	| PromiseLike<VitePluginOption>;

/** The kind of Vite server a project's `vite` config is for (ADR-0104). */
export type ViteMode = "browser" | "ssr" | "preview";

/** What a project's `vite` function is called with: the server's target and its kind. */
export interface ViteContext {
	readonly target: TargetName;
	readonly mode: ViteMode;
}

/**
 * The partial Vite config a project's `vite` function returns, as far as this file can say
 * without importing Vite (ADR-0076): its `plugins` are checked, and any other key Vite's
 * `UserConfig` has passes, whether the function returns an object literal or Vite's own type
 * (ADR-0104).
 */
export type ProjectViteConfig = { plugins?: ReadonlyArray<VitePluginOption> } & object;

/**
 * What `unframework preview build` reads: the built previews it shows, who may show this one
 * (ADR-0180), and how many targets it builds at once (ADR-0182).
 */
export interface PreviewConfig {
	/**
	 * Built previews the static preview shows beside the project's own, by name: each one's URL, or
	 * its directory, relative to the config's, like
	 * `{ react: "https://react.example.com/", vue: "../vue-preview" }`.
	 */
	references?: Readonly<Record<string, string>>;
	/**
	 * The origins, besides its own, whose pages may show this preview's controls and components, for
	 * a preview others reference by URL: `https://preview.example.com`, or `https://*.example.com`
	 * for every subdomain. None by default. A page listed here can send any props to the components.
	 * Any other page can show the examples as written, and send none (ADR-0183).
	 */
	shells?: ReadonlyArray<string>;
	/**
	 * How many targets build at once, each in a process of its own, as a whole number from 1.
	 * Defaults to the machine's available cores. With 1, they build one after another.
	 */
	concurrency?: number;
}

/** The configuration as a project writes it, with `defineConfig` from `@uxfront/unframework/config`. */
export interface UnframeworkConfig {
	/**
	 * Defaults to the seven targets of `DEFAULT_TARGETS`. `solid@2` is opt-in, since a project that
	 * selects both Solid majors needs two Solid installs (ADR-0102).
	 */
	targets?: ReadonlyArray<TargetSelector>;
	/** Defaults to `src`, relative to the config's directory. */
	srcDir?: string;
	/** Defaults to `dist`, relative to the config's directory. */
	outDir?: string;
	/** Each target's options, validated through its Standard Schema. A target without one takes none. */
	targetOptions?: Partial<Record<TargetName, unknown>>;
	/** Defaults to `syntactic`. */
	typeOracle?: "syntactic" | "tsgo";
	/** Plan §8.1: `true` makes portability warnings errors, in the CLI. Defaults to `false`. */
	strict?: boolean;
	package?: PackageConfig;
	/** How `unframework preview build` builds, what it composes, and who may compose its result. */
	preview?: PreviewConfig;
	/**
	 * Child components each output imports from a package in place of their own outputs
	 * (ADR-0145): by a glob of the `.uf.tsx` modules, relative to `srcDir`, the package's specifier,
	 * in which `{target}` is the target's id, like `{ "headless/*.uf.tsx": "@inkline/{target}" }`.
	 * The first glob that matches a module maps it. The build leaves out the outputs of the modules
	 * it maps, which the package ships.
	 */
	imports?: Readonly<Record<string, string>>;
	/**
	 * The project's Vite config for the servers `unframework test`, `visual` and `preview` start,
	 * such as the plugin of a styling engine that serves `virtual:` modules (ADR-0064). Each server
	 * calls it with its target and kind, for a fresh set of plugins, since a plugin may hold one
	 * server's state. Its plugins are listed before the unframework plugin, and the other keys merge into
	 * the server's own config, which it never replaces (ADR-0104).
	 */
	vite?: (context: ViteContext) => ProjectViteConfig | Promise<ProjectViteConfig>;
	/**
	 * The font families that may draw text when pixels compare live, besides the bundled Inter, as
	 * the `font-fallback` message names them. Committed baselines take Inter alone (ADR-0105).
	 */
	liveFonts?: ReadonlyArray<string>;
}
