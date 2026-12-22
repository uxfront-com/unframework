// Which controls are written back within their own event (src/write-backs.ts, ADR-0169): each kind
// of listener that counts, and those that don't.
import type { ElementNode, UfComponent } from "@unframework.dev/ir";
import { walk } from "@unframework.dev/ir";
import { describe, expect, it } from "vitest";

import { writtenBack } from "../src/write-backs.ts";
import { lower } from "./fixtures.ts";

/** The `aria-label`s of a component's controls that are written back, in document order. */
function labels(component: UfComponent): Array<string> {
	const controls: Array<ElementNode> = [];
	walk(component.render, {
		enter(node) {
			if (node.kind === "Element" && node.attributes.some(({ kind }) => kind === "Model")) {
				controls.push(node);
			}
		},
	});
	return controls.flatMap((control) => {
		const label = control.attributes.find(
			(each) => each.kind === "Static" && each.name === "aria-label",
		);
		// A copy, as `forSolid` hands the printer one.
		return writtenBack({ ...control }, component) && label?.kind === "Static"
			? [String(label.value)]
			: [];
	});
}

const counted = (template: string, setup = "") =>
	labels(
		lower(`import { defineEmits, defineModel, defineSlots, ref, watch } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Probe() {
  const text = ref("");
  const agreed = ref(false);
  const plan = ref("monthly");
  const seen = ref("");
  ${setup}
  return <section>${template}<p>{seen.value}</p></section>;
}

function Frame() {
  const emit = defineEmits<{ edited: [] }>();
  const slots = defineSlots<{ default?(): Element }>();
  return <div onInput={() => emit("edited")}>{slots.default?.()}</div>;
}
`).components[0]!,
	);

const FIELD = '<input aria-label="Field" v-model={text.value} />';
const CLEAR = '() => { text.value = ""; }';
const RESET = `<button type="button" onClick={${CLEAR}}>Reset</button>`;

describe("the controls that are written back within their own event", () => {
	it("counts every control on a `defineModel`, which its consumer may write back", () => {
		expect(
			counted(
				'<input aria-label="Name" v-model={name.value} /><input type="checkbox" aria-label="On" v-model={on.value} />',
				'const name = defineModel<string>("name", { default: "" });\n  const on = defineModel<boolean>("on", { default: false });',
			),
		).toEqual(["Name", "On"]);
	});

	it.each([
		["on it", `<input aria-label="Field" v-model={text.value} onInput={${CLEAR}} />`],
		["on an element around it", `<form><div onInput={${CLEAR}}><p>${FIELD}</p></div></form>`],
		["on a component around it", `<Frame onInput={${CLEAR}}>${FIELD}</Frame>`],
	])("counts a DOM listener of its event %s", (_, template) => {
		expect(counted(template)).toEqual(["Field"]);
	});

	it("counts a DOM listener that writes nothing itself, once any client code writes the model", () => {
		const listening = `<div onInput={() => { seen.value = "typed"; }}>${FIELD}</div>`;
		expect(counted(listening)).toEqual([]);
		expect(counted(`${listening}${RESET}`)).toEqual(["Field"]);
	});

	it.each([
		["of another event", `<div onChange={${CLEAR}}>${FIELD}</div>`],
		["in the capture phase, before the write", `<div onInputCapture={${CLEAR}}>${FIELD}</div>`],
		["beside it", `<div onInput={${CLEAR}}><i>Other</i></div>${FIELD}`],
		["of a Reset button", `${FIELD}${RESET}`],
	])("leaves out a DOM listener %s", (_, template) => {
		expect(counted(template)).toEqual([]);
	});

	it("hears `change` for a choice and a lazy field, and `input` for text", () => {
		const controls = `<input type="checkbox" aria-label="Agreed" v-model={agreed.value} /><input aria-label="Lazy" v-model_lazy={text.value} />${FIELD}`;
		const write = '() => { agreed.value = false; text.value = ""; }';
		expect(counted(`<div onChange={${write}}>${controls}</div>`)).toEqual(["Agreed", "Lazy"]);
		expect(counted(`<div onInput={${write}}>${controls}</div>`)).toEqual(["Field"]);
	});

	it("counts a component's own event around it only where its listener writes the model", () => {
		const around = (handler: string) => `<Frame onEdited={${handler}}>${FIELD}</Frame>`;
		expect(counted(around(CLEAR))).toEqual(["Field"]);
		expect(counted(`${around('() => { seen.value = "edited"; }')}${RESET}`)).toEqual([]);
	});

	it("follows the calls of a component's listener", () => {
		const setup = `function first() { second(); }
  function second() { text.value = ""; }`;
		const inline = "<Frame onEdited={() => first()}>";
		expect(counted(`${inline}${FIELD}</Frame>`, setup)).toEqual(["Field"]);
		expect(counted(`<Frame onEdited={first}>${FIELD}</Frame>`, setup)).toEqual(["Field"]);
	});

	it("leaves out a watcher, which Solid runs apart from the listener's writes", () => {
		expect(counted(FIELD, 'watch(seen, () => { text.value = ""; });')).toEqual([]);
	});

	it("counts every radio of a model once one of them counts, and no other control of it", () => {
		const radio = (label: string, attributes = "") =>
			`<input type="radio" value="${label}" aria-label="${label}" v-model={plan.value} ${attributes} />`;
		const listener = 'onChange={() => { plan.value = "monthly"; }}';
		expect(
			counted(
				`${radio("monthly")}${radio("yearly", listener)}<input aria-label="Plan" v-model={plan.value} />`,
			),
		).toEqual(["monthly", "yearly"]);
	});

	it("finds a control in a row, a branch and a slot's content", () => {
		expect(
			counted(
				`<form onInput={${CLEAR}}>{agreed.value && ${FIELD}}<ul>{["a"].map((each) => <li key={each}><input aria-label="Row" v-model={text.value} /></li>)}</ul></form>`,
			),
		).toEqual(["Field", "Row"]);
	});
});
