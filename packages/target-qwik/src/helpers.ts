// Qwik's helpers for emulated capabilities (ADR-0033) that it shares in the output tree's
// `_unframework/` (ADR-0121), or prints inline where the emit has no shared modules: each printer
// takes the helper's name, so the shared module and the inline copy are one text.

/**
 * `child-root-scope`: the scope attributes a component's styled parents pass it (ADR-0063),
 * which its root carries. Their names are the parents' ids, which the component cannot know, so
 * it picks the props' `data-uf-*` keys by name, each with the empty value the parent passes: a
 * rest spread alone would also pass on the props the output leaves unread.
 */
export function scopeAttributesHelper(name: string): string {
	return `/** The scope attributes of the styled parents that render this component, for its root. */
function ${name}(props: object): Record<string, ""> {
  const scope: Record<string, ""> = {};
  for (const key of Object.keys(props)) {
    if (key.startsWith("data-uf-")) scope[key] = "";
  }
  return scope;
}`;
}

/**
 * `styleObject`: a style bound to a value as an object, where an object spread merges it
 * (ADR-0065). Raw, so the regular expressions keep their escapes.
 */
export function styleObjectHelper(name: string): string {
	return String.raw`/**
 * A style bound to a value as an object, which a merge spreads: a declaration list splits as
 * Vue's parseStringStyle splits it, with camel-case keys.
 */
function ${name}(style: object | string | null | undefined): Record<string, string> {
  if (typeof style !== "string") return { ...style };
  const object: Record<string, string> = {};
  for (const declaration of style.replace(/\/\*[^]*?\*\//g, "").split(/;(?![^(]*\))/g)) {
    const [property, value] = declaration.split(/:([^]+)/);
    const key = property!.trim();
    // A property is a custom property or a CSS identifier: anything else would reach the markup.
    if (value === undefined || !/^(?:--[^\s"'<>&;:]+|-?[A-Za-z_][\w-]*)$/.test(key)) continue;
    // A standard name is case-insensitive, as the browser reads it: COLOR is color.
    const camel = key.toLowerCase().replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    object[key.startsWith("--") ? key : camel] = value.trim();
  }
  return object;
}`;
}

/** The names the `fallthrough` helpers read from Qwik. */
export interface ListenerImports {
	/** Qwik's `QRLEventHandlerMulti`: a QRL, or a list of them, as a consumer passes it. */
	multi: string;
	/** Qwik's own test for a `sync$`, the only one that holds on a resumed page (ADR-0171). */
	isSync: string;
}

/**
 * `fallthrough`: the consumer's listeners of an event the element listens to itself
 * (./listeners.ts). `syncs` picks its `sync$` listeners, which the loader runs as it dispatches
 * the event, and `run` calls the others after the element's own. `NoInfer`, since the props of a
 * root of several tags type the listener as each tag's: the element's own type decides.
 */
export function listenersHelper(
	{ syncs, run }: { syncs: string; run: string },
	{ multi, isSync }: ListenerImports,
): string {
	return [
		"/**",
		" * The `sync$` listeners among those a consumer passed for an event. They go before the `$`",
		" * handler of the element, so Qwik runs them, and their `preventDefault()`, as it dispatches",
		" * the event.",
		" */",
		`function ${syncs}<E extends Event, El>(`,
		`  listeners: NoInfer<${multi}<E, El>>,`,
		`): Array<${multi}<E, El>> {`,
		`  if (Array.isArray(listeners)) return listeners.flatMap((each) => ${syncs}<E, El>(each));`,
		`  return ${isSync}(listeners) ? [listeners] : [];`,
		"}",
		"",
		"/**",
		" * Runs the other listeners a consumer passed for an event, in order, after the element's own.",
		" * None waits for the one before, so an ancestor's listener of the event runs after them all.",
		" */",
		`function ${run}<E extends Event, El>(`,
		`  listeners: NoInfer<${multi}<E, El>>,`,
		"  event: E,",
		"  element: El,",
		"): void {",
		"  if (Array.isArray(listeners)) {",
		`    for (const each of listeners) ${run}(each, event, element);`,
		`  } else if (!${isSync}(listeners)) {`,
		"    void listeners?.(event, element);",
		"  }",
		"}",
	].join("\n");
}

