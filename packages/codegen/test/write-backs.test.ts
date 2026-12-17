// The models a component's own code can write back before the next render (ADR-0153): one row for
// each writer that counts, and one for each event that starts a new action and so doesn't.
import { analyze } from "@unframework.dev/analyzer";
import { parseModule } from "@unframework.dev/parser";
import { describe, expect, it } from "vitest";

import { writeBacks } from "../src/index.ts";

/** Two children of the module: one with a model, and one that emits an event of its own. */
const CHILDREN = `function Stepper() {
  const count = defineModel<string>("count", { default: "" });
  return <input v-model={count.value} />;
}
function Frame() {
  const emit = defineEmits<{ edited: [] }>();
  const slots = defineSlots<{ default?(): Element }>();
  return <div onInput={() => emit("edited")}>{slots.default?.()}</div>;
}
`;

/** The source of each `v-model` that counts, in a component of `setup` and `jsx`. */
function counted(jsx: string, setup = ""): Array<string> {
	const source = `import { defineEmits, defineExpose, defineModel, defineSlots, nextTick, onMounted, onUnmounted, ref, watch, watchEffect } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";
${CHILDREN}export default function A() {
  const text = ref("");
  const other = ref("");
  const on = ref(false);
${setup}
  return <section>${jsx}</section>;
}
`;
	const { module, diagnostics } = analyze(parseModule("Fixture.uf.tsx", source));
	expect(diagnostics).toEqual([]);
	const found = writeBacks(module!.components.at(-1)!);
	return [...found].map(({ span }) => source.slice(span.start, span.end));
}

const FIELD = "<input v-model={text.value} />";
const CLEAR = `{() => { text.value = ""; }}`;
/** An element around `jsx` that listens to an event, as a toolbar a keyboard reaches does. */
const around = (event: string, jsx: string) =>
	`<div role="toolbar" aria-label="Tools" tabindex="0" ${event}=${CLEAR} ${event === "onKeydown" ? "" : "onKeydown={() => {}}"}>${jsx}</div>`;
const COUNTS = ["v-model={text.value}"];

describe("writeBacks", () => {
	it("finds none where nothing but the control writes the model", () => {
		expect(counted(FIELD)).toEqual([]);
		expect(counted(`${FIELD}<input v-model={text.value} />`)).toEqual([]);
		expect(counted("<p>No model</p>", `watch(text, () => { text.value = ""; });`)).toEqual([]);
	});

	it.each([
		["a watcher", `watch(text, () => { text.value = ""; });`],
		["an effect", `watchEffect(() => { if (on.value) { text.value = ""; } });`],
		["a hook", `onMounted(() => { text.value = ""; });`],
		[
			"a function a hook passes on",
			`function clear() { text.value = ""; }
onMounted(() => { document.addEventListener("input", clear); });
onUnmounted(() => { document.removeEventListener("input", clear); });`,
		],
		[
			"an exposed function that calls another",
			`function clear() { text.value = ""; }
function reset() { clear(); }
defineExpose({ reset });`,
		],
	])("counts %s", (_, setup) => {
		expect(counted(`${FIELD}<input v-model={other.value} />`, setup)).toEqual(COUNTS);
	});

	it("counts a listener of a component's own event, anywhere", () => {
		expect(counted(`<Frame onEdited=${CLEAR}>Reset</Frame>${FIELD}`)).toEqual(COUNTS);
	});

	it("counts another component's model of the same state, and not that component's own", () => {
		expect(counted(`${FIELD}<Stepper v-model:count={text.value} />`)).toEqual(COUNTS);
	});

	it.each(["onInput", "onChange", "onBlur", "onFocus", "onKeyup", "onSubmit"])(
		"counts %s on the control, around it and elsewhere",
		(event) => {
			expect(counted(`<input v-model={text.value} ${event}=${CLEAR} />`)).toEqual(COUNTS);
			expect(counted(around(event, FIELD))).toEqual(COUNTS);
			expect(counted(`${FIELD}<button ${event}=${CLEAR}>Next</button>`)).toEqual(COUNTS);
		},
	);

	it("follows a listener's calls", () => {
		const setup = `function clear() { text.value = ""; }
function reset() { clear(); }`;
		expect(counted("<input v-model={text.value} onInput={reset} />", setup)).toEqual(COUNTS);
		expect(counted("<input v-model={text.value} onInput={() => { reset(); }} />", setup)).toEqual(
			COUNTS,
		);
		expect(counted(`${FIELD}<button onClick={reset}>Reset</button>`, setup)).toEqual([]);
	});

	it("counts a function that a click hands to the document", () => {
		const setup = `function clear() { text.value = ""; }`;
		expect(
			counted(
				`${FIELD}<button onClick={() => { document.addEventListener("input", clear); }}>Watch</button>`,
				setup,
			),
		).toEqual(COUNTS);
	});

	it.each([
		"onClick",
		"onDblclick",
		"onAuxclick",
		"onContextmenu",
		"onKeydown",
		"onKeypress",
		"onBeforeinput",
		"onPaste",
		"onCopy",
		"onCut",
		"onDrop",
		"onWheel",
		"onMousedown",
		"onPointerup",
		"onTouchend",
		"onDragend",
	])("leaves out %s, which starts a new action", (event) => {
		expect(counted(`${FIELD}<button ${event}=${CLEAR}>Reset</button>`)).toEqual([]);
		expect(counted(around(event, FIELD))).toEqual([]);
	});

	it.each(["onClick", "onDblclick"])("counts %s anywhere for a lazy field", (event) => {
		expect(
			counted(`<input v-model_lazy={text.value} /><button ${event}=${CLEAR}>Save</button>`),
		).toEqual(["v-model_lazy={text.value}"]);
	});

	it("counts a click on, around and inside a choice, and not beside it", () => {
		const select = (attributes: string, option: string) =>
			`<select v-model={text.value} ${attributes}><option value="a" ${option}>A</option></select>`;
		const clear = `onClick=${CLEAR}`;
		expect(counted(select(clear, ""))).toEqual(COUNTS);
		expect(counted(select("", clear))).toEqual(COUNTS);
		expect(counted(around("onClick", select("", "")))).toEqual(COUNTS);
		expect(counted(`${select("", "")}<button ${clear}>Reset</button>`)).toEqual([]);
		expect(counted(select(`onKeydown=${CLEAR}`, ""))).toEqual([]);
		const check = `onDblclick={() => { on.value = false; }}`;
		expect(counted(`<input type="checkbox" v-model={on.value} ${check} />`)).toEqual([
			"v-model={on.value}",
		]);
		expect(
			counted(`<input type="radio" name="a" value="a" v-model={text.value} ${clear} />`),
		).toEqual(COUNTS);
	});

	it("counts any event on or around a component with a model, and not beside it", () => {
		const found = ["v-model:count={text.value}"];
		for (const event of ["onClick", "onKeydown", "onPointerdown"]) {
			expect(counted(`<Stepper v-model:count={text.value} ${event}=${CLEAR} />`)).toEqual(found);
			expect(counted(around(event, "<Stepper v-model:count={text.value} />"))).toEqual(found);
			expect(
				counted(`<Stepper v-model:count={text.value} /><button ${event}=${CLEAR}>Reset</button>`),
			).toEqual([]);
		}
	});
});
