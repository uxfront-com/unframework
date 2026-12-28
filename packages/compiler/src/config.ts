// `unframework.config.ts` (plan §8.1, ADR-0076). The bundler plugin doesn't read it: it takes
// explicit options.
import { existsSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { closest } from "@unframework.dev/analyzer";
import { createDiagnostic } from "@unframework.dev/diagnostics";
import type { Diagnostic, DiagnosticCode } from "@unframework.dev/diagnostics";

import type { PackageConfig, TargetName, UnframeworkConfig } from "./config-types.ts";
import {
	builtinTargets,
	DEFAULT_TARGETS,
	isTargetSelector,
	TARGET_NAMES,
	TARGET_SELECTORS,
	targetName,
} from "./targets.ts";

/** The configuration with its defaults applied, and its paths absolute. */
export interface ResolvedConfig {
	targets: ReadonlyArray<TargetName>;
	srcDir: string;
	outDir: string;
	targetOptions: Partial<Record<TargetName, unknown>>;
	typeOracle: "syntactic" | "tsgo";
	strict: boolean;
	package?: ResolvedPackageConfig;
	/** How a static preview builds, what it shows, and the origins that may drive its frames. */
	preview?: ResolvedPreviewConfig;
	/** The packages child components are imported from, by glob, in the config's order (ADR-0145). */
	imports?: Readonly<Record<string, string>>;
	/** The project's Vite config, as a function each server calls (ADR-0104). */
	vite?: UnframeworkConfig["vite"];
	/** The font families that may draw text when pixels compare live, besides Inter (ADR-0105). */
	liveFonts: ReadonlyArray<string>;
}

/** The packaging config with its selectors resolved to target ids (ADR-0102). */
export interface ResolvedPackageConfig extends Omit<PackageConfig, "targets"> {
	targets?: ReadonlyArray<TargetName>;
}

/** The preview config with its references read, in the config's order (ADR-0180). */
export interface ResolvedPreviewConfig {
	references: ReadonlyArray<PreviewReference>;
	shells: ReadonlyArray<string>;
	/** How many targets a static preview builds at once (ADR-0182), or left out for its default. */
	concurrency?: number;
}

/** A built preview another one shows: its name, and its URL, which ends in `/`, or its directory. */
export type PreviewReference = { name: string } & ({ url: string } | { directory: string });

/** Where a configuration came from: what {@link loadConfig} gives {@link resolveConfig}. */
export interface ConfigOrigin {
	/** The directory relative paths resolve against. Defaults to the working directory. */
	directory?: string;
	/** The file as diagnostics name it. Defaults to `unframework.config.ts`. */
	file?: string;
}

/** The result of {@link loadConfig}. */
export interface LoadedConfig extends ConfigOrigin {
	/** The file's default export, `{}` when there is no file, `undefined` when it failed to load. */
	raw: unknown;
	/** The config's directory, or the root when there is no file. */
	directory: string;
	/** The file relative to the root, when there is one. */
	file?: string;
	diagnostics: Array<Diagnostic>;
}

/** The result of {@link resolveConfig}. */
export interface ResolveConfigResult {
	/** `undefined` when any field is invalid. */
	config: ResolvedConfig | undefined;
	diagnostics: Array<Diagnostic>;
}

/** The file names {@link loadConfig} looks for, the first one found winning. */
const CONFIG_FILES = [
	"unframework.config.ts",
	"unframework.config.mts",
	"unframework.config.js",
	"unframework.config.mjs",
];

const FIELDS = [
	"targets",
	"srcDir",
	"outDir",
	"targetOptions",
	"typeOracle",
	"strict",
	"package",
	"preview",
	"imports",
	"vite",
	"liveFonts",
];
const PACKAGE_FIELDS = ["targets", "resolveFrom"];
const PREVIEW_FIELDS = ["references", "shells", "concurrency"];
const TYPE_ORACLES = new Set(["syntactic", "tsgo"]);

/** A configuration has no source span to point at: the message names the file, or the field. */
const NO_SPAN = { start: 0, end: 0 };

/**
 * Imports `unframework.config.{ts,mts,js,mjs}` from `root`, or `file` relative to it, through
 * Node's type stripping. A project without a config file takes the defaults, so that is no error.
 * It never throws: a file that cannot be imported, or has no default export, is UF7001.
 */
export async function loadConfig(root: string, file?: string): Promise<LoadedConfig> {
	const base = resolve(root);
	const path =
		file === undefined
			? CONFIG_FILES.map((name) => resolve(base, name)).find((each) => existsSync(each))
			: resolve(base, file);
	if (path === undefined) {
		return { raw: {}, directory: base, diagnostics: [] };
	}

	const shown = relative(base, path);
	const failed = (reason: string): LoadedConfig => ({
		raw: undefined,
		directory: dirname(path),
		file: shown,
		diagnostics: [
			createDiagnostic("UF7001", {
				file: shown,
				span: NO_SPAN,
				message: `The configuration file ${shown} could not be loaded: ${reason}`,
			}),
		],
	});
	try {
		const loaded = (await import(pathToFileURL(path).href)) as { default?: unknown };
		if (!("default" in loaded) || isEmptyCommonJs(loaded)) {
			return failed("it has no default export.");
		}
		return { raw: loaded.default, directory: dirname(path), file: shown, diagnostics: [] };
	} catch (error) {
		return failed(reasonOf(error));
	}
}

/**
 * Checks a configuration and applies its defaults. It never throws: a field of the wrong shape is
 * UF7002, a name that is no built-in target UF7003, and options the target's schema rejects, or a
 * target without a schema is given, UF7004, each with the field's JSON pointer. It is asynchronous
 * because a Standard Schema may be.
 */
export async function resolveConfig(
	raw: unknown,
	origin: ConfigOrigin = {},
): Promise<ResolveConfigResult> {
	const diagnostics: Array<Diagnostic> = [];
	const report: Report = (code, pointer, problem) => {
		diagnostics.push(
			createDiagnostic(code, {
				file: origin.file ?? "unframework.config.ts",
				span: NO_SPAN,
				message: `The configuration at ${JSON.stringify(pointer)} ${problem}`,
			}),
		);
	};
	try {
		const config = await checkConfig(raw, resolve(origin.directory ?? "."), report);
		return { config: diagnostics.length > 0 ? undefined : config, diagnostics };
	} catch (error) {
		// A getter or a proxy in the file can throw as a field is read.
		report("UF7002", "", `could not be read: ${reasonOf(error)}`);
		return { config: undefined, diagnostics };
	}
}

/** The configuration, whose result only counts when nothing was reported. */
async function checkConfig(
	raw: unknown,
	directory: string,
	report: Report,
): Promise<ResolvedConfig | undefined> {
	if (!isRecord(raw)) {
		report("UF7002", "", "must be an object, as `defineConfig` takes.");
		return undefined;
	}
	checkFields(raw, "", FIELDS, report);

	const targets =
		raw.targets === undefined ? [...DEFAULT_TARGETS] : targetList(raw.targets, "/targets", report);
	const srcDir = pathField(
		raw.srcDir === undefined ? "src" : raw.srcDir,
		"/srcDir",
		directory,
		report,
	);
	const outDir = pathField(
		raw.outDir === undefined ? "dist" : raw.outDir,
		"/outDir",
		directory,
		report,
	);
	const targetOptions = await resolveTargetOptions(raw.targetOptions, report);
	if (raw.typeOracle !== undefined && !TYPE_ORACLES.has(raw.typeOracle as string)) {
		report("UF7002", "/typeOracle", `must be "syntactic" or "tsgo".`);
	}
	if (raw.strict !== undefined && typeof raw.strict !== "boolean") {
		report("UF7002", "/strict", "must be a boolean.");
	}
	const packaging =
		raw.package === undefined ? undefined : resolvePackage(raw.package, targets, directory, report);
	const preview =
		raw.preview === undefined ? undefined : resolvePreview(raw.preview, directory, report);
	const imports = raw.imports === undefined ? undefined : importMap(raw.imports, report);
	// A config object would be one set of plugins that every server shares (ADR-0104).
	if (raw.vite !== undefined && typeof raw.vite !== "function") {
		report(
			"UF7002",
			"/vite",
			"must be a function that returns a Vite config, such as `() => ({ plugins: [engine()] })`: each Vite server calls it for a fresh set of plugins.",
		);
	}
	const liveFonts = fontList(raw.liveFonts, report);

	return {
		targets: targets!,
		srcDir: srcDir!,
		outDir: outDir!,
		targetOptions,
		typeOracle: (raw.typeOracle as ResolvedConfig["typeOracle"] | undefined) ?? "syntactic",
		strict: (raw.strict as boolean | undefined) ?? false,
		...(packaging ? { package: packaging } : {}),
		...(preview ? { preview } : {}),
		...(imports ? { imports } : {}),
		...(raw.vite === undefined ? {} : { vite: raw.vite as NonNullable<ResolvedConfig["vite"]> }),
		liveFonts,
	};
}

/** The font families a live capture may take, each a name that isn't empty (ADR-0105). */
function fontList(value: unknown, report: Report): Array<string> {
	if (value === undefined) {
		return [];
	}
	if (!Array.isArray(value)) {
		report(
			"UF7002",
			"/liveFonts",
			"must be a list of font family names, as the `font-fallback` message names them.",
		);
		return [];
	}
	const names: Array<string> = [];
	for (const [index, item] of (value as Array<unknown>).entries()) {
		// A space at either end would never match the name CDP reports, so it is reported here.
		if (typeof item !== "string" || !item || item.trim() !== item) {
			report(
				"UF7002",
				`/liveFonts/${index}`,
				"must be a font family's name, as a string that isn't empty and has no space at either end.",
			);
		} else {
			names.push(item);
		}
	}
	return names;
}

/**
 * The packages child components are imported from (ADR-0145): a glob that matches no `.uf.tsx`
 * module, or a specifier that isn't a package's, would map nothing, or break every output.
 */
function importMap(value: unknown, report: Report): Record<string, string> {
	if (!isRecord(value)) {
		report(
			"UF7002",
			"/imports",
			'must be an object of package specifiers by glob, like `{ "headless/*.uf.tsx": "@inkline/{target}" }`.',
		);
		return {};
	}
	const imports: Record<string, string> = {};
	for (const [glob, specifier] of Object.entries(value)) {
		const pointer = `/imports${segment(glob)}`;
		// A module is matched by its path relative to srcDir, which never starts with `./` or `/`.
		if (!glob.endsWith(".uf.tsx") || glob.startsWith("/") || glob.startsWith("./")) {
			report(
				"UF7002",
				pointer,
				"is not a glob of components: it must be relative to srcDir, with no leading `./` or `/`, and end in `.uf.tsx`.",
			);
		} else if (
			typeof specifier !== "string" ||
			!specifier ||
			specifier.startsWith(".") ||
			specifier.startsWith("/")
		) {
			report(
				"UF7002",
				pointer,
				"must be a package's specifier, like `@inkline/{target}`, not a path.",
			);
		} else {
			imports[glob] = specifier;
		}
	}
	return imports;
}

/** Reports a problem with the field at a JSON pointer; `problem` finishes the sentence. */
type Report = (code: DiagnosticCode, pointer: string, problem: string) => void;

/**
 * Node gives a CommonJS file a `default`, its `module.exports`, even when it exports nothing, and a
 * `.ts` or `.js` file with no ES module syntax left once its types are stripped loads as CommonJS
 * unless its package sets `"type": "module"`. An explicit `module.exports = {}` reads the same, so
 * it counts too.
 */
function isEmptyCommonJs(loaded: { default?: unknown }): boolean {
	return (
		"module.exports" in loaded &&
		isRecord(loaded.default) &&
		Object.keys(loaded.default).length === 0
	);
}

/** What a thrown value says. Whatever the value is, reading it here can't throw again. */
function reasonOf(error: unknown): string {
	try {
		if (!(error instanceof Error)) {
			return String(error);
		}
		// Node's own messages may end their sentence, or a line, or neither.
		const text = String(error.message).trimEnd() || "it threw an error with no message";
		const reason = text.replace(/\.?$/, ".");
		if (!("code" in error) || error.code !== "ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX") {
			return reason;
		}
		return `${reason} Node loads a TypeScript configuration by stripping its types, so the file cannot use syntax that needs compiling, such as an enum or a parameter property.`;
	} catch {
		return "it threw a value that can't be read.";
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	if (typeof value !== "object" || value === null) {
		return false;
	}
	const prototype: unknown = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

/** One key as a JSON pointer's segment (RFC 6901). */
function segment(key: string): string {
	return `/${key.replaceAll("~", "~0").replaceAll("/", "~1")}`;
}

function didYouMean(name: string, names: ReadonlyArray<string>): string {
	const meant = closest(name, names);
	return meant ? ` Did you mean \`${meant}\`?` : "";
}

/** A misspelt field would otherwise be ignored in silence (P2). */
function checkFields(
	record: Record<string, unknown>,
	pointer: string,
	fields: ReadonlyArray<string>,
	report: Report,
): void {
	for (const key of Object.keys(record)) {
		if (fields.includes(key)) {
			continue;
		}
		report(
			"UF7002",
			`${pointer}${segment(key)}`,
			`is not a field of the configuration.${didYouMean(key, fields)}`,
		);
	}
}

/** Own names only: `toString` is not a target. */
function isTargetName(name: string): name is TargetName {
	return Object.hasOwn(builtinTargets, name);
}

/** `targetOptions` and `resolveFrom` are keyed by id, so the hint lists ids alone there. */
function reportUnknownTarget(
	name: string,
	pointer: string,
	report: Report,
	names: ReadonlyArray<string> = TARGET_SELECTORS,
): void {
	const meant = didYouMean(name, names);
	report(
		"UF7003",
		pointer,
		`names the unknown target ${JSON.stringify(name)}.${meant || ` The built-in targets are ${names.join(", ")}.`}`,
	);
}

/** A list of targets: `compile()` throws on a repeated one, so it is reported here first. */
function targetList(
	value: unknown,
	pointer: string,
	report: Report,
	within?: ReadonlyArray<TargetName>,
): Array<TargetName> | undefined {
	if (!Array.isArray(value) || value.length === 0) {
		report("UF7002", pointer, "must be a list of at least one target name.");
		return undefined;
	}
	const seen: Array<TargetName> = [];
	for (const [index, item] of (value as Array<unknown>).entries()) {
		const at = `${pointer}/${index}`;
		if (typeof item !== "string") {
			report("UF7002", at, "must be a target name.");
		} else if (!isTargetSelector(item)) {
			reportUnknownTarget(item, at, report);
		} else {
			// `solid` and `solid@1` select one target, so the second repeats it (ADR-0102).
			const name = targetName(item);
			const named = item === name ? `"${name}"` : `"${name}" (${JSON.stringify(item)})`;
			if (seen.includes(name)) {
				report("UF7002", at, `repeats the target ${named}.`);
			} else if (within && !within.includes(name)) {
				report("UF7002", at, `names the target ${named}, which "/targets" leaves out.`);
			} else {
				seen.push(name);
			}
		}
	}
	return seen;
}

function pathField(
	value: unknown,
	pointer: string,
	directory: string,
	report: Report,
): string | undefined {
	if (typeof value !== "string" || !value) {
		report("UF7002", pointer, "must be a path, as a string that is not empty.");
		return undefined;
	}
	return resolve(directory, value);
}

async function resolveTargetOptions(
	value: unknown,
	report: Report,
): Promise<Partial<Record<TargetName, unknown>>> {
	const resolved: Partial<Record<TargetName, unknown>> = {};
	if (value === undefined) {
		return resolved;
	}
	if (!isRecord(value)) {
		report("UF7002", "/targetOptions", "must be an object, by target name.");
		return resolved;
	}
	for (const [name, options] of Object.entries(value)) {
		const pointer = `/targetOptions${segment(name)}`;
		if (!isTargetName(name)) {
			reportUnknownTarget(name, pointer, report, TARGET_NAMES);
			continue;
		}
		if (options === undefined) {
			continue;
		}
		const schema = builtinTargets[name].options;
		if (!schema) {
			// Nothing would read them, so they would be ignored in silence (P2, ADR-0076).
			const problem = `is not valid: \`${name}\` declares no options.`;
			if (!isRecord(options)) {
				report("UF7004", pointer, problem);
			} else {
				for (const key of Reflect.ownKeys(options)) {
					report("UF7004", `${pointer}${segment(String(key))}`, problem);
				}
			}
			continue;
		}
		try {
			const result = await schema["~standard"].validate(options);
			if (!result.issues) {
				resolved[name] = result.value;
				continue;
			}
			for (const issue of result.issues) {
				const path = (issue.path ?? [])
					.map((part) => segment(String(typeof part === "object" ? part.key : part)))
					.join("");
				report("UF7004", `${pointer}${path}`, `is not valid: ${issue.message}`);
			}
		} catch (error) {
			report(
				"UF7004",
				pointer,
				`could not be validated: the target's schema threw: ${reasonOf(error)}`,
			);
		}
	}
	return resolved;
}

function resolvePackage(
	value: unknown,
	targets: ReadonlyArray<TargetName> | undefined,
	directory: string,
	report: Report,
): ResolvedPackageConfig | undefined {
	if (!isRecord(value)) {
		report("UF7002", "/package", "must be an object.");
		return undefined;
	}
	checkFields(value, "/package", PACKAGE_FIELDS, report);
	const resolved: ResolvedPackageConfig = {};
	if (value.targets !== undefined) {
		const list = targetList(value.targets, "/package/targets", report, targets);
		if (list) {
			resolved.targets = list;
		}
	}
	const from = value.resolveFrom;
	if (typeof from === "string") {
		const path = pathField(from, "/package/resolveFrom", directory, report);
		if (path) {
			resolved.resolveFrom = path;
		}
	} else if (isRecord(from)) {
		const each: Partial<Record<TargetName, string>> = {};
		for (const [name, path] of Object.entries(from)) {
			const pointer = `/package/resolveFrom${segment(name)}`;
			if (!isTargetName(name)) {
				reportUnknownTarget(name, pointer, report, TARGET_NAMES);
				continue;
			}
			if (path === undefined) {
				continue;
			}
			const absolute = pathField(path, pointer, directory, report);
			if (absolute) {
				each[name] = absolute;
			}
		}
		resolved.resolveFrom = each;
	} else if (from !== undefined) {
		report(
			"UF7002",
			"/package/resolveFrom",
			"must be a path, or an object of paths by target name.",
		);
	}
	return resolved;
}

function resolvePreview(
	value: unknown,
	directory: string,
	report: Report,
): ResolvedPreviewConfig | undefined {
	if (!isRecord(value)) {
		report("UF7002", "/preview", "must be an object.");
		return undefined;
	}
	checkFields(value, "/preview", PREVIEW_FIELDS, report);
	let references: ReadonlyArray<PreviewReference> = [];
	if (isRecord(value.references)) {
		const read = previewReferences(value.references, directory);
		references = read.references;
		for (const { name, problem } of read.problems) {
			report("UF7002", `/preview/references${segment(name)}`, problem);
		}
	} else if (value.references !== undefined) {
		report(
			"UF7002",
			"/preview/references",
			'must be an object of URLs or paths by name, like `{ react: "https://react.example.com/" }`.',
		);
	}
	const resolved: ResolvedPreviewConfig = {
		references,
		shells: shellList(value.shells, report),
	};
	const { concurrency } = value;
	if (typeof concurrency === "number" && Number.isInteger(concurrency) && concurrency >= 1) {
		resolved.concurrency = concurrency;
	} else if (concurrency !== undefined) {
		report("UF7002", "/preview/concurrency", "must be a whole number from 1.");
	}
	return resolved;
}

/** A reference's name, which is also a directory of the site. */
const REFERENCE_NAME = /^[a-z\d][\w-]*$/i;

/** What reads as a URL: `https:` and `http:`, and any other scheme with `//`, to refuse it. */
const URL_LIKE = /^(?:https?:|[a-z][a-z\d+.-]*:\/\/)/i;

/**
 * Reads the previews a static preview shows, by name: each one's URL, or its path, resolved against
 * `directory`. The configuration and `unframework preview build --reference` share these rules
 * (ADR-0180). Each problem finishes a sentence that names the reference.
 */
export function previewReferences(
	values: Readonly<Record<string, unknown>>,
	directory: string,
): {
	references: Array<PreviewReference>;
	problems: Array<{ name: string; problem: string }>;
} {
	const references: Array<PreviewReference> = [];
	const problems: Array<{ name: string; problem: string }> = [];
	const seen = new Set<string>();
	for (const [name, value] of Object.entries(values)) {
		// Two names that differ by case are one directory on macOS and Windows.
		const known = seen.has(name.toLowerCase());
		seen.add(name.toLowerCase());
		if (!REFERENCE_NAME.test(name)) {
			problems.push({
				name,
				problem:
					"is not a reference's name: use letters, digits, `-` and `_`, starting with a letter or a digit.",
			});
		} else if (known) {
			problems.push({ name, problem: "repeats another reference's name, but for its case." });
		} else if (typeof value !== "string" || !value) {
			problems.push({ name, problem: "must be the URL or the path of a built preview." });
		} else if (!URL_LIKE.test(value)) {
			references.push({ name, directory: resolve(directory, value) });
		} else {
			const url = referenceUrl(value);
			if (url === undefined) {
				problems.push({
					name,
					problem:
						"must be an `http:` or `https:` URL with no credentials, query or hash, like `https://react.example.com/`.",
				});
			} else {
				references.push({ name, url });
			}
		}
	}
	return { references, problems };
}

/** A reference's URL with its final slash, or `undefined` when it is not one a reference takes. */
function referenceUrl(value: string): string | undefined {
	if (!URL.canParse(value) || /[?#]/.test(value)) {
		return undefined;
	}
	const url = new URL(value);
	if (!/^https?:$/.test(url.protocol) || url.username || url.password) {
		return undefined;
	}
	return url.href.endsWith("/") ? url.href : `${url.href}/`;
}

/** The origins that may drive a preview's frames, each exact or with a leading `*.` (ADR-0180). */
function shellList(value: unknown, report: Report): Array<string> {
	if (value === undefined) {
		return [];
	}
	if (!Array.isArray(value)) {
		report(
			"UF7002",
			"/preview/shells",
			'must be a list of origins, like `["https://preview.example.com"]`.',
		);
		return [];
	}
	return (value as Array<unknown>).filter((item, index): item is string => {
		// A browser compares origins as text, so an entry must read as the browser writes it.
		const origin = typeof item === "string" ? item.replace("://*.", "://") : "";
		const valid =
			/^https?:/.test(origin) && URL.canParse(origin) && new URL(origin).origin === origin;
		if (!valid || origin.includes("*")) {
			report(
				"UF7002",
				`/preview/shells/${index}`,
				"must be an origin in lower case with no path, like `https://preview.example.com`, or `https://*.example.com` for its subdomains.",
			);
			return false;
		}
		return true;
	});
}
