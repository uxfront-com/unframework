// A native control's `v-model` on Angular (ADR-0054, ADR-0056): `[value]` and `(input)`, or
// `[checked]` and `(change)`, written on the state's signal through a template variable of the
// control (`#nameField`), which types its value as the element's. Vue's text binding (trim, lazy,
// a number's cast) goes through `modelText`, a checkbox group through `toggle` and a multiple
// select through `selectedValues`: inline helpers the template reads as members. A model the
// component's own code may write back shows again after the render (ADR-0153, ./show-model.ts).
import {
	angularCode,
	bindingForms,
	mergesWholeStyle,
	rewriteExpression,
	typeNames,
	writeBacks,
} from "@unframework.dev/codegen";
import type { PrintedAttribute } from "@unframework.dev/codegen";
import { walk } from "@unframework.dev/ir";
import type {
	Attribute,
	BindingId,
	ElementNode,
	EventAttribute,
	ModelAttribute,
	ModelBindingAttribute,
	UfComponent,
} from "@unframework.dev/ir";

import { NUMBER_TEXT_INPUT } from "./directives.ts";
import { bindingById } from "./plan.ts";
import type { Plan } from "./plan.ts";
import { templateRules } from "./rules.ts";
import { showChildModelCode, showModelCode } from "./show-model.ts";
import type { CoreName } from "./show-model.ts";

/** A helper the template calls, declared in the file and read through a member of its name. */
export interface ModelHelper {
	name: string;
	/** Its declaration, or nothing for a shared one, which the file imports. */
	code: string;
	/** The export name of its module in `_unframework/`, where it is shared (ADR-0121). */
	shared?: string;
	/** The member that holds what the helper returns, where the class calls it (`injectShowModel()`). */
	member?: string;
}

/** The model helpers shared in `_unframework/` (ADR-0121); the others stay inline (R4). */
const SHARED_MODEL_HELPERS: ReadonlySet<string> = new Set([
	"styleObject",
	"modelText",
	"writeModelText",
	"injectShowModel",
	"injectShowChildModel",
	"looseToNumber",
]);