/** `nextTick`: Qwik has none, so a promise resolves once it has rendered (ADR-0033). */
export function nextTickHelper(name: string): string {
	return [
		"/**",
		" * Resolves once Qwik has rendered the writes made before it: Qwik renders them in a microtask,",
		" * so they are in the DOM by the next task.",
		" */",
		`function ${name}(): Promise<void> {`,
		"  return new Promise((resolve) => setTimeout(resolve));",
		"}",
	].join("\n");
}

/**
 * `modelText`: a text control's `v-model` modifiers and cast, as Vue's `vModelText` (ADR-0054).
 * `shown` gives no value for a field that reads as `""` and is to keep its text (ADR-0152): the
 * browser reads a half-typed `-` so, and Qwik, which compares with the prop it set last, never with
 * the field, would set that `""` and wipe the sign.
 */
export function modelTextHelper(name: string, modifiers: string, committed: string): string {
	return [
		"/** The lazy fields whose text is written to their model, until the next edit: no draft to keep. */",
		`const ${committed} = new WeakSet<Element>();`,
		"",
		"/**",
		" * A text control's `v-model` as Vue's `vModelText` runs it: `read` is what the control's text",
		" * writes, trimmed with `trim` and cast with `number` as `looseToNumber` does; `shown` is the text",
		" * the control shows for a value, which keeps the person's own text while it is focused and",
		" * reads as the value (`trim`), holds text not yet written (`lazy`), or casts to it. It is",
		' * `undefined`, which leaves the control alone, where that text reads as `""`: a half-typed `-`.',
		" */",
		`const ${name} = {`,
		`  read<T>(element: HTMLInputElement | HTMLTextAreaElement, modifiers: ${modifiers}): T {`,
		`    if (modifiers.lazy && !${committed}.has(element)) {`,
		`      ${committed}.add(element);`,
		`      element.addEventListener("input", () => ${committed}.delete(element), { once: true });`,
		"    }",
		"    return this.cast(element, modifiers);",
		"  },",
		`  cast<T>(element: HTMLInputElement | HTMLTextAreaElement, modifiers: ${modifiers}): T {`,
		"    const text = modifiers.trim ? element.value.trim() : element.value;",
		"    const number = Number.parseFloat(text);",
		"    // The state's type: where the text is no number, Vue writes the text, as here.",
		"    return (modifiers.number && !Number.isNaN(number) ? number : text) as T;",
		"  },",
		"  shown(",
		"    element: HTMLInputElement | HTMLTextAreaElement | undefined,",
		"    value: unknown,",
		`    modifiers: ${modifiers},`,
		"  ): string | undefined {",
		'    const text = value == null ? "" : String(value);',
		"    if (!element) return text;",
		'    const own = element.value === "" ? undefined : element.value;',
		"    if (element.value === text) return own;",
		'    if (element === document.activeElement && element.type !== "range") {',
		`      const draft = modifiers.lazy && !${committed}.has(element);`,
		"      if (draft || (modifiers.trim && element.value.trim() === text)) {",
		"        return own;",
		"      }",
		"    }",
		"    if (modifiers.number && this.cast(element, modifiers) === value) return own;",
		"    return text;",
		"  },",
		"};",
		"",
		"/** The modifiers of a text control's `v-model`. */",
		`interface ${modifiers} {`,
		"  trim?: boolean;",
		"  lazy?: boolean;",
		"  number?: boolean;",
		"}",
	].join("\n");
}

