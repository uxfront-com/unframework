// `v-model` on a form control as Solid writes it (ADR-0054): the control's state as a prop, and
// the listener that writes it back, Vue's events for each control.
//
// - A text field and a `<textarea>`: `value` and `onInput`, which Solid 2's server writes as a
//   textarea's text; a `<select>`: each option's `selected` (src/render.ts), and `onChange`;
//   in the browser, `selectOptions` from the `ref` (below), which selects none where no option
//   holds the state.
// - A checkbox: `checked` and `onChange`; a radio: `checked={plan() === "monthly"}`, and
//   `onChange` writes its value.
// - Checkboxes into an array: `checked={drinks().includes("tea")}`, and `onChange` writes
//   `toggle(drinks(), "tea", checked)`; a `<select multiple>`: each option's `selected`
//   (src/render.ts), and `onChange` writes `selectedValues(select)` (`model-array`, emulated).
// - A number or range input, and the `trim`, `lazy` and `number` modifiers: the initial value, and
//   `ref={modelText(…)}`, which reproduces Vue's `vModelText`, its focus rules included
//   (`model-modifiers`, emulated). A plain text field whose text may differ from its model prints
//   the same (`modelEvent`, src/listeners.ts).
// - That initial value is written once (ADR-0148), since Solid 2 writes a `value` prop again
//   whenever another attribute of the element changes, over what the user is typing:
//   `value={/* @static */ untrack(name)}`, which Solid's compiler takes out of the element's
//   effect. An element with a spread applies even a static prop again, so there only the server
//   writes it, `{...(isServer ? { value: untrack(name) } : {})}`, and `modelText` shows it in the
//   browser. A range input keeps `value={untrack(level)}`: a static one is written before a bound
//   `max`, which would clamp it. For the same reason it prints after a bound `min`, `max` or `step`
//   (ADR-0170, codegen's `writesInOrder`).
// - A checkbox, a radio or a `<select>` whose model may be written back within its own event does the
//   same (ADR-0169, src/write-backs.ts), since Solid 2 warns that the person's input was lost where
//   it writes a bound value again: `checked={/* @static */ untrack(agreed)}`, or on the server alone
//   beside a spread, which `modelChecked` keeps in step from the `ref`; each option's `selected`
//   once, which `selectOptions` does.
// - A value that may be `null` or `undefined` shows as no text: `value={name() ?? ""}`.
// - Options another component renders, which the `<select>` cannot mark, are selected by an
//   `selectOptions` helper from the `ref`: once they are rendered, as the state changes, and as
//   options come and go. A single `<select>` calls it with marked options too: Vue's
//   `vModelSelect` selects none (`selectedIndex` -1) where no option holds the state, also once
//   the options change, where the browser would select the first.
// - A helper that needs the element (`modelText`, `modelChecked`, `selectOptions`) is called from the element's
//   own `ref` callback where it has one (a template ref, an added listener): one `ref` an element.
// - An element's own listener of the event its `v-model` listens to runs after the write, in the
//   same event prop or from the `ref` callback (ADR-0146, src/listeners.ts).
import { expressionCode, js, jsxBinding, jsxExpression } from "@unframework.dev/codegen";
import type { ImportSet, JsxContext } from "@unframework.dev/codegen";
import type { ElementNode, Expression, ModelAttribute, UfComponent } from "@unframework.dev/ir";

import { genericModelType } from "./generics.ts";
import { modelEvent, staticType } from "./listeners.ts";
import { unmarkedOptions } from "./render.ts";
import type { SolidCode } from "./setup.ts";
import { printHelper } from "./shared-names.ts";
import type { SharedHelpers } from "./shared-names.ts";
import { writtenBack } from "./write-backs.ts";

type AstExpression = Parameters<typeof js.callExpression>[0];
type JsxAttribute = ReturnType<typeof js.jsxAttribute>;
type JsxAttributeItem = JsxAttribute | ReturnType<typeof js.jsxSpreadAttribute>;

/**
 * The helpers a file's `v-model`s call, each claimed when first used: inline, or imported from
 * `_unframework/` where the file shares them (ADR-0121).
 */
export class ModelHelpers {
	readonly #imports: ImportSet;
	readonly #shared: SharedHelpers | undefined;
	#event: string | undefined;
	#toggle: string | undefined;
	#selectedValues: string | undefined;
	#modelChecked: string | undefined;
	#modelText: string | undefined;
	#select: string | undefined;
	#selectOptions: string | undefined;
	#textCaret: string | undefined;

