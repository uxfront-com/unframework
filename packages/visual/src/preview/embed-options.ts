// An embed's options in its URL (ADR-0116, ADR-0141): `controls`, `theme`, `resize` and
// `collapsed`, read the same way by the embed page and by the standalone frame it opens.
// Browser-safe, with no imports: the frame imports it, and the embed page writes it into its script
// with `toString()`, so it reads nothing from outside its body.

/** The names of the four parameters, as `protocol.ts` declares them. */
export interface EmbedParamNames {
	controls: string;
	theme: string;
	resize: string;
	collapsed: string;
}

/** The side of the example an embed's controls sit on (ADR-0141). */
export type EmbedSide = "right" | "left" | "bottom";

/** What an embed's URL asks for. Each is off when its parameter is absent. */
export interface EmbedOptions {
	/** Where the controls sit, with no controls when absent. `controls=true` is the right. */
	controls?: EmbedSide;
	theme?: "light" | "dark";
	resize: boolean;
	/** Whether the controls start collapsed, which only an embed with controls takes. */
	collapsed: boolean;
}

/**
 * The options in a URL's parameters, or why they are not ones an embed takes, as a sentence that
 * names the parameter and its values. A parameter given twice must hold an accepted value each
 * time, so a page and its embed never read it differently.
 */
export function embedOptions(
	params: URLSearchParams,
	names: EmbedParamNames,
): EmbedOptions | { error: string } {
	const accepted: Array<[name: string, values: Array<string>]> = [
		[names.controls, ["true", "right", "left", "bottom"]],
		[names.theme, ["light", "dark"]],
		[names.resize, ["true"]],
		[names.collapsed, ["true"]],
	];
	for (const [name, values] of accepted) {
		for (const value of params.getAll(name)) {
			if (values.includes(value)) {
				continue;
			}
			const list =
				values.length > 1 ? `${values.slice(0, -1).join(", ")} or ${values.at(-1)}` : values[0];
			return { error: `The ${name} parameter takes ${list}, not ${JSON.stringify(value)}.` };
		}
	}
	const controls = params.get(names.controls);
	if (params.has(names.collapsed) && controls === null) {
		return {
			error: `The ${names.collapsed} parameter takes effect only with the ${names.controls} parameter.`,
		};
	}
	const theme = params.get(names.theme);
	return {
		...(controls === null
			? {}
			: { controls: controls === "true" ? "right" : (controls as EmbedSide) }),
		...(theme === "light" || theme === "dark" ? { theme } : {}),
		resize: params.has(names.resize),
		collapsed: params.has(names.collapsed),
	};
}
