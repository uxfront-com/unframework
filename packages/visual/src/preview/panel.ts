// What the shell's controls panel and an embed's share (ADR-0113, ADR-0116): the palette, the
// panel's styles, and `controlKit`, which builds the fields, an example's control groups, the
// reference lists and the panel's status line, keeps each field's changed state and its Reset, and
// turns the fields into props. Browser-safe, with type imports only: the frame imports it, and the
// shell writes `controlKit` into its page with `toString()`, as it writes its own script, so it
// reads nothing from outside its body.
import type { PropControl, UncontrolledProp } from "./controls.ts";
import type { ExampleControl, ExampleControlGroup } from "./instrument.ts";

/** The shell's colours, as custom properties: light and dark through `light-dark()`. */
export const PALETTE = `  --bg: light-dark(#ffffff, #16171b);
  --panel: light-dark(#f7f7f9, #1c1d22);
  --raised: light-dark(#ffffff, #23242a);
  --fg: light-dark(#1d1e22, #e4e4e8);
  --muted: light-dark(#5e616c, #9b9ea9);
  --line: light-dark(#e4e5e9, #2c2d34);
  --line-strong: light-dark(#cfd1d7, #3b3c44);
  --hover: light-dark(#eeeff2, #26272d);
  --accent: light-dark(#6d28d9, #a78bfa);
  --selected: light-dark(#ede9fe, #2e2645);
  --ok: light-dark(#17663a, #7fd99b);
  --failed: light-dark(#b0201a, #ff9b93);
  --control: light-dark(#85888f, #74777f);
`;

/** The pane collapsed: by its own attribute, or, in the shell before its script runs, the root's. */
const COLLAPSED = `:is(.controls[data-collapsed], :root[data-controls="collapsed"] .controls)`;

/**
 * The controls pane's styles, on a `.controls` element, in the shell and in an embed (ADR-0141): a
 * 36 px bar with the title, the status line and the toggle, and a body that scrolls on its own. A
 * pane is a bottom pane, or one stacked below the example, unless the media condition `wide`
 * holds: then one with `data-side="right"` or `"left"` sits on that side and collapses to a 36 px
 * rail. A prop's name sits above its field, and breaks only where `controlField` puts a `<wbr>`.
 * The colours are the palette's alone, so light and dark keep the contrast the mockup measured:
 * the accent for what changed and for focus, and `--control` for a field's boundary, at least 3:1
 * on every surface.
 */