/** The helpers' code, by their base names. */
const HELPERS = {
	classNames: (name: string) => `/**
 * Class names as Vue's \`normalizeClass\` reads them (ADR-0065): a string as it is, an array's
 * entries and an object's keys whose values are truthy, Angular's \`[class]\` taking the string.
 */
function ${name}(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(${name}).filter(Boolean).join(" ");
  if (!value || typeof value !== "object") return "";
  return Object.entries(value)
    .flatMap(([key, on]) => (on ? [key] : []))
    .join(" ");
}`,
	// Raw, so the regular expressions keep their escapes.
	styleObject: (name: string) => String.raw`/**
 * A style bound to a value as an object of CSS properties (ADR-0065), which a merge spreads: a
 * declaration list splits as Vue's parseStringStyle splits it, and an object's camel-case keys
 * are written in kebab case, as the template writes its declarations.
 */
function ${name}(style: object | string | null | undefined): Record<string, string | null | undefined> {
  const properties: Record<string, string | null | undefined> = {};
  if (typeof style === "string") {
    for (const declaration of style.replace(/\/\*[^]*?\*\//g, "").split(/;(?![^(]*\))/g)) {
      const [property, value] = declaration.split(/:([^]+)/);
      const key = property!.trim();
      // A property is a custom property or a CSS identifier: anything else would reach the markup.
      if (value !== undefined && /^(?:--[^\s"'<>&;:]+|-?[A-Za-z_][\w-]*)$/.test(key)) properties[key.startsWith("--") ? key : key.toLowerCase()] = value.trim();
    }
    return properties;
  }
  for (const [key, value] of Object.entries(style ?? {})) {
    const kebab = key.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());
    properties[key.startsWith("--") ? key : kebab] = value === null || value === undefined ? value : String(value);
  }
  return properties;
}`,
	modelText: (name: string, loose = "looseToNumber") => `/**
 * Vue's \`vModelText\` (ADR-0054): the text a field shows for its model's value. It keeps the
 * field's own text where that text already means the value (\`12.5kg\` for \`12.5\` with a number
 * cast), or where the person is editing a trimmed field whose trimmed text is the value.
 */
function ${name}(
  field: HTMLInputElement | HTMLTextAreaElement,
  value: unknown,
  modifiers: { trim?: boolean; number?: boolean },
): string {
  const text = field.value;
  const current = modifiers.number && !/^0\\d/.test(text) ? ${loose}(text) : text;
  const next = value ?? "";
  if (current === next) return text;
  const editing = field.ownerDocument.activeElement === field && field.type !== "range";
  if (editing && modifiers.trim && text.trim() === next) return text;
  return String(next);
}`,
	writeModelText: (
		name: string,
		loose = "looseToNumber",
	) => `/** What a field's text writes to its model, as Vue's \`vModelText\` reads it (ADR-0054). */
function ${name}<T>(
  model: WritableSignal<T>,
  field: HTMLInputElement | HTMLTextAreaElement,
  modifiers: { trim?: boolean; number?: boolean },
): void {
  const text = modifiers.trim ? field.value.trim() : field.value;
  model.set((modifiers.number ? ${loose}(text) : text) as T);
}`,
	looseToNumber: (
		name: string,
	) => `/** Vue's \`looseToNumber\`: the text's leading number, or the text when it has none. */
function ${name}(text: string): string | number {
  const number = Number.parseFloat(text);
  return Number.isNaN(number) ? text : number;
}`,
	toggle: (name: string) => `/**
 * A checkbox group's array once a box is checked or unchecked, as Vue's \`vModelCheckbox\`
 * writes it (ADR-0054): a new array with the box's value added or removed.
 */
function ${name}<T>(values: readonly T[], value: T, checked: boolean): T[] {
  const index = values.indexOf(value);
  if (checked) return index === -1 ? [...values, value] : [...values];
  return values.filter((_, at) => at !== index);
}`,
	optionText: (name: string) => `/**
 * An option's value from its text, as the browser reads it without a \`value\`: its ASCII
 * whitespace stripped and collapsed (ADR-0054). A no-break space is no ASCII whitespace, so it
 * stays.
 */
function ${name}(text: string): string {
  return text.replace(/^[\\t\\n\\f\\r ]+|[\\t\\n\\f\\r ]+$/g, "").replace(/[\\t\\n\\f\\r ]+/g, " ");
}`,
	selectedValues: (
		name: string,
	) => `/** A multiple select's selected values, as Vue's \`vModelSelect\` writes them (ADR-0054). */
function ${name}(select: HTMLSelectElement): string[] {
  return Array.from(select.selectedOptions, (option) => option.value);
}`,
} as const;

/** The model helper that a model helper calls, by its base name. */
const CALLS = {
	modelText: "looseToNumber",
	writeModelText: "looseToNumber",
	injectShowModel: "modelText",
} as const;

/** The helpers the class calls once, in its injection context, and the member each gives. */
const INJECTED = {
	injectShowModel: "showModel",
	injectShowChildModel: "showChildModel",
} as const;

/** A model helper's base name. */
type HelperBase = keyof typeof HELPERS | keyof typeof INJECTED;

/** Whether the class calls a model helper once and the template calls what it returns. */
function isInjected(base: HelperBase): base is keyof typeof INJECTED {
	return base in INJECTED;
}

/** Whether a model helper calls another. */
function callsHelper(base: string): base is keyof typeof CALLS {
	return base in CALLS;
}

/** A model helper's code under `name`, calling the helper it calls (`CALLS`) by `called`. */
export function modelHelperCode(
	base: "styleObject" | "looseToNumber" | "modelText" | "writeModelText",
	name: string,
	called?: string,
): string {
	return callsHelper(base) ? HELPERS[base](name, called) : HELPERS[base](name);
}