/**
 * `modelCopies`: a text control whose one `v-model` is printed more than once, in a list or in a
 * slot the child repeats (ADR-0154). Only the focused copy keeps its own text. A `value` is worked
 * out before Qwik says which copy it is for, so `shown` gives every copy the same one, and `show`,
 * called by the `ref`, which does know its copy and runs on every render, sets the others.
 */
export function modelCopiesHelper(name: string, modelText: string, modifiers: string): string {
	return `/**
 * The text of a control that one \`v-model\` prints more than once (ADR-0154): the copy the person
 * types in keeps its own text, as \`modelText\` says, and every other copy shows the model.
 */
const ${name} = {
  /** What Qwik sets on every copy: nothing while the focused one keeps text of its own. */
  shown(
    copies: ReadonlySet<HTMLInputElement | HTMLTextAreaElement>,
    value: unknown,
    modifiers: ${modifiers},
  ): string | undefined {
    const text = ${modelText}.shown(undefined, value, modifiers);
    const copy = [...copies].find((each) => this.focused(each));
    return copy && ${modelText}.shown(copy, value, modifiers) !== text ? undefined : text;
  },
  /** Adds a copy, and shows it the model unless the person types in it. */
  show<T extends HTMLInputElement | HTMLTextAreaElement>(
    copies: Set<T>,
    copy: T,
    value: unknown,
  ): void {
    copies.add(copy);
    // Qwik's server render calls a ref too, with no DOM: there the \`value\` alone shows the model.
    if (typeof document === "undefined" || this.focused(copy)) return;
    const text = ${modelText}.shown(undefined, value, {});
    if (text !== undefined && copy.value !== text) copy.value = text;
  },
  focused(copy: HTMLInputElement | HTMLTextAreaElement): boolean {
    if (typeof document === "undefined") return false;
    return (copy.getRootNode() as Document | ShadowRoot).activeElement === copy;
  },
};`;
}

/**
 * `showModel`: a control whose model the component's own code may write back (ADR-0153). Qwik
 * compares the new prop with the last one, never with the control, and both writes land before one
 * render, so a task sets the control on each write.
 */
export function showModelHelper(name: string, modelText: string, modifiers: string): string {
	return `/**
 * Shows the control the person changed last its model, which other code may have written back to
 * the value Qwik set last (ADR-0153). Text goes through \`modelText\`.
 */
function ${name}(
  control: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | undefined,
  value: unknown,
  modifiers: ${modifiers} = {},
): void {
  if (!control) return;
  const values: unknown[] = Array.isArray(value) ? value : [value];
  const holds = (text: string) => values.some((each) => String(each) === text);
  if ("options" in control) {
    for (const option of control.options) {
      const selected = holds(option.value);
      if (option.selected !== selected) option.selected = selected;
    }
  } else if (control.type === "checkbox") {
    const box = control as HTMLInputElement;
    box.checked = Array.isArray(value) ? holds(box.value) : Boolean(value);
  } else if (control.type === "radio") {
    const { form, name } = control;
    // A radio can belong to a form it isn't inside, through its form attribute.
    const root = control.getRootNode() as ParentNode;
    for (const radio of root.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
      const grouped = radio === control || (name && radio.name === name && radio.form === form);
      if (grouped) radio.checked = holds(radio.value);
    }
  } else {
    const text = ${modelText}.shown(control, value, modifiers);
    if (text !== undefined && control.value !== text) control.value = text;
  }
}`;
}

/**
 * `passModel`: a child whose model the parent's own code may write back (ADR-0153). The parent
 * cannot reach the child's control, so the child takes what it wrote for one render, and then the
 * model again: two values, where one render of the model would give it the last one twice.
 */
export function passModelHelper(name: string, signal: string): string {
	return `/**
 * Keeps what a child wrote to its model, which the parent passes it for one render before the model
 * itself (ADR-0153). Qwik renders in a microtask, so the next task comes after that render.
 */
function ${name}<T>(written: ${signal}<{ value: T } | undefined>, value: T): void {
  written.value = { value };
  setTimeout(() => {
    written.value = undefined;
  });
}`;
}