export function controlStyles(wide: string): string {
	return `.controls {
  min-height: 0; min-width: 0; display: flex; flex-direction: column; background: var(--panel); border-top: 1px solid var(--line);
}
.controls [hidden] { display: none !important; }
.controls p { margin: 0; color: var(--muted); }
.controls .uf-bar {
  flex: none; display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 4px 0 14px; border-bottom: 1px solid var(--line);
}
.controls h2 { margin: 0; font-size: 13px; font-weight: 600; line-height: 16px; white-space: nowrap; }
.controls [data-uf-status-line] {
  display: flex; align-items: baseline; gap: 4px; min-width: 0; font-size: 12px; line-height: 16px; color: var(--muted); white-space: nowrap;
}
.controls [data-uf-status-line] p { overflow: hidden; text-overflow: ellipsis; }
.controls .uf-toggle {
  order: 1; flex: none; margin-inline-start: auto; display: grid; place-items: center; width: 28px; height: 28px; padding: 0;
  border: 0; border-radius: 5px; background: none; color: var(--muted); cursor: pointer;
}
.controls .uf-toggle:hover { background: var(--hover); color: var(--fg); }
.controls .uf-toggle svg { width: 16px; height: 16px; }
.controls .uf-toggle :is(.uf-icon-right, .uf-icon-left) { display: none; }
.controls .uf-fill { fill: currentColor; }
.controls .uf-badge {
  display: none; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: var(--accent); color: var(--bg);
  font-size: 11px; font-weight: 600; line-height: 18px; text-align: center;
}
${COLLAPSED} .uf-fill { fill: none; }
${COLLAPSED} .uf-bar { border-bottom: 0; }
${COLLAPSED} .uf-body { display: none; }
.controls .uf-body {
  position: relative; flex: 1 1 auto; min-height: 0; overflow: auto; padding-bottom: 20px; scrollbar-width: thin; scrollbar-color: var(--line-strong) transparent;
}
.controls .uf-body > p { margin: 14px; }
.controls .uf-link {
  border: 0; background: none; padding: 0 2px; border-radius: 3px; font: inherit; font-size: 12px; line-height: 16px; white-space: nowrap;
  color: var(--accent); cursor: pointer; text-decoration: underline; text-underline-offset: 2px;
}
.controls .uf-link:hover { color: var(--fg); }
.controls .uf-section { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; border-bottom: 1px solid var(--line); }
.controls .uf-section > details { grid-area: 1 / 1 / 2 / 3; min-width: 0; }
.controls .uf-section > .uf-link { grid-area: 1 / 2; position: relative; margin: 8px 14px 0 0; }
.controls .uf-section > details > summary {
  list-style: none; cursor: pointer; display: grid; grid-template-columns: 12px minmax(0, max-content) max-content 1fr; column-gap: 6px;
  align-items: center; min-height: 32px; padding: 7px 14px 7px 10px; font-size: 12px; font-weight: 600; line-height: 16px; color: var(--fg);
}
.controls .uf-section:has(> .uf-link:not([hidden])) > details > summary { padding-inline-end: 4.5rem; }
.controls .uf-section > details > summary:hover { background: var(--hover); }
.controls summary:focus-visible { outline-offset: -2px; }
.controls summary::-webkit-details-marker { display: none; }
.controls .chevron { flex: none; width: 12px; height: 12px; color: var(--muted); }
.controls details:not([open]) > summary .chevron { rotate: -90deg; }
.controls .uf-title { min-width: 0; overflow-wrap: anywhere; }
.controls .uf-path { grid-area: 2 / 2 / 3 / -1; font-size: 11px; font-weight: 400; line-height: 14px; color: var(--muted); overflow-wrap: normal; }
.controls .uf-count {
  padding: 0 6px; border-radius: 9px; background: var(--selected); color: var(--accent); font-size: 11px; font-weight: 500; line-height: 18px; white-space: nowrap;
}
.controls .uf-section > details > :is(form, .uf-fields) { margin: 2px 14px 0; }
.controls .uf-section > details > .uf-reference { margin: 12px 14px 0; }
.controls .uf-section > details[open] > :last-child { margin-bottom: 14px; }
.controls [data-uf-controls] { display: block; padding: 12px 14px 14px; }
.controls [data-uf-controls] > * + [data-uf-field] { margin-top: 12px; }
.controls [data-uf-controls] > .uf-section { margin-inline: -14px; }
.controls [data-uf-controls] > [data-uf-field] + .uf-section { margin-top: 14px; border-top: 1px solid var(--line); }
.controls [data-uf-controls] > .uf-section:first-child { margin-top: -12px; }
.controls [data-uf-controls]:has(> .uf-section:last-child) { padding-bottom: 0; }
.controls [data-uf-component-reference] { padding: 12px 14px 0; }
.controls form, .controls .uf-fields, .controls .uf-subgroup { display: grid; gap: 12px; margin: 0; }
.controls[data-side="bottom"] :is(.uf-section form, .uf-subgroup) { grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); column-gap: 24px; }
.controls[data-side="bottom"] .uf-subgroup { grid-column: 1 / -1; }
.controls .uf-subgroup > h3 {
  grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; margin: 2px 0 -4px; font-size: 11px; font-weight: 600; line-height: 16px; color: var(--muted);
}
.controls .uf-subgroup > h3::after { content: ""; flex: 1; height: 1px; background: var(--line); }
.controls .uf-field { display: block; min-width: 0; margin: 0; padding: 0; border: 0; }
.controls fieldset.uf-field { display: flex; flex-wrap: wrap; align-items: baseline; }
.controls .uf-field-head { display: flex; align-items: baseline; gap: 6px; margin-bottom: 5px; }
.controls .uf-name {
  padding: 0; min-width: 0; font: 12px/16px ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--fg);
  overflow-wrap: normal; word-break: normal;
}
.controls legend.uf-name { float: left; margin: 0 0 5px; }
.controls .uf-type { margin-inline-start: auto; font-size: 11px; line-height: 16px; color: var(--muted); white-space: nowrap; }
.controls legend ~ .uf-type { margin-bottom: 5px; padding-inline-start: 6px; }
.controls .uf-reset {
  order: -1; align-self: center; flex: none; display: grid; place-items: center; width: 20px; height: 20px; margin: -2px 0 -2px -8px;
  padding: 0; border: 0; border-radius: 4px; background: none; cursor: pointer;
}
.controls .uf-reset::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
.controls .uf-reset:hover { background: var(--hover); }
.controls .visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.controls input:not([type="checkbox"], [type="radio"]), .controls select {
  display: block; width: 100%; height: 28px; padding: 0 8px; border: 1px solid var(--control); border-radius: 5px; background: var(--raised);
}
.controls input:not([type="checkbox"], [type="radio"]):hover, .controls select:hover { border-color: var(--muted); }
.controls input::placeholder { color: var(--muted); opacity: 1; }
.controls input[data-unset]::placeholder { font-style: italic; }
.controls .uf-select { position: relative; display: block; }
.controls .uf-select select { appearance: none; padding-inline-end: 26px; }
.controls .uf-select select:has(> option[value=""]:checked) { font-style: italic; color: var(--muted); }
.controls .uf-select::after {
  content: ""; position: absolute; inset-inline-end: 8px; top: 50%; width: 12px; height: 12px; translate: 0 -50%; pointer-events: none;
  background: var(--muted);
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M3 4.5 6 7.5 9 4.5' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / contain no-repeat;
}
.controls .uf-check { display: flex; align-items: center; gap: 8px; height: 28px; font-size: 12px; color: var(--muted); }
.controls input[type="checkbox"] { display: block; margin: 0; width: 16px; height: 16px; accent-color: var(--accent); }
.controls .uf-field[data-changed] :is(input:not([type="checkbox"], [type="radio"]), select, .uf-segments) { border-color: var(--accent); }
.controls .uf-segments {
  flex-basis: 100%; display: flex; gap: 2px; height: 28px; padding: 2px; border: 1px solid var(--control); border-radius: 6px; background: var(--hover);
}
.controls .uf-segments label {
  position: relative; flex: 1 1 0; min-width: 0; display: grid; place-items: center; padding: 0 6px; border-radius: 4px;
  font-size: 12px; white-space: nowrap; color: var(--muted); cursor: pointer;
}
.controls .uf-segments label:hover { color: var(--fg); background: var(--panel); }
.controls .uf-segments input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
.controls .uf-segments label:has(input:checked) {
  background: var(--raised); color: var(--fg); font-weight: 500; box-shadow: inset 0 0 0 1px var(--muted), 0 1px 2px rgb(0 0 0 / 0.12);
}
.controls .uf-segments label:has(input:focus-visible) { z-index: 1; outline: 2px solid var(--accent); outline-offset: 1px; }
.controls .uf-segments .uf-unset { font-style: italic; }
.controls .uf-reference { border: 1px solid var(--line); border-radius: 6px; background: var(--bg); }
.controls .uf-reference > summary {
  list-style: none; display: flex; align-items: center; gap: 6px; padding: 5px 8px; font-size: 12px; line-height: 16px; color: var(--muted); cursor: pointer;
}
.controls .uf-reference > div { display: grid; gap: 8px; padding: 0 8px 8px; }
.controls .uf-reference h3 { margin: 0 0 4px; font-size: 11px; font-weight: 600; color: var(--muted); }
.controls ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; }
.controls li { color: var(--muted); font-size: 12px; overflow-wrap: anywhere; }
.controls li code { color: var(--fg); font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; }
@media ${wide} {
  .controls:not([data-side="bottom"]) { border-top: 0; border-inline-start: 1px solid var(--line); }
  .controls[data-side="left"] { border-inline-start: 0; border-inline-end: 1px solid var(--line); }
  .controls[data-side="left"] .uf-bar { padding: 0 14px 0 4px; }
  .controls[data-side="left"] .uf-toggle { order: -1; margin-inline: 0 2px; }
  .controls:not([data-side="bottom"]) .uf-toggle .uf-icon-bottom { display: none; }
  .controls[data-side="right"] .uf-toggle .uf-icon-right, .controls[data-side="left"] .uf-toggle .uf-icon-left { display: block; }
  ${COLLAPSED}:not([data-side="bottom"]) .uf-bar { flex-direction: column; height: auto; gap: 8px; padding: 4px 0 12px; }
  ${COLLAPSED}:not([data-side="bottom"]) .uf-toggle { order: -2; margin: 0; }
  ${COLLAPSED}:not([data-side="bottom"]) .uf-badge:not(:empty) { display: block; order: -1; }
  ${COLLAPSED}:not([data-side="bottom"]) h2 { writing-mode: vertical-rl; font-size: 12px; font-weight: 500; color: var(--muted); }
  ${COLLAPSED}:not([data-side="bottom"]) [data-uf-status-line] { display: none; }
}
@media (forced-colors: active) {
  .controls .uf-select::after { background: CanvasText; forced-color-adjust: none; }
  .controls .uf-segments label:has(input:checked) { outline: 2px solid Highlight; outline-offset: -2px; }
}
@media (prefers-reduced-motion: no-preference) {
  .controls .chevron { transition: rotate 120ms ease-out; }
}
`;
}

