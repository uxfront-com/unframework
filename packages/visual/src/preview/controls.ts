// The preview's prop controls (ADR-0088, A4 of the M7 plan): a prop gets one when its type is
// `boolean`, `string`, `number` or a union of string literals, read from the component's API as
// the resolver reports it (`ApiMember.type` and its resolved `literals`). Any other type is named
// as not controllable, with the type as written and a short phrase for what it is, so the panel
// says why.
import type { ApiMember } from "@unframework.dev/ir";

/**
 * A prop the shell can set, and the value it starts with. An optional prop's `default` is the
 * component's own, where the preview can read it as a value of the control's kind, and its
 * `group` is the one its doc comment's `@group` names (ADR-0140).
 */
export type PropControl = { name: string; optional: boolean; group?: string } & (
	| { kind: "boolean"; initial: boolean; default?: boolean }
	| { kind: "string"; initial: string; default?: string }
	| { kind: "number"; initial: number; default?: number }
	| { kind: "select"; options: Array<string>; initial: string; default?: string }
);

/** A prop the shell cannot set: its name, its type as written, and why. */
export interface UncontrolledProp {
	name: string;
	type: string;
	reason: string;
}

/** What the shell shows for a component's props. */
export interface PropControls {
	controls: Array<PropControl>;
	uncontrolled: Array<UncontrolledProp>;
}

/**
 * The controls of a component's props, in member order. An optional prop starts at its default,
 * which it leaves to the component until the control changes: it shows `default`, or Unset
 * without one. A required prop starts at `initial`, which every target is given.
 */
export function propControls(props: ReadonlyArray<ApiMember>): PropControls {
	const controls: Array<PropControl> = [];
	const uncontrolled: Array<UncontrolledProp> = [];
	for (const member of props) {
		const control = controlOf(member);
		if (typeof control === "string") {
			uncontrolled.push({ name: member.name, type: member.type, reason: control });
		} else {
			controls.push(control);
		}
	}
	return { controls, uncontrolled };
}

/** A member's control, or why it has none. */
export function controlOf(member: ApiMember): PropControl | string {
	const control = kindOf(member);
	if (typeof control === "string") {
		return control;
	}
	const grouped = member.group === undefined ? control : { ...control, group: member.group };
	return grouped.optional ? withDefault(grouped, member.default) : grouped;
}

/** A decimal number literal, with an optional leading `-`: what a number's default reads as. */
const DECIMAL = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

/**
 * An optional control with its default as written (`ApiMember.default`), where {@link startingAt}
 * reads it. Any other, `""` and `undefined` included, leaves the control without one, so it reads
 * Unset (ADR-0140).
 */
function withDefault(control: PropControl, text: string | undefined): PropControl {
	return (text === undefined ? undefined : startingAt(control, text)) ?? control;
}

/**
 * The control starting at a value as written, where it reads as a value of the control's kind: a
 * boolean literal, a non-empty string literal, a decimal number or an option the select lists.
 * `undefined` for any other text.
 */
export function startingAt(control: PropControl, text: string): PropControl | undefined {
	switch (control.kind) {
		case "boolean": {
			const value = text === "true" ? true : text === "false" ? false : undefined;
			return value === undefined ? undefined : { ...control, default: value, initial: value };
		}
		case "number": {
			const value = DECIMAL.test(text) ? Number(text) : undefined;
			return value === undefined ? undefined : { ...control, default: value, initial: value };
		}
		case "string": {
			const value = stringLiteral(text);
			return value ? { ...control, default: value, initial: value } : undefined;
		}
		case "select": {
			const value = stringLiteral(text);
			return value !== undefined && control.options.includes(value)
				? { ...control, default: value, initial: value }
				: undefined;
		}
	}
}

/** A member's control by its type alone, or why it has none. */
function kindOf(member: ApiMember): PropControl | string {
	const { name, optional } = member;
	// The literals an alias resolves to come first: the text as written (`Tone`) names none.
	const members = member.literals?.length ? member.literals : unionMembers(member.type);
	if (!members) {
		return reasonOf(member.type);
	}
	// `undefined` in a union only says the prop may be left out, which an optional control does.
	const values = members.filter((each) => each !== "undefined");
	const allowsUndefined = values.length < members.length;
	if (values.length === 1) {
		const [only] = values;
		if (only === "boolean") {
			return { name, optional: optional || allowsUndefined, kind: "boolean", initial: false };
		}
		if (only === "string") {
			return { name, optional: optional || allowsUndefined, kind: "string", initial: "" };
		}
		if (only === "number") {
			return { name, optional: optional || allowsUndefined, kind: "number", initial: 0 };
		}
	}
	if (values.length === 2 && values.includes("true") && values.includes("false")) {
		return { name, optional: optional || allowsUndefined, kind: "boolean", initial: false };
	}
	const strings = values.map(stringLiteral).filter((each) => each !== undefined);
	if (strings.length && strings.length === values.length) {
		const options = [...new Set(strings)];
		return {
			name,
			optional: optional || allowsUndefined,
			kind: "select",
			options,
			initial: options[0]!,
		};
	}
	return values.every((each) => /^-?\d/.test(each)) ? "a union of numbers" : reasonOf(member.type);
}

/**
 * A short phrase for what a type the preview can't set is, without the type itself, which the
 * panel prints after it (`meta: an object, { id: string }`).
 */
function reasonOf(type: string): string {
	const text = type.trim();
	if (text.startsWith("{") || text.startsWith("Record<")) {
		return "an object";
	}
	if (text.includes("=>")) {
		return "a function";
	}
	if (text.endsWith("[]") || /^(Readonly)?Array</.test(text) || text.startsWith("[")) {
		return "an array";
	}
	return "a type the preview can't set";
}

/**
 * The members of a union type as written, split at its top-level `|`, or `undefined` when the
 * text holds brackets, generics or a template literal the split could misread.
 */
export function unionMembers(type: string): Array<string> | undefined {
	const text = type.trim().replace(/^\|/, "");
	const members: Array<string> = [];
	let current = "";
	let quote: string | undefined;
	for (let index = 0; index < text.length; index += 1) {
		const char = text[index]!;
		if (quote) {
			current += char;
			if (char === "\\") {
				current += text[(index += 1)] ?? "";
			} else if (char === quote) {
				quote = undefined;
			}
			continue;
		}
		if (char === '"' || char === "'") {
			quote = char;
			current += char;
			continue;
		}
		if ("()[]{}<>`".includes(char)) {
			return undefined;
		}
		if (char === "|") {
			members.push(current.trim());
			current = "";
			continue;
		}
		current += char;
	}
	if (quote) {
		return undefined;
	}
	members.push(current.trim());
	return members.every(Boolean) ? members : undefined;
}

/** A string literal's value, as TypeScript writes it (`"primary"`, `'primary'`), or `undefined`. */
export function stringLiteral(text: string): string | undefined {
	if (text.length < 2) {
		return undefined;
	}
	const quote = text[0];
	if ((quote !== '"' && quote !== "'") || text.at(-1) !== quote) {
		return undefined;
	}
	const body = text.slice(1, -1);
	try {
		// A single-quoted literal reads as JSON once its quotes are double and its own `"` escaped.
		const json =
			quote === '"'
				? text
				: `"${body.replaceAll(String.raw`\'`, "'").replaceAll('"', String.raw`\"`)}"`;
		const value: unknown = JSON.parse(json);
		return typeof value === "string" ? value : undefined;
	} catch {
		return undefined;
	}
}