	constructor(imports: ImportSet, shared?: SharedHelpers) {
		this.#imports = imports;
		this.#shared = shared;
	}

	/** The name of a listener's event parameter. */
	event(): string {
		return (this.#event ??= this.#imports.claim("event"));
	}

	/** The name of a `ref` callback's `<select>` parameter. */
	select(): string {
		return (this.#select ??= this.#imports.claim("select"));
	}

	selectOptions(): string {
		return (this.#selectOptions ??= this.#imports.claim("selectOptions"));
	}

	/** `isServer`'s local name. */
	isServer(): string {
		return this.#imports.add("@solidjs/web", "isServer");
	}

	/** A Solid import's local name. */
	solid(name: string): string {
		return this.#imports.add("solid-js", name);
	}

	/** The `ref` callback that puts a bound `<textarea>`'s caret after its text (ADR-0095). */
	textCaret(): string {
		return (this.#textCaret ??= this.#imports.claim("textCaret"));
	}

	toggle(): string {
		return (this.#toggle ??= this.#imports.claim("toggle"));
	}

	selectedValues(): string {
		return (this.#selectedValues ??= this.#imports.claim("selectedValues"));
	}

	modelChecked(): string {
		return (this.#modelChecked ??= this.#imports.claim("modelChecked"));
	}

	modelText(): string {
		return (this.#modelText ??= this.#imports.claim("modelText"));
	}

	/** The helpers' code, in the order they print. */
	helpers(): Array<string> {
		const helpers: Array<string> = [];
		if (this.#modelChecked) {
			helpers.push(
				...printHelper(this.#shared, "modelChecked", this.#modelChecked, (name) =>
					modelCheckedHelperCode(name, this.solid("createRenderEffect")),
				),
			);
		}
		if (this.#modelText) {
			helpers.push(
				...printHelper(this.#shared, "modelText", this.#modelText, (name) =>
					modelTextHelperCode(name, this.solid("createRenderEffect")),
				),
			);
		}
		if (this.#toggle) {
			helpers.push(toggleHelperCode(this.#toggle));
		}
		if (this.#textCaret) {
			helpers.push(textCaretHelperCode(this.#textCaret));
		}
		if (this.#selectedValues) {
			helpers.push(selectedValuesHelperCode(this.#selectedValues));
		}
		if (this.#selectOptions) {
			helpers.push(
				...printHelper(this.#shared, "selectOptions", this.#selectOptions, (name) =>
					selectOptionsHelperCode(name, {
						createEffect: this.solid("createEffect"),
						onCleanup: this.solid("onCleanup"),
					}),
				),
			);
		}
		return helpers;
	}
}

/** What a `v-model`'s listener writes, where `modelText` does not listen for it. */
export interface ModelWrite {
	/** The event it listens to. */
	event: "input" | "change";
	/** The write, given how it reads the control: `setAgreed(event.currentTarget.checked)`. */
	code(control: string): string;
	/** Whether it reads the control: a radio's writes the radio's own value. */
	readsControl: boolean;
	/** The control's bound `value`, where the write reads it. */
	value: Expression | undefined;
}

/** The write of an element's `v-model`, or none where it has none, or `modelText` does it. */
export function modelWrite(
	element: ElementNode,
	context: JsxContext,
	code: SolidCode,
	helpers: ModelHelpers,
): ModelWrite | undefined {
	const attribute = element.attributes.find(
		(each): each is ModelAttribute => each.kind === "Model",
	);
	const [ref] = attribute?.value.refs ?? [];
	const event = attribute && modelEvent(attribute, element, context.component);
	if (!event || ref?.kind !== "Binding") {
		return undefined;
	}
	const { control, value } = attribute;
	const setter = code.setter(ref.binding)!;
	const writes = (written: (control: string) => string, readsControl = true): ModelWrite => ({
		event,
		code: (read) => `${setter}(${written(read)})`,
		readsControl,
		value: control === "radio" || control === "checkbox-group" ? boundValue(element) : undefined,
	});
	switch (control) {
		case "text":
		case "textarea":
			return writes((read) => `${read}.value`);
		case "select": {
			// A model of a generic component's type parameter (`defineModel<T>`) takes the chosen
			// option's value as `T`: it is one of the options, which the consumer's `T` types (ADR-0068).
			const generic = genericModelType(context.component, ref.binding);
			return writes((read) => `${read}.value${generic ? ` as ${generic}` : ""}`);
		}
		case "checkbox":
			return writes((read) => `${read}.checked`);
		case "radio":
			return writes(() => ownCode(element, context), false);
		case "checkbox-group":
			return writes(
				(read) =>
					`${helpers.toggle()}(${expressionCode(value, context)}, ${ownCode(element, context)}, ${read}.checked)`,
			);
		case "select-multiple":
			return writes((read) => `${helpers.selectedValues()}(${read})`);
		case "number":
			throw new Error("A number control prints through modelText.");
		default:
			return control satisfies never;
	}
}

/**
 * An element's `v-model`: see the module comment. `carried` where the element's own `ref` callback
 * calls the helpers, and `spreads` where the element prints a spread of what its consumer passes.
 * `listen` prints the event prop of its write.
 */
export function modelAttribute(
	attribute: ModelAttribute,
	element: ElementNode,
	context: JsxContext,
	code: SolidCode,
	helpers: ModelHelpers,
	carried: boolean,
	spreads: boolean,
	listen: (write: ModelWrite) => Array<JsxAttributeItem>,
): Array<JsxAttributeItem> {
	const [ref] = attribute.value.refs;
	if (ref?.kind !== "Binding") {
		throw new Error("A v-model binds a binding's value: invalid IR.");
	}
	const binding = jsxBinding(ref.binding, context);
	const setter = code.setter(ref.binding)!;
	const value = () => jsxExpression(attribute.value, context, "operand");
	// A value that may be `null` or `undefined` shows as no text, as Vue's `vModelText` writes it.
	const nullish = mayBeNullish(context.component, ref.binding);
	const text = (expression: AstExpression) =>
		nullish ? js.logicalExpression("??", expression, js.stringLiteral("")) : expression;
	if (!modelEvent(attribute, element, context.component)) {
		// The field's initial value, which the server renders; `modelText` keeps it in step after.
		const initial = `${helpers.solid("untrack")}(${binding.name})${nullish ? ' ?? ""' : ""}`;
		const shown =
			staticType(element) === "range"
				? prop("value", context.placeholders.expression(initial))
				: firstValue("value", initial, spreads, context, helpers);
		// The element's own `ref` callback calls the helper's where it has one (src/listeners.ts).
		const call = modelTextCall(attribute, binding.name, setter, helpers);
		const bound = carried
			? []
			: [
					prop(
						"ref",
						context.placeholders.expression(
							attribute.control === "textarea" ? `[${call}, ${helpers.textCaret()}]` : call,
						),
					),
				];
		return [shown, ...bound];
	}
	// Options another component, a slot or a row renders are not marked: the browser selects them
	// (`selectOptions`), from the element's own `ref` callback where it has one. A single
	// `<select>` calls it with marked options too (see the module comment).
	const selection = () => {
		if (carried) {
			return [];
		}
		if (!selectsOptions(attribute, element, context.component)) {
			return [];
		}
		return [
			prop("ref", context.placeholders.expression(`${helpers.selectOptions()}(${binding.name})`)),
		];
	};
	const listener = listen(modelWrite(element, context, code, helpers)!);
	// The control's `checked`, bound, or written once with `modelChecked` keeping it in step.
	const checked = (bound: () => AstExpression): Array<JsxAttributeItem> => {
		if (!writtenBack(element, context.component)) {
			return [prop("checked", bound()), ...listener];
		}
		const read = checkedRead(attribute, element, context);
		return [
			firstValue("checked", `${helpers.solid("untrack")}(${read})`, spreads, context, helpers),
			...listener,
			...(carried
				? []
				: [prop("ref", context.placeholders.expression(`${helpers.modelChecked()}(${read})`))]),
		];
	};
	switch (attribute.control) {
		case "text":
			return [prop("value", text(value())), ...listener];
		case "textarea":
			return [
				// Solid 2's server writes a `<textarea>`'s `value` as its text, as Vue renders it, and the
				// browser sets its value.
				prop("value", text(value())),
				...listener,
				// A hydrated field keeps the server's text, with the caret before it (ADR-0095).
				...(carried ? [] : [prop("ref", js.identifier(helpers.textCaret()))]),
			];
		case "select":
			// Each option is `selected` where it holds the state's value (src/render.ts): Solid's
			// server writes a `<select>`'s `value` as an attribute.
			return [...listener, ...selection()];
		case "checkbox":
			return checked(value);
		case "radio":
			return checked(() => js.binaryExpression("===", value(), own(element, context)));
		case "checkbox-group":
			return checked(() =>
				js.callExpression(js.memberExpression(value(), "includes"), [own(element, context)]),
			);
		case "select-multiple":
			return [...selection(), ...listener];
		case "number":
			throw new Error("A number control prints through modelText.");
		default:
			return attribute.control satisfies never;
	}
}

/** A control's first `value` or `checked`, written once (ADR-0148): see the module comment. */
function firstValue(
	name: "value" | "checked",
	initial: string,
	spreads: boolean,
	context: JsxContext,
	helpers: ModelHelpers,
): JsxAttributeItem {
	if (spreads) {
		return js.jsxSpreadAttribute(
			context.placeholders.expression(`${helpers.isServer()} ? { ${name}: ${initial} } : {}`),
		);
	}
	return prop(name, context.placeholders.expression(`/* @static */ ${initial}`));
}

/** How a checkbox or a radio reads whether it's checked: `agreed`, or `() => plan() === "yearly"`. */
function checkedRead(attribute: ModelAttribute, element: ElementNode, context: JsxContext): string {
	const [ref] = attribute.value.refs;
	if (attribute.control === "checkbox" && ref?.kind === "Binding") {
		return jsxBinding(ref.binding, context).name;
	}
	const value = expressionCode(attribute.value, context);
	const own = ownCode(element, context);
	return attribute.control === "radio"
		? `() => ${value} === ${own}`
		: `() => ${value}.includes(${own})`;
}

/**
 * Whether `selectOptions` sets a `<select>`'s choice: a single one always, for the choice of none,
 * and a multiple one where it can't mark some options, or marks them once (ADR-0169).
 */
function selectsOptions(
	attribute: ModelAttribute,
	element: ElementNode,
	component: UfComponent,
): boolean {
	return (
		attribute.control === "select" ||
		(attribute.control === "select-multiple" &&
			(unmarkedOptions(element.children) || writtenBack(element, component)))
	);
}

/**
 * What a `v-model` puts in its element's `ref` (src/listeners.ts), where the element has a `ref`
 * of its own: `modelText`'s binding, the caret of a `<textarea>`, `modelChecked`'s state or
 * `selectOptions`' selection, each a `ref` callback or a factory's call that returns one; none for any other `v-model`.
 */
export function modelRef(
	element: ElementNode,
	context: JsxContext,
	code: SolidCode,
	helpers: ModelHelpers,
): Array<string> | undefined {
	const attribute = element.attributes.find(
		(each): each is ModelAttribute => each.kind === "Model",
	);
	const [ref] = attribute?.value.refs ?? [];
	if (!attribute || ref?.kind !== "Binding") {
		return undefined;
	}
	const { name } = jsxBinding(ref.binding, context);
	const caret = attribute.control === "textarea" ? [helpers.textCaret()] : [];
	if (!modelEvent(attribute, element, context.component)) {
		return [modelTextCall(attribute, name, code.setter(ref.binding)!, helpers), ...caret];
	}
	if (caret.length) {
		return caret;
	}
	if (attribute.control === "select" || attribute.control === "select-multiple") {
		return selectsOptions(attribute, element, context.component)
			? [`${helpers.selectOptions()}(${name})`]
			: undefined;
	}
	return writtenBack(element, context.component)
		? [`${helpers.modelChecked()}(${checkedRead(attribute, element, context)})`]
		: undefined;
}

/**
 * The `ref` callback that puts a bound `<textarea>`'s caret after its text (ADR-0095): once
 * hydrated, the field keeps the server's text with the caret before it, where a client render
 * sets the text of an empty field and leaves the caret after it. It empties the field and sets
 * its text again, as ADR-0060 has React do, which fires no event (`setSelectionRange` would fire
 * `select`). In a client render the caret is there already.
 */
function textCaretHelperCode(name: string): string {
	return `/** Puts a field's caret after its text, as setting the text of an empty field leaves it. */
function ${name}(field: HTMLTextAreaElement) {
  const text = field.value;
  field.value = "";
  field.value = text;
}`;
}

/** `modelText(name, setName, { trim: true })`: the `ref` callback of a field's `v-model`. */
function modelTextCall(
	attribute: ModelAttribute,
	name: string,
	setter: string,
	helpers: ModelHelpers,
): string {
	const options = [
		...(attribute.trim ? ["trim: true"] : []),
		...(attribute.lazy ? ["lazy: true"] : []),
		...(attribute.number || attribute.control === "number" ? ["number: true"] : []),
	];
	return `${helpers.modelText()}(${name}, ${setter}, { ${options.join(", ")} })`;
}

/**
 * Whether a state or a model may hold `null` or `undefined`, by what the source writes: its type
 * argument names either, or it has no initial value, or its initial value is either.
 */
function mayBeNullish(component: UfComponent, id: string): boolean {
	const item = component.setup.find((each) => "binding" in each && each.binding === id);
	if (item?.kind === "State") {
		if (named(item.type) || !item.initial) {
			return true;
		}
		return !item.type && /^(?:null|undefined)$/.test(item.initial.code.trim());
	}
	if (item?.kind === "Model") {
		return named(item.type) || (!item.default && !item.required);
	}
	return false;
}

/** Whether a type names `null` or `undefined`. */
function named(type: { code: string } | undefined): boolean {
	return type !== undefined && /\b(?:null|undefined)\b/.test(type.code);
}

/** `name={expression}`. */
function prop(name: string, expression: AstExpression): JsxAttribute {
	return js.jsxAttribute(name, js.jsxExpressionContainer(expression));
}

/** A checkbox's or a radio's own value: its `value` attribute, or `"on"`, as the DOM's. */
function own(element: ElementNode, context: JsxContext): AstExpression {
	return context.placeholders.expression(ownCode(element, context), "operand");
}

/** {@link own} as code. */
function ownCode(element: ElementNode, context: JsxContext): string {
	const bound = boundValue(element);
	if (bound) {
		return expressionCode(bound, context);
	}
	const written = element.attributes.find(
		(attribute) => attribute.kind === "Static" && attribute.name === "value",
	);
	const value = written?.kind === "Static" ? written.value : "on";
	return JSON.stringify(value === true ? "" : value);
}

/** The expression a control's `value` is bound to, or none. */
function boundValue(element: ElementNode): Expression | undefined {
	const bound = element.attributes.find(
		(attribute) => attribute.kind === "Bound" && attribute.name === "value",
	);
	return bound?.kind === "Bound" ? bound.value : undefined;
}

/**
 * The `modelText` helper, shared in `_unframework/` (ADR-0121) or inline (emulated
 * `model-modifiers`, ADR-0054): Vue's `vModelText`, as a field's `ref`. The server renders the
 * field's initial value, and the helper shows it in a field the browser renders: a hydrated one is
 * in the page already, and keeps its text (ADR-0148). The helper writes what the user types,
 * trimmed or cast as Vue's `looseToNumber` casts it, on `input` or, when lazy, on `change`, and a
 * trimmed or number field shows that text, trimmed or cast, once it changes; it shows each new
 * value of the state (no text for `null` or `undefined`), except where the text already reads as
 * it, or while the user is typing in a trimmed field what it reads as trimmed.
 */
export function modelTextHelperCode(name: string, createRenderEffect: string): string {
	return `/** Binds a text field to a signal as Vue's \`vModelText\` does: see its modifiers. */
function ${name}<T extends string | number | null | undefined>(
  value: () => T | undefined,
  setValue: (value: T) => void,
  modifiers: { trim?: boolean; lazy?: boolean; number?: boolean },
): (field: HTMLInputElement | HTMLTextAreaElement) => void {
  const cast = (text: string): string | number => {
    const number = Number.parseFloat(text);
    return Number.isNaN(number) ? text : number;
  };
  let bound: HTMLInputElement | HTMLTextAreaElement | undefined;
  // Created here, as the \`ref\` is evaluated: Solid 2 creates no computation in a \`ref\` callback.
  ${createRenderEffect}(
    () => value() ?? "",
    (next) => {
      const field = bound;
      if (!field) return;
      const shown =
        modifiers.number && !/^0\\d/.test(field.value) ? cast(field.value) : field.value;
      if (shown === next) return;
      const typing = document.activeElement === field && field.type !== "range";
      if (typing && modifiers.trim && field.value.trim() === next) return;
      field.value = String(next);
    },
  );
  return (field) => {
    bound = field;
    if (!field.isConnected) field.value = String(value() ?? "");
    field.addEventListener(modifiers.lazy ? "change" : "input", () => {
      const text = modifiers.trim ? field.value.trim() : field.value;
      setValue((modifiers.number ? cast(text) : text) as T);
    });
    if (modifiers.trim || modifiers.number) {
      field.addEventListener("change", () => {
        const text = modifiers.trim ? field.value.trim() : field.value;
        field.value = String(modifiers.number ? cast(text) : text);
      });
    }
  };
}`;
}

/**
 * The `modelChecked` helper, shared in `_unframework/` (ADR-0121) or inline: a checkbox's or a
 * radio's `checked` as the `ref` of a control whose model may be written back within its own event
 * (ADR-0169). It sets `checked` after each flush that wrote the model. As with `modelText`, a field
 * the browser renders gets its first state here, and a hydrated one is in the page already and
 * keeps its own.
 */
export function modelCheckedHelperCode(name: string, createRenderEffect: string): string {
	return `/** Shows a checkbox's or a radio's state as its model is written, also back to what it was. */
function ${name}(checked: () => boolean): (field: HTMLInputElement) => void {
  let bound: HTMLInputElement | undefined;
  // Created here, as the \`ref\` is evaluated: Solid 2 creates no computation in a \`ref\` callback.
  ${createRenderEffect}(checked, (next) => {
    if (bound) bound.checked = next;
  });
  return (field) => {
    bound = field;
    if (!field.isConnected) field.checked = checked();
  };
}`;
}

/** The inline `toggle` helper (emulated `model-array`): a checkbox's value added or removed. */
function toggleHelperCode(name: string): string {
	return `/** The values with \`value\` added when \`checked\`, and removed otherwise. */
function ${name}<T>(values: readonly T[], value: T, checked: boolean): T[] {
  return checked ? [...values, value] : values.filter((each) => each !== value);
}`;
}

/** The inline `selectedValues` helper (emulated `model-array`): a `<select multiple>`'s values. */
function selectedValuesHelperCode(name: string): string {
	return `/** The values of a \`<select multiple>\`'s selected options, in their order. */
function ${name}(select: HTMLSelectElement): string[] {
  return Array.from(select.selectedOptions, (option) => option.value);
}`;
}

/**
 * The `selectOptions` helper, shared in `_unframework/` (ADR-0121) or inline (emulated
 * `model-array` and `two-way-binding` where the options are another component's): each option
 * selected where it holds the state, or where the state's array holds it, and none where no option
 * holds a single value (`selectedIndex` -1), as Vue's `vModelSelect` sets them, once they are
 * rendered, as the state changes, and as options come and go or change their value, or their text,
 * which is the value of an option without one. Values are compared as strings, as Vue's
 * `looseEqual` compares an option's value with them.
 */
export function selectOptionsHelperCode(
	name: string,
	solid: { createEffect: string; onCleanup: string },
): string {
	return `/**
 * The \`ref\` of a \`<select>\` whose options that hold \`value\`, or a value of it for an array, it
 * selects, and none where none holds it: as the value changes, and as options come and go.
 */
function ${name}(value: () => unknown): (select: HTMLSelectElement) => void {
  let bound: HTMLSelectElement | undefined;
  let observer: MutationObserver | undefined;
  const choose = (current: unknown) => {
    const select = bound;
    if (!select) return;
    if (!Array.isArray(current)) {
      // \`selectedIndex\` -1 where no option holds it: unselecting each one selects the first.
      select.selectedIndex = [...select.options].findIndex(
        (option) => option.value === String(current),
      );
      return;
    }
    const values = new Set(current.map(String));
    for (const option of select.options) option.selected = values.has(option.value);
  };
  // Created here, as the \`ref\` is evaluated: Solid 2 creates no computation in a \`ref\` callback.
  ${solid.createEffect}(value, choose);
  ${solid.onCleanup}(() => observer?.disconnect());
  return (select) => {
    bound = select;
    observer = new MutationObserver(() => choose(value()));
    observer.observe(select, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: ["value"],
    });
  };
}`;
}