/** A control's field: a checkbox, a text or number input, a select, or the checked radio's value. */
export interface ControlField {
	readonly value: string;
	readonly checked?: boolean;
}

/** What {@link controlKit} gives. */
export interface ControlKit {
	/**
	 * Whether a control is a row of segments, one radio for each choice, rather than a list: an
	 * optional boolean or a union, with at most 4 choices whose texts add up to at most 24
	 * characters, Unset counted where the control offers it. A required boolean stays a checkbox.
	 */
	segmented(control: PropControl): boolean;
	/**
	 * A control's field: its name above it, with its type on the right, and the control, its
	 * input named `name`. The field is a `fieldset` for segments, whose `legend` names it. While
	 * it is changed, a button before its name puts it back at its first value.
	 */
	controlField(control: PropControl, name: string, id: string): HTMLElement;
	/**
	 * The fields of some controls, each from `fieldOf` (ADR-0140): those with no `group` first,
	 * then each group in the order of its first control, under its name, with ids from `id`. A
	 * group is a section that folds, with its count and Reset, where `sections` says so, as on a
	 * component entry, and otherwise a quiet heading, inside an example's component group.
	 */
	controlFields<Control extends PropControl>(
		controls: ReadonlyArray<Control>,
		fieldOf: (control: Control) => HTMLElement,
		id: string,
		sections?: boolean,
	): Array<HTMLElement>;
	/** The field named `name` inside `root`: for segments, the checked radio's value. */
	field(root: ParentNode, name: string): ControlField;
	/**
	 * The props an example sets and those no control can set, in one closed disclosure that gives
	 * their counts, or nothing when there are none.
	 */
	reference(
		id: string,
		setByExample: ReadonlyArray<string>,
		uncontrolled: ReadonlyArray<UncontrolledProp>,
	): HTMLElement | undefined;
	/**
	 * An example's control groups (ADR-0113): one group per component it renders, headed by the
	 * component's name, and its id too where two groups share a name, with its Reset beside the
	 * heading and outside its `<summary>`.
	 */
	exampleGroups(groups: ReadonlyArray<ExampleControlGroup>): Array<HTMLElement>;
	/**
	 * The panel's status line: how many controls changed, or that none did, with Reset all, which
	 * resets the fields in `scope()` and moves the focus to `focus`.
	 */
	statusLine(scope: () => HTMLElement | undefined, focus: HTMLElement): HTMLElement;
	/**
	 * The pane's toggle and the count it shows on the rail (ADR-0141): a button named Controls that
	 * collapses the pane and expands it, described by the status line's count, and calls `onToggle`
	 * after each click.
	 */
	toggle(
		body: HTMLElement,
		line: HTMLElement,
		onToggle: (collapsed: boolean) => void,
	): [toggle: HTMLButtonElement, badge: HTMLElement];
	/** Collapses the pane `toggle` belongs to, or expands it: its body leaves the page. */
	collapse(toggle: HTMLButtonElement, collapsed: boolean): void;
	/**
	 * Marks each field in `root` changed or not, and updates the groups' counts, the line and the
	 * rail's count.
	 */
	refresh(root: ParentNode | undefined, line: HTMLElement): void;
	/** A component's props from its fields, each under the prop's name. */
	componentProps(
		controls: ReadonlyArray<PropControl>,
		field: (name: string) => ControlField,
	): Record<string, unknown>;
	/** An example's props from its fields, each under its control's key. */
	exampleProps(
		controls: ReadonlyArray<ExampleControl>,
		field: (key: string) => ControlField,
	): Record<string, unknown>;
}