/** The native controls' `v-model`s of a template, and what they need from the class and the file. */
export interface Models {
	/** The attributes each `v-model` writes, by its IR attribute. */
	attributes: ReadonlyMap<ModelAttribute, Array<PrintedAttribute>>;
	/**
	 * The model's write that runs first in the template listener of an author's listener of the
	 * same element and event, by that listener's attribute (`writeFirst`).
	 */
	writes: ReadonlyMap<EventAttribute, string>;
	/**
	 * What the template adds to a component's `v-model:name` that the component's own code may write
	 * back (ADR-0153), by its attribute.
	 */
	bindings: ReadonlyMap<ModelBindingAttribute, Array<PrintedAttribute>>;
	/**
	 * The `[selected]` binding of each option of a multiple select, by the attribute the template
	 * adds to the option (`withSelectedOptions`).
	 */
	options: ReadonlyMap<Attribute, string>;
	/** The render tree with those attributes on the options. */
	render: Plan["component"]["render"];
	/** The member that tells the server's render apart, for a select's options (`onServer`). */
	server?: string;
	/** The helpers the template calls, each once. */
	helpers: Array<ModelHelper>;
	/** The file's functions only the helpers call, like `looseToNumber`, declared in the file. */
	support: Array<ModelHelper>;
	/** The `classNames` helper's name, where a class part may be an array or an object. */
	classNames?: string;
	/** The `styleObject` helper's name, where a style bound to a value is merged (ADR-0065). */
	styleObject?: string;
	/**
	 * The class of the directive that puts a bound `<textarea>`'s caret after its text (ADR-0095),
	 * where the template binds one: it selects each such field by its `[value]` binding.
	 */
	textCaret?: string;
	/**
	 * The class of the directive that sets a number field only where its text differs from its
	 * model's (ADR-0152), where the template binds one: it takes the place of `[value]`.
	 */
	numberText?: string;
}