/**
 * The controls' DOM and the props rule. One source for both, so the shell's frames and an embed
 * render an example with the same props for the same fields: Qwik and Astro's static render
 * depend on the rule (ADR-0113).
 */
export function controlKit(): ControlKit {
	/** The choice that leaves an optional prop with no default the preview can read unset. */
	const UNSET = "Unset";
	/** Puts a control's value under `name`, unless it is an optional one left at its default. */
	const assign = (
		next: Record<string, unknown>,
		name: string,
		control: PropControl,
		field: ControlField,
	): void => {
		if (control.kind === "boolean" && !control.optional) {
			next[name] = Boolean(field.checked);
			return;
		}
		const value =
			control.kind === "boolean"
				? field.value === "true"
				: control.kind === "number"
					? Number(field.value)
					: field.value;
		// An optional prop left unset, blank or at its default is left out, so its default applies
		// (ADR-0140), however the field got there.
		if (control.optional && (field.value === "" || value === control.default)) {
			return;
		}
		next[name] = control.kind === "number" && field.value === "" ? control.initial : value;
	};
	const componentProps: ControlKit["componentProps"] = (controls, field) => {
		const next: Record<string, unknown> = {};
		for (const control of controls) {
			assign(next, control.name, control, field(control.name));
		}
		return next;
	};
	// An example takes each control under its key, which names one component's prop. Every control
	// at its default sends no props, so the example renders as written, and a static frame matches
	// its build's render. Otherwise every key goes, `undefined` at its default: Qwik follows only
	// the props a component had when it first rendered (`late-prop`), and its frame renders new
	// props for an example that had none as a new instance, which then has them all.
	const exampleProps: ControlKit["exampleProps"] = (controls, field) => {
		const next: Record<string, unknown> = {};
		for (const control of controls) {
			assign(next, control.key, control, field(control.key));
		}
		if (!Object.keys(next).length) {
			return next;
		}
		for (const control of controls) {
			if (!(control.key in next)) {
				next[control.key] = undefined;
			}
		}
		return next;
	};
	// What a control sends for one field alone, `undefined` where it leaves the prop out. A field
	// has changed when this differs from what it sent first, so a required number cleared to ""
	// sends its initial value again and is unchanged, and a space in an optional text field is not.
	const sends = (control: PropControl, field: ControlField): unknown => {
		const next: Record<string, unknown> = {};
		assign(next, "value", control, field);
		return next.value;
	};

	/** Whether a control offers Unset: an optional one with no default the preview can read. */
	const unsettable = (control: PropControl) => control.optional && control.default === undefined;
	const choices = (control: PropControl): Array<string> | undefined => {
		const unset = unsettable(control) ? [UNSET] : [];
		if (control.kind === "select") {
			return [...unset, ...control.options];
		}
		return control.kind === "boolean" && control.optional ? [...unset, "true", "false"] : undefined;
	};
	const segmented: ControlKit["segmented"] = (control) => {
		const each = choices(control);
		return each !== undefined && each.length <= 4 && each.join("").length <= 24;
	};
	const typeText = (control: PropControl): string => {
		const kind =
			control.kind !== "select"
				? control.kind
				: segmented(control)
					? control.options.join(" | ")
					: `${control.options.length} values`;
		return control.optional ? kind : `${kind} · required`;
	};
	/** A text with a `<wbr>` wherever `at` says a line may break, before the character `next`. */
	const breaks = (
		text: string,
		at: (previous: string, next: string) => boolean,
	): Array<string | Node> => {
		const parts: Array<string | Node> = [];
		// Prop names and paths are identifiers and file names: one code unit per character.
		let current = "";
		for (let index = 0; index < text.length; index += 1) {
			if (current && at(text.charAt(index - 1), text.charAt(index))) {
				parts.push(current, document.createElement("wbr"));
				current = "";
			}
			current += text.charAt(index);
		}
		parts.push(current);
		return parts;
	};
	const chevron = (): SVGElement => {
		const space = "http://www.w3.org/2000/svg";
		const svg = document.createElementNS(space, "svg");
		svg.setAttribute("class", "chevron");
		svg.setAttribute("viewBox", "0 0 12 12");
		svg.setAttribute("aria-hidden", "true");
		const path = document.createElementNS(space, "path");
		for (const [name, value] of [
			["d", "M3 4.5 6 7.5 9 4.5"],
			["fill", "none"],
			["stroke", "currentColor"],
			["stroke-width", "1.5"],
			["stroke-linecap", "round"],
			["stroke-linejoin", "round"],
		]) {
			path.setAttribute(name!, value!);
		}
		svg.append(path);
		return svg;
	};
	const element = <K extends keyof HTMLElementTagNameMap>(
		tag: K,
		className?: string,
		text?: string,
	): HTMLElementTagNameMap[K] => {
		const each = document.createElement(tag);
		if (className) {
			each.className = className;
		}
		if (text !== undefined) {
			each.textContent = text;
		}
		return each;
	};

	// Each field's control, its input's name and its first value, by the field's element.
	const states = new WeakMap<
		Element,
		{ control: PropControl; name: string; initial: ControlField }
	>();
	const inputs = (root: ParentNode, name: string) =>
		root.querySelectorAll<HTMLInputElement | HTMLSelectElement>(`[name="${CSS.escape(name)}"]`);
	const field: ControlKit["field"] = (root, name) => {
		for (const input of inputs(root, name)) {
			if (input.type !== "radio") {
				return input;
			}
			if (input.checked) {
				return { value: input.value };
			}
		}
		return { value: "" };
	};
	const changed = (wrapper: Element): boolean => {
		const state = states.get(wrapper);
		return (
			state !== undefined &&
			!Object.is(
				sends(state.control, field(wrapper, state.name)),
				sends(state.control, state.initial),
			)
		);
	};
	/** Puts a field back at its first value. */
	const restoreField = (wrapper: Element) => {
		const state = states.get(wrapper);
		if (!state) {
			return;
		}
		for (const input of inputs(wrapper, state.name)) {
			if (input.type === "radio") {
				input.checked = input.value === state.initial.value;
			} else if (input.type === "checkbox") {
				input.checked = Boolean(state.initial.checked);
			} else {
				input.value = state.initial.value;
			}
		}
	};
	/** Resets the fields in `scope` and renders once with them, as a change to one field does. */
	const reset = (scope: HTMLElement, focus: HTMLElement) => {
		for (const wrapper of scope.querySelectorAll("[data-uf-field]")) {
			restoreField(wrapper);
		}
		scope.dispatchEvent(new Event("input", { bubbles: true }));
		// The button hides once nothing is changed: the focus stays in the panel.
		focus.focus();
	};

	const controlField: ControlKit["controlField"] = (control, name, id) => {
		const segments = segmented(control);
		const wrapper = element(segments ? "fieldset" : "div", "uf-field");
		wrapper.dataset.ufField = name;
		// The name breaks only before a camelCase hump. Its accessible name is the prop's name and,
		// once it changed, " (changed)": the type is its description, so a lookup by name holds.
		const title = element(segments ? "legend" : "label", "uf-name");
		title.append(
			...breaks(control.name, (previous, next) => /[a-z\d]/.test(previous) && /[A-Z]/.test(next)),
			element("span", "visually-hidden"),
		);
		const type = element("span", "uf-type", typeText(control));
		type.id = `${id}-type`;
		// The changed dot is this field's own Reset, outside its name, so the name stays the prop's.
		const undo = element("button", "uf-reset");
		undo.type = "button";
		undo.hidden = true;
		undo.setAttribute("aria-label", `Reset ${control.name}`);
		if (segments) {
			const row = element("div", "uf-segments");
			const values = control.kind === "select" ? control.options : ["true", "false"];
			const entries = [
				...(unsettable(control) ? [["", UNSET]] : []),
				...values.map((each) => [each, each]),
			];
			// Unset where it is offered, and otherwise the default, or a required one's first value.
			const start = unsettable(control) ? "" : String(control.initial);
			for (const [value, text] of entries as Array<[string, string]>) {
				const label = element("label", value === "" ? "uf-unset" : undefined);
				const radio = element("input");
				radio.type = "radio";
				radio.name = name;
				radio.value = value;
				radio.checked = value === start;
				label.append(radio, text);
				row.append(label);
			}
			wrapper.id = id;
			wrapper.setAttribute("aria-describedby", type.id);
			// The legend comes first, as a fieldset's caption must: the button shows before it.
			wrapper.append(title, undo, type, row);
		} else {
			(title as HTMLLabelElement).htmlFor = id;
			let input: HTMLInputElement | HTMLSelectElement;
			let box: HTMLElement;
			if (control.kind === "select") {
				const select = element("select");
				if (unsettable(control)) {
					select.append(new Option(UNSET, ""));
				}
				for (const value of control.options) {
					const selected = value === control.default;
					select.append(new Option(value, value, selected, selected));
				}
				input = select;
				// The list's own arrow differs on each OS: the wrapper draws one that doesn't.
				box = element("span", "uf-select");
				box.append(select);
			} else {
				const field = element("input");
				field.type =
					control.kind === "boolean" ? "checkbox" : control.kind === "number" ? "number" : "text";
				if (control.kind === "boolean") {
					field.checked = control.initial;
				} else if (control.optional) {
					// Empty, so it sends nothing: the default shows as its placeholder (ADR-0140).
					field.placeholder = control.default === undefined ? UNSET : String(control.default);
					field.toggleAttribute("data-unset", control.default === undefined);
				} else {
					field.value = String(control.initial);
				}
				input = field;
				box = field;
				if (control.kind === "boolean") {
					// The value beside the box is for the eye: the box's state is its own.
					const value = element("span");
					value.setAttribute("aria-hidden", "true");
					box = element("span", "uf-check");
					box.append(field, value);
				}
			}
			input.id = id;
			input.name = name;
			input.setAttribute("aria-describedby", type.id);
			const head = element("div", "uf-field-head");
			head.append(undo, title, type);
			wrapper.append(head, box);
		}
		const first = field(wrapper, name);
		const initial = { value: first.value, checked: first.checked };
		states.set(wrapper, { control, name, initial });
		const shown = control.optional
			? control.default === undefined
				? UNSET
				: String(control.default)
			: control.kind === "boolean"
				? String(Boolean(initial.checked))
				: initial.value || "empty";
		undo.title = `Reset to ${shown}`;
		undo.addEventListener("click", () => {
			restoreField(wrapper);
			wrapper.dispatchEvent(new Event("input", { bubbles: true }));
			// The button hides with the change: the focus goes to the field it put back.
			[...inputs(wrapper, name)].find((each) => each.type !== "radio" || each.checked)?.focus();
		});
		checkText(wrapper);
		return wrapper;
	};
	/** A required boolean's "true" or "false" beside its box, as the box now is. */
	const checkText = (wrapper: Element) => {
		const value = wrapper.querySelector(".uf-check > span");
		if (value) {
			value.textContent = String(
				wrapper.querySelector<HTMLInputElement>(".uf-check > input")!.checked,
			);
		}
	};

	/**
	 * A section that folds: its name, its path where `path` is given, its count and, outside its
	 * `<summary>`, its Reset, which a click on never folds and which stays while it is folded.
	 */
	const section = (name: string, id: string, content: Array<Node>, path?: string) => {
		const each = element("div", "uf-section");
		each.setAttribute("role", "group");
		const details = element("details");
		details.open = true;
		const summary = element("summary");
		const title = element("span", "uf-title", name);
		title.id = id;
		summary.append(chevron(), title, element("span", "uf-count"));
		// The name is the section's title, and its path where two share the title, on a row of its
		// own: the count and Reset are not part of it.
		if (path !== undefined) {
			const line = element("span", "uf-path");
			line.id = `${id}-path`;
			line.append(...breaks(path, (previous) => previous === "/"));
			summary.append(line);
		}
		each.setAttribute("aria-labelledby", path === undefined ? id : `${id} ${id}-path`);
		details.append(summary, ...content);
		const button = element("button", "uf-link", "Reset");
		button.type = "button";
		button.hidden = true;
		button.setAttribute("aria-label", `Reset ${name}${path === undefined ? "" : `, ${path}`}`);
		button.addEventListener("click", () => reset(each, summary));
		each.append(details, button);
		return each;
	};

	const controlFields: ControlKit["controlFields"] = (controls, fieldOf, id, sections = false) => {
		const groups = [
			...new Set(
				controls.flatMap((control) => (control.group === undefined ? [] : [control.group])),
			),
		];
		return [
			...controls.filter((control) => control.group === undefined).map(fieldOf),
			...groups.map((group, index) => {
				const fields = controls.filter((control) => control.group === group).map(fieldOf);
				const heading = `${id}-${index}`;
				if (sections) {
					const body = element("div", "uf-fields");
					body.append(...fields);
					const each = section(group, heading, [body]);
					each.dataset.ufSection = group;
					return each;
				}
				const each = element("div", "uf-subgroup");
				each.dataset.ufSection = group;
				each.setAttribute("role", "group");
				const title = element("h3", undefined, group);
				title.id = heading;
				each.setAttribute("aria-labelledby", heading);
				each.append(title, ...fields);
				return each;
			}),
		];
	};

	const propList = (id: string, title: string, items: ReadonlyArray<Array<string | Node>>) => {
		const box = element("div");
		const heading = element("h3", undefined, title);
		heading.id = id;
		const list = element("ul");
		list.setAttribute("aria-labelledby", id);
		for (const parts of items) {
			const item = element("li");
			item.append(...parts);
			list.append(item);
		}
		box.append(heading, list);
		return box;
	};
	const code = (text: string) => element("code", undefined, text);
	const reference: ControlKit["reference"] = (id, setByExample, uncontrolled) => {
		if (!setByExample.length && !uncontrolled.length) {
			return undefined;
		}
		const details = element("details", "uf-reference");
		const summary = element("summary");
		const counts = [
			setByExample.length ? `${setByExample.length} set by the example` : "",
			uncontrolled.length ? `${uncontrolled.length} not controllable` : "",
		];
		summary.append(chevron(), element("span", undefined, counts.filter(Boolean).join(" · ")));
		const body = element("div");
		if (setByExample.length) {
			body.append(
				propList(
					`${id}-set`,
					"Set by the example",
					setByExample.map((name) => [code(name)]),
				),
			);
		}
		if (uncontrolled.length) {
			body.append(
				propList(
					`${id}-uncontrolled`,
					"Not controllable",
					uncontrolled.map((each) => [code(each.name), `: ${each.reason}, `, code(each.type)]),
				),
			);
		}
		details.append(summary, body);
		return details;
	};

	const exampleGroups: ControlKit["exampleGroups"] = (groups) =>
		groups.map((group, index) => {
			const content: Array<Node> = [];
			if (group.controls.length) {
				const fields = element("form");
				fields.append(
					...controlFields(
						group.controls,
						(control) => controlField(control, control.key, `uf-control-${control.key}`),
						`uf-controls-${index}-section`,
					),
				);
				content.push(fields);
			}
			const lists = reference(`uf-controls-${index}`, group.setByExample, group.uncontrolled);
			if (lists) {
				content.push(lists);
			}
			const twin = groups.some((other) => other !== group && other.name === group.name);
			const each = section(
				group.name,
				`uf-controls-${index}`,
				content,
				twin ? group.component : undefined,
			);
			each.dataset.ufGroup = group.component;
			return each;
		});

	const statusLine: ControlKit["statusLine"] = (scope, focus) => {
		const line = element("div");
		line.dataset.ufStatusLine = "";
		line.hidden = true;
		// The live region holds the count alone: a button inside it would be read out again on
		// every change.
		const status = element("p");
		status.setAttribute("role", "status");
		const separator = element("span", undefined, "·");
		separator.setAttribute("aria-hidden", "true");
		const button = element("button", "uf-link", "Reset all");
		button.type = "button";
		button.addEventListener("click", () => {
			const root = scope();
			if (root) {
				reset(root, focus);
			}
		});
		line.append(status, separator, button);
		return line;
	};
	const toggle: ControlKit["toggle"] = (body, line, onToggle) => {
		const button = element("button", "uf-toggle");
		button.type = "button";
		button.title = "Controls";
		button.setAttribute("aria-label", "Controls");
		button.setAttribute("aria-controls", body.id);
		const status = line.querySelector<HTMLElement>("[role='status']")!;
		status.id ||= `${body.id}-status`;
		button.setAttribute("aria-describedby", status.id);
		// A window with the pane's side filled while it is open, as a desktop app's panel toggle: the
		// styles show the one for the pane's side, or the bottom one where it stacks.
		const frame = `<rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/>`;
		const icon = (side: string, d: string) =>
			`<svg class="uf-icon-${side}" viewBox="0 0 16 16" aria-hidden="true">${frame}<path class="uf-fill" d="${d}" stroke="currentColor" stroke-width="1.3"/></svg>`;
		button.innerHTML = [
			icon("right", "M10 2.75h2.25a2 2 0 0 1 2 2v6.5a2 2 0 0 1-2 2H10z"),
			icon("left", "M6 2.75H3.75a2 2 0 0 0-2 2v6.5a2 2 0 0 0 2 2H6z"),
			icon("bottom", "M1.75 9.5h12.5v1.75a2 2 0 0 1-2 2h-8.5a2 2 0 0 1-2-2z"),
		].join("");
		button.addEventListener("click", () => {
			const collapsed = button.getAttribute("aria-expanded") === "true";
			collapse(button, collapsed);
			onToggle(collapsed);
		});
		// The count on the rail, beside the toggle and not on its icon: the toggle's description
		// says it.
		const badge = element("span", "uf-badge");
		badge.setAttribute("aria-hidden", "true");
		button.setAttribute("aria-expanded", "true");
		return [button, badge];
	};
	const collapse: ControlKit["collapse"] = (button, collapsed) => {
		button.setAttribute("aria-expanded", String(!collapsed));
		button.closest(".controls")?.toggleAttribute("data-collapsed", collapsed);
		const root = button.getRootNode() as Document | ShadowRoot;
		root.getElementById(button.getAttribute("aria-controls")!)!.hidden = collapsed;
	};

	const refresh: ControlKit["refresh"] = (root, line) => {
		const wrappers = root ? [...root.querySelectorAll("[data-uf-field]")] : [];
		let total = 0;
		for (const wrapper of wrappers) {
			const now = changed(wrapper);
			wrapper.toggleAttribute("data-changed", now);
			wrapper.querySelector(".uf-name > .visually-hidden")!.textContent = now ? " (changed)" : "";
			wrapper.querySelector<HTMLElement>(".uf-reset")!.hidden = !now;
			checkText(wrapper);
			total += Number(now);
		}
		for (const group of root?.querySelectorAll<HTMLElement>(".uf-section") ?? []) {
			const count = group.querySelectorAll("[data-uf-field][data-changed]").length;
			const badge = group.querySelector<HTMLElement>(":scope > details > summary > .uf-count")!;
			badge.textContent = count ? `${count} changed` : "";
			badge.hidden = !count;
			group.querySelector<HTMLElement>(":scope > .uf-link")!.hidden = !count;
		}
		line.hidden = !wrappers.length;
		const [status, separator, button] = [...line.children] as Array<HTMLElement>;
		const text = total ? `${total} changed` : "Nothing changed";
		// The same text again would be announced again.
		if (status!.textContent !== text) {
			status!.textContent = text;
		}
		separator!.hidden = button!.hidden = !total;
		const rail = line.parentElement?.querySelector(".uf-badge");
		if (rail) {
			rail.textContent = total ? String(total) : "";
		}
	};

	return {
		segmented,
		controlField,
		controlFields,
		field,
		reference,
		exampleGroups,
		statusLine,
		toggle,
		collapse,
		refresh,
		componentProps,
		exampleProps,
	};
}