/** Plans every native control's `v-model` of the component's template. */
export function planModels(plan: Plan): Models {
	const attributes = new Map<ModelAttribute, Array<PrintedAttribute>>();
	const writes = new Map<EventAttribute, string>();
	const bindings = new Map<ModelBindingAttribute, Array<PrintedAttribute>>();
	const shownAgain = writeBacks(plan.component);
	const options = new Map<Attribute, string>();
	const helpers = new Map<HelperBase, ModelHelper>();
	const core: CoreName = (name, type = false) => plan.imports.add("@angular/core", name, { type });
	const declare = (base: HelperBase): ModelHelper => {
		let found = helpers.get(base);
		if (!found) {
			// A helper is a function of the file and a member of the class of one name, so it takes
			// a name free in both: the outputs and the props are members too.
			// A shared one (ADR-0121) takes the name every component of the source imports it by.
			const shared = plan.shared !== undefined && SHARED_MODEL_HELPERS.has(base);
			let name = shared ? plan.helper(base) : plan.imports.claim(base);
			while (plan.members.has(name)) {
				name = plan.imports.claim(base);
			}
			plan.members.reserve(name);
			// A shared one imports the helper it calls in its own module.
			const called = !shared && callsHelper(base) ? declare(CALLS[base]).name : undefined;
			found = {
				name,
				code: "",
				...(shared ? { shared: base } : {}),
				...(isInjected(base) ? { member: plan.members.claim(INJECTED[base]) } : {}),
			};
			helpers.set(base, found);
			if (!shared) {
				found.code = !isInjected(base)
					? HELPERS[base](name, called)
					: base === "injectShowModel"
						? showModelCode(name, called!, core)
						: showChildModelCode(name, core);
			}
		}
		return found;
	};
	/** The helpers the template calls itself, beside those only another helper calls. */
	const templated = new Set<HelperBase>();
	const helper = (base: HelperBase): string => {
		templated.add(base);
		const { name, member = name } = declare(base);
		return member;
	};
	// The binding forms' helpers (ADR-0065), claimed before the template prints, as the class's
	// members are.
	const forms = bindingForms(plan.component);
	const classNames = forms.classCollection ? helper("classNames") : undefined;
	const styleObject = mergesWholeStyle(plan.component) ? helper("styleObject") : undefined;
	const rules = templateRules(plan);
	let server: string | undefined;
	let textCaret: string | undefined;
	let numberText: string | undefined;
	const render = mapElements(plan.component.render, (element) => {
		const model = element.attributes.find(
			(attribute): attribute is ModelAttribute => attribute.kind === "Model",
		);
		if (!model) {
			return element;
		}
		const state = bindingOf(model);
		const binding = bindingById(plan, state);
		const signal = `this.${binding.name}`;
		const ref = element.attributes.find((attribute) => attribute.kind === "Ref");
		let variable: string | undefined;
		const field = () => {
			if (ref && ref.kind === "Ref") {
				return bindingById(plan, ref.binding).name;
			}
			variable ??= claimVariable(plan, `${binding.name}Field`);
			return variable;
		};
		const valueOf = () => {
			const value = element.attributes.find(
				(attribute) =>
					(attribute.kind === "Static" || attribute.kind === "Bound") && attribute.name === "value",
			);
			if (value?.kind === "Bound") {
				return rewriteExpression(value.value, plan.component, rules, "render");
			}
			return JSON.stringify(value?.kind === "Static" && value.value !== true ? value.value : "on");
		};
		const printed: Array<PrintedAttribute> = [];
		const bind = (name: string, code: string) =>
			printed.push({ name, text: `${name}="${angularCode(code, "attribute")}"` });
		const listen = (event: string, statement: string) => {
			const first = writeFirst(element, event);
			if (first) {
				writes.set(first, statement);
			} else {
				printed.push({
					name: `(${event})`,
					text: `(${event})="${angularCode(statement, "event")}"`,
				});
			}
		};
		// The control's write, and what shows the model again where other code may write it back.
		const write = (event: string, statement: string, modifiers?: string) =>
			listen(
				event,
				shownAgain.has(model)
					? `${statement}; ${helper("injectShowModel")}(${field()}, ${signal}${modifiers ? `, ${modifiers}` : ""})`
					: statement,
			);
		const text = model.control === "text" || model.control === "textarea";
		const number = model.control === "number" || model.number === true;
		if ((text || model.control === "number") && (model.trim || number)) {
			const options = [...(model.trim ? ["trim: true"] : []), ...(number ? ["number: true"] : [])];
			const modifiers = `{ ${options.join(", ")} }`;
			const name = field();
			// Only a number field has text it can't read: a half-typed `-` (ADR-0152).
			const halfTyped = model.control === "number" && !isRange(element);
			if (halfTyped) {
				numberText ??= plan.helper("NumberText");
			}
			bind(
				halfTyped ? `[${NUMBER_TEXT_INPUT}]` : "[value]",
				`${helper("modelText")}(${name}, ${signal}(), ${modifiers})`,
			);
			const read = `${helper("writeModelText")}(${signal}, ${name}, ${modifiers})`;
			// Vue trims the field's own text once it is committed.
			const trim = model.trim ? `${name}.value = ${name}.value.trim()` : undefined;
			if (model.lazy) {
				write("change", trim ? `${read}; ${trim}` : read, modifiers);
			} else {
				write("input", read, modifiers);
				if (trim) {
					listen("change", trim);
				}
			}
		} else if (text) {
			// A lazy field writes on `change`; Angular sets its value only when the state changes, as
			// Vue's lazy binding leaves the text the person is still editing.
			bind("[value]", `${signal}()`);
			write(model.lazy ? "change" : "input", `${signal}.set(${field()}.value)`);
		} else if (model.control === "checkbox") {
			const name = field();
			bind("[checked]", `${signal}()`);
			write("change", `${signal}.set(${name}.checked)`);
		} else if (model.control === "radio") {
			const value = valueOf();
			bind("[checked]", `${signal}() === ${value}`);
			write("change", `${signal}.set(${value})`);
		} else if (model.control === "checkbox-group") {
			const value = valueOf();
			const name = field();
			bind("[checked]", `${signal}().includes(${value})`);
			write("change", `${signal}.set(${helper("toggle")}(${signal}(), ${value}, ${name}.checked))`);
		} else {
			// A select's options say whether the state holds their values: Angular's server DOM has
			// no selectedness, so there each also sets `defaultSelected`, the attribute the HTML parser
			// reads it from; in the browser it stays unset, as Vue leaves it. `defaultSelected` comes
			// first: a hydrated option keeps the server's attribute, and Chrome does not mark an option
			// dirty when `selected` sets the selectedness it has already, so removing the attribute
			// after it would deselect the state's option (ADR-0095).
			const multiple = model.control === "select-multiple";
			const name = field();
			// The chosen option's value is one of the options, which a generic component's consumer
			// types: a state of its type parameter (`defineModel<T>`) takes it as `T`, through the
			// template's own cast, since a template writes no `as` (ADR-0068).
			const chosen = multiple ? `${helper("selectedValues")}(${name})` : `${name}.value`;
			write(
				"change",
				`${signal}.set(${generic(plan.component, state) ? `$any(${chosen})` : chosen})`,
			);
			server ??= claimVariable(plan, "onServer");
			if (variable !== undefined) {
				printed.unshift({ name: `#${variable}`, text: `#${variable}` });
			}
			attributes.set(model, printed);
			// Every option of the select, wherever it sits: in a list, a conditional or an
			// `<optgroup>`, its value bound or its text's.
			const withSelected = (option: ElementNode): ElementNode => {
				if (option.tag !== "option") {
					return option;
				}
				const added: Attribute = {
					kind: "Static",
					name: "selected",
					value: true,
					span: option.span,
				};
				const value = optionValue(plan, option, rules, () => helper("optionText"));
				const selected = multiple ? `${signal}().includes(${value})` : `${signal}() === ${value}`;
				options.set(
					added,
					`[defaultSelected]="${angularCode(`${server} && ${selected}`, "attribute")}" [selected]="${angularCode(
						selected,
						"attribute",
					)}"`,
				);
				return { ...option, attributes: [...option.attributes, added] };
			};
			return {
				...element,
				children: element.children.map((child) => mapElements(child, withSelected)),
			};
		}
		// A hydrated field keeps the server's text with the caret before it: a directive the field's
		// `[value]` binding selects puts it after (ADR-0095).
		if (model.control === "textarea") {
			textCaret ??= plan.helper("TextCaret");
		}
		if (variable !== undefined) {
			printed.unshift({ name: `#${variable}`, text: `#${variable}` });
		}
		attributes.set(model, printed);
		return element;
	});
	// A component's `v-model:name`: the child's own model keeps what the child wrote, so the child
	// takes its parent's value again.
	walk(render, {
		enter(node) {
			if (node.kind !== "Component" && node.kind !== "Dynamic") {
				return;
			}
			let variable: string | undefined;
			for (const attribute of node.attributes) {
				if (attribute.kind !== "ModelBinding" || !shownAgain.has(attribute)) {
					continue;
				}
				const { name } = bindingById(plan, bindingOf(attribute));
				const own = node.attributes.find((each) => each.kind === "Ref");
				const printed: Array<PrintedAttribute> = [];
				if (own?.kind === "Ref") {
					variable = bindingById(plan, own.binding).name;
				} else if (variable === undefined) {
					variable = claimVariable(plan, `${name}Child`);
					printed.push({ name: `#${variable}`, text: `#${variable}` });
				}
				const event = `(${attribute.model}Change)`;
				const statement = `${helper("injectShowChildModel")}(${variable}, ${JSON.stringify(attribute.model)}, this.${name})`;
				printed.push({ name: event, text: `${event}="${angularCode(statement, "event")}"` });
				bindings.set(attribute, printed);
			}
		},
	});
	const used = [...helpers.entries()];
	return {
		attributes,
		writes,
		bindings,
		options,
		render,
		...(server === undefined ? {} : { server }),
		...(classNames === undefined ? {} : { classNames }),
		...(styleObject === undefined ? {} : { styleObject }),
		...(textCaret === undefined ? {} : { textCaret }),
		...(numberText === undefined ? {} : { numberText }),
		helpers: used.filter(([base]) => templated.has(base)).map(([, each]) => each),
		support: used.filter(([base]) => !templated.has(base)).map(([, each]) => each),
	};
}

/** Whether a number control is a slider, `type="range"`, which holds no half-typed text. */
function isRange(element: ElementNode): boolean {
	return element.attributes.some(
		(attribute) =>
			attribute.kind === "Static" && attribute.name === "type" && attribute.value === "range",
	);
}

/**
 * The author's listener of the element's event whose template listener the model's write joins,
 * ahead of the listener's own statement: Vue's `vModel*` directives listen in `created`, before
 * the element's own listeners, so the model is written first whatever the attributes' order, and
 * one template listener per event keeps Angular's attributes unique. That is the first listener of
 * the event in the bubble phase, which writes the template listener: alone, or chaining the others,
 * a `once` or `passive` one among them (./listeners.ts). A capture listener runs before the bubble
 * phase at its target, on Vue too, so it keeps its directive.
 */
function writeFirst(element: ElementNode, event: string): EventAttribute | undefined {
	return element.attributes.find(
		(attribute): attribute is EventAttribute =>
			attribute.kind === "Event" && attribute.event === event && !attribute.capture,
	);
}

/** The state a `v-model` binds, a native control's or a component's. */
function bindingOf(model: ModelAttribute | ModelBindingAttribute): BindingId {
	const [reference] = model.value.refs;
	if (reference?.kind !== "Binding") {
		throw new Error("A `v-model` binds no state.");
	}
	return reference.binding;
}

/** HTML's ASCII whitespace, which an option's text value strips at its edges and collapses. */
const ASCII_WHITESPACE = /[\t\n\f\r ]+/g;
const ASCII_EDGES = /^[\t\n\f\r ]+|[\t\n\f\r ]+$/g;

/**
 * The value an option gives its select's model, as Vue's `vModelSelect` reads it: its bound
 * `value`, its static one, or else its text, which is an option's value without the attribute.
 * HTML strips and collapses the text's ASCII whitespace: a static text here, a text with an
 * interpolation through `optionText` as it renders.
 */
function optionValue(
	plan: Plan,
	option: ElementNode,
	rules: ReturnType<typeof templateRules>,
	optionText: () => string,
): string {
	const value = option.attributes.find(
		(attribute) =>
			(attribute.kind === "Static" || attribute.kind === "Bound") && attribute.name === "value",
	);
	if (value?.kind === "Bound") {
		return rewriteExpression(value.value, plan.component, rules, "render");
	}
	if (value?.kind === "Static") {
		return JSON.stringify(value.value === true ? "" : value.value);
	}
	const [only] = option.children;
	if (option.children.length === 1 && only?.kind === "Text") {
		return JSON.stringify(only.value.replaceAll(ASCII_EDGES, "").replaceAll(ASCII_WHITESPACE, " "));
	}
	const parts = option.children.flatMap((child) => {
		if (child.kind === "Text") {
			return [JSON.stringify(child.value)];
		}
		if (child.kind === "Interpolation") {
			// `{{ }}` renders `null` and `undefined` as no text.
			return [`((${rewriteExpression(child.value, plan.component, rules, "render")}) ?? "")`];
		}
		return [];
	});
	return `${optionText()}(${['""', ...parts].join(" + ")})`;
}

/** Whether a binding's declared type names a type parameter of its component (ADR-0068). */
function generic(component: UfComponent, binding: BindingId): boolean {
	const parameters = new Set(component.typeParameters?.map(({ name }) => name));
	if (!parameters.size) {
		return false;
	}
	const item = component.setup.find((each) => "binding" in each && each.binding === binding);
	const type = item && "type" in item ? item.type : undefined;
	return type !== undefined && [...typeNames(type)].some((name) => parameters.has(name));
}

/** A template variable's name, free beside the class's members and the lists' variables. */
function claimVariable(plan: Plan, base: string): string {
	let name = plan.members.claim(base);
	while (plan.loopNames.has(name)) {
		name = plan.members.claim(base);
	}
	return name;
}

/** The render tree with each element replaced by what `map` makes of it, children first. */
function mapElements<T extends { kind: string }>(
	node: T,
	map: (element: ElementNode) => ElementNode,
): T {
	const visit = (value: unknown): unknown => {
		if (Array.isArray(value)) {
			return value.map(visit);
		}
		if (typeof value !== "object" || value === null) {
			return value;
		}
		if ((value as { kind?: string }).kind === "Element") {
			const element = value as ElementNode;
			return map({ ...element, children: element.children.map((child) => visit(child) as never) });
		}
		const copy: Record<string, unknown> = {};
		for (const [key, child] of Object.entries(value)) {
			copy[key] = CHILD_KEYS.has(key) ? visit(child) : child;
		}
		return copy;
	};
	return visit(node) as T;
}

/** The keys under which a render node, a branch or a fill holds render nodes. */
const CHILD_KEYS = new Set(["children", "branches", "body", "fills", "fallback"]);
