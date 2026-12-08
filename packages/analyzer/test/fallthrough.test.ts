// What falls through to a component's root (ADR-0118): undeclared attributes and native listeners,
// checked against the child's fallthrough element; a ref on a child that exposes nothing, typed as
// its root element; and the props' rest, with `inheritAttrs: false`, spread whole on one element.
import { readFile } from "node:fs/promises";

import type { ComponentNode, ModuleApi } from "@unframework.dev/ir";
import { parseModule } from "@unframework.dev/parser";
import { createSyntacticOracle } from "@unframework.dev/type-oracle";
import type { TypeShape } from "@unframework.dev/type-oracle";
import { describe, expect, it } from "vitest";

import { fillRootComponents } from "../src/api.ts";
import { analyze, shapeQueries } from "../src/index.ts";
import { applyAndRecheck, codes, problems, run } from "./helpers.ts";

const API =
	'import { defineEmits, defineExpose, defineOptions, ref, useTemplateRef } from "@uxfront/unframework";\n';

/** Children of every shape a parent passes things to, in the parent's own module. */
const CHILDREN = `${API}
function Save({ title }: { title: string }) {
  const emit = defineEmits<{ pick: [title: string] }>();
  return <button type="button" onClick={() => emit("pick", title)}>{title}</button>;
}
function Wrapped({ title }: { title: string }) {
  return <Save title={title} />;
}
function Pair() {
  return <><p>a</p><p>b</p></>;
}
function Closed() {
  defineOptions({ inheritAttrs: false });
  return <p>a</p>;
}
function Field({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  return <label>{label} <input {...rest} /></label>;
}
function Exposing() {
  const input = useTemplateRef<HTMLInputElement>();
  function focus() {
    input.value?.focus();
  }
  defineExpose({ focus });
  return <input ref={input} />;
}
`;

/** A parent of the children above, returning `jsx`, with `setup` before it. */
function parent(jsx: string, setup = "") {
	const source = `${CHILDREN}\nexport function Page() {\n  ${setup}\n  return ${jsx};\n}\n`;
	return { source, ...run(source) };
}

function componentNode(module: ReturnType<typeof run>["module"]): ComponentNode {
	const page = module!.components.find((each) => each.name === "Page")!;
	const visit = (value: unknown): ComponentNode | undefined => {
		if (!value || typeof value !== "object") {
			return undefined;
		}
		if ((value as { kind?: string }).kind === "Component") {
			return value as ComponentNode;
		}
		for (const item of Object.values(value)) {
			const found = visit(item);
			if (found) {
				return found;
			}
		}
		return undefined;
	};
	return visit(page.render)!;
}

describe("a child's API", () => {
	it("names the element what falls through and a ref land on", () => {
		const { api } = parent("<div />");
		const of = (name: string) => api!.components.find((each) => each.name === name)!;
		expect([of("Save").fallthroughTag, of("Save").refTag]).toEqual(["button", "button"]);
		// A root component's, through the chain.
		expect([of("Wrapped").fallthroughTag, of("Wrapped").refTag]).toEqual(["button", "button"]);
		expect([of("Pair").fallthroughTag, of("Pair").refTag]).toEqual([undefined, undefined]);
		expect(of("Closed").fallthroughTag).toBeUndefined();
		// With `inheritAttrs: false`, what falls through goes to the rest; a ref is still the root.
		expect([of("Field").fallthroughTag, of("Field").refTag]).toEqual(["input", "label"]);
		// A ref on a child that exposes holds what it exposes, never its element.
		expect([of("Exposing").fallthroughTag, of("Exposing").refTag]).toEqual(["input", undefined]);
	});

	it("says where a ref holds the element what falls through lands on (ADR-0138)", () => {
		const { api } = parent("<div />");
		const held = (name: string) =>
			api!.components.find((each) => each.name === name)!.refFallthrough;
		// The root element, and a root component's, through the chain.
		expect([held("Save"), held("Wrapped")]).toEqual([true, true]);
		// A rest on an inner element, a component that exposes, and nothing that falls through.
		expect([held("Field"), held("Exposing"), held("Pair"), held("Closed")]).toEqual([
			undefined,
			undefined,
			undefined,
			undefined,
		]);
	});

	it("leaves it out for a component that exposes over a root component", () => {
		const source = `${API}function Box() {\n  return <input type="checkbox" />;\n}\nexport function Exposed() {\n  function focus() {}\n  defineExpose({ focus });\n  return <Box />;\n}\n`;
		const result = run(source);
		expect(result.diagnostics).toEqual([]);
		const of = (name: string) => result.api!.components.find((each) => each.name === name)!;
		expect([of("Box").refFallthrough, of("Exposed").refFallthrough]).toEqual([true, undefined]);
	});

	it("says so for a rest spread on the root element itself", () => {
		const source = `${API}export function Own({ label, ...rest }: { label: string }) {\n  defineOptions({ inheritAttrs: false });\n  return <input aria-label={label} {...rest} />;\n}\n`;
		const result = run(source);
		expect(result.diagnostics).toEqual([]);
		expect(result.api!.components[0]!.refFallthrough).toBe(true);
	});
});

describe("what a parent passes", () => {
	it("lowers undeclared attributes and DOM listeners as the fallthrough element's, in source order", () => {
		const { module, diagnostics } = parent(
			'<Save id="s" title="Save" aria-pressed={on.value} type="submit" onPick={() => {}} onFocus={() => {}} class="a" />',
			"const on = ref(false);",
		);
		expect(diagnostics).toEqual([]);
		expect(
			componentNode(module).attributes.map((each) =>
				each.kind === "Prop" || each.kind === "Static" || each.kind === "Bound"
					? `${each.kind} ${each.name}`
					: each.kind === "Event" || each.kind === "Listener"
						? `${each.kind} ${each.event}`
						: each.kind,
			),
		).toEqual([
			"Static id",
			"Prop title",
			"Bound aria-pressed",
			"Static type",
			"Listener pick",
			"Event focus",
			"Class",
		]);
	});

	it("checks them against the fallthrough element", () => {
		// `placeholder` is no attribute of a <button>, and `svae` no event at all.
		const { source, diagnostics } = parent(
			'<Save title="Save" placeholder="x" onSvae={() => {}} />',
		);
		expect(problems(source, diagnostics)).toEqual(["UF3035 placeholder", "UF3036 onSvae"]);
	});

	it("passes them through a root component, to its root", () => {
		const { diagnostics } = parent('<Wrapped title="Save" id="s" onClick={() => {}} />');
		expect(diagnostics).toEqual([]);
	});

	it("puts them on the rest's element with inheritAttrs: false", () => {
		const { source, diagnostics } = parent(
			'<Field label="Email" placeholder="you@example.com" type="email" onFocus={() => {}} />',
		);
		expect(diagnostics).toEqual([]);
		// A <label> attribute is no <input> one.
		const other = parent('<Field label="Email" for="x" />');
		expect(problems(other.source, other.diagnostics)).toEqual(["UF3035 for"]);
		expect(source).toBeDefined();
	});

	it("rejects them where the child takes nothing", () => {
		const { source, diagnostics } = parent(
			'<div><Pair id="a" onClick={() => {}} /><Closed class="b" title="t" /></div>',
		);
		expect(problems(source, diagnostics)).toEqual([
			"UF3045 id",
			"UF3045 onClick",
			"UF3045 class",
			"UF3045 title",
		]);
	});

	it("rejects a listener option on a listener that falls through", () => {
		const { diagnostics } = parent('<Save title="Save" onClickOnce={() => {}} />');
		expect(codes(diagnostics)).toEqual(["UF1002"]);
	});

	it("reads a named handler that falls through as an element's (no UF3029)", () => {
		const { diagnostics } = parent(
			'<Save title="Save" onClick={track} />',
			"const n = ref(0);\n  function track(event: MouseEvent) {\n    n.value = event.button;\n  }",
		);
		expect(diagnostics).toEqual([]);
	});
});

describe("a ref on a component", () => {
	it("holds the root element of a child that exposes nothing, through a root component", () => {
		for (const child of ["Save", "Wrapped"]) {
			const { diagnostics } = parent(
				`<${child} ref={save} title="Save" />`,
				"const save = useTemplateRef<HTMLButtonElement>();",
			);
			expect(diagnostics).toEqual([]);
		}
	});

	it("is typed as that root element", () => {
		const wrong = parent(
			'<Save ref={save} title="Save" />',
			"const save = useTemplateRef<HTMLInputElement>();",
		);
		expect(problems(wrong.source, wrong.diagnostics)).toEqual(["UF3046 ref={save}"]);
		const untyped = parent('<Save ref={save} title="Save" />', "const save = useTemplateRef();");
		expect(codes(untyped.diagnostics)).toEqual(["UF3046"]);
	});

	it("holds nothing on a root that is not one element", () => {
		const { diagnostics } = parent(
			"<Pair ref={pair} />",
			"const pair = useTemplateRef<HTMLParagraphElement>();",
		);
		expect(codes(diagnostics)).toEqual(["UF3046"]);
	});

	it("holds the root even when the rest goes elsewhere, and only what a child exposes", () => {
		const field = parent(
			'<Field ref={field} label="Email" />',
			"const field = useTemplateRef<HTMLLabelElement>();",
		);
		expect(field.diagnostics).toEqual([]);
		const exposing = parent(
			"<Exposing ref={input} />",
			"const input = useTemplateRef<HTMLInputElement>();",
		);
		expect(codes(exposing.diagnostics)).toEqual(["UF3046"]);
	});
});

describe("the props' rest", () => {
	const rest = (body: string, options = true) =>
		`${API}export function Field({ label, items, ...rest }: { label: string; items: string[] }) {\n  ${options ? "defineOptions({ inheritAttrs: false });\n  " : ""}${body}\n}\n`;

	it("is spread whole on one element", () => {
		expect(run(rest("return <p {...rest}>{label}</p>;")).diagnostics).toEqual([]);
	});

	it("needs inheritAttrs: false, which its fix adds", () => {
		const source = rest("return <p {...rest}>{label}</p>;", false);
		const { diagnostics } = run(source);
		expect(problems(source, diagnostics)).toEqual(["UF2001 ...rest"]);
		expect(applyAndRecheck(source, diagnostics)).toContain(
			"defineOptions({ inheritAttrs: false });",
		);
	});

	it("adds defineOptions to the authoring import where it is missing", () => {
		const source = `import { ref } from "@uxfront/unframework";\nexport function Field({ label, ...rest }: { label: string }) {\n  const on = ref(false);\n  return <p {...rest} class={on.value ? "on" : "off"}>{label}</p>;\n}\n`;
		const { diagnostics } = run(source);
		expect(codes(diagnostics)).toEqual(["UF2001"]);
		const fixed = applyAndRecheck(source, diagnostics);
		expect(fixed).toContain('import { ref, defineOptions } from "@uxfront/unframework";');
	});

	it("is used in no other way", () => {
		for (const [body, problem] of [
			["return <p title={rest.id}>{label}</p>;", "UF2001 rest"],
			["return <div><p {...rest} /><p {...rest} /></div>;", "UF2001 {...rest}"],
			[
				"return <ul>{items.map((each) => <li key={each} {...rest}>{each}</li>)}</ul>;",
				"UF2001 {...rest}",
			],
			["const copy = rest;\n  return <p>{label}</p>;", "UF2001 rest"],
		] as const) {
			const source = rest(body);
			expect(problems(source, run(source).diagnostics)).toContain(problem);
		}
	});
});

describe("the props' rest on a component (ADR-0136)", () => {
	const SLOTS =
		'import { defineEmits, defineExpose, defineModel, defineOptions, defineSlots, useTemplateRef } from "@uxfront/unframework";\n';
	/** A control whose root is its <input>, and a shell that renders its default slot once. */
	const BASES = `${SLOTS}
function Control() {
  const checked = defineModel<boolean>("checked", { default: false });
  const emit = defineEmits<{ toggle: [] }>();
  return <input type="checkbox" v-model={checked.value} onChange={() => emit("toggle")} />;
}
function Shell() {
  const slots = defineSlots<{ default?(): any; each?(): any }>();
  return <label class="shell">{slots.default?.()}</label>;
}
function Many({ items }: { items: string[] }) {
  const slots = defineSlots<{ default?(): any }>();
  return <ul>{items.map((item) => <li key={item}>{slots.default?.()}</li>)}</ul>;
}
function Closed() {
  defineOptions({ inheritAttrs: false });
  return <input />;
}
function Pair() {
  return <><p>a</p><p>b</p></>;
}
function Exposing() {
  const input = useTemplateRef<HTMLInputElement>();
  function focus() {
    input.value?.focus();
  }
  defineExpose({ focus });
  return <input ref={input} />;
}
`;
	/** A component that spreads its rest as `body` says, after the bases. */
	const spread = (body: string, options = true) =>
		`${BASES}export function Switch({ size, items, ...rest }: { size: string; items: string[] }) {\n  ${options ? "defineOptions({ inheritAttrs: false });\n  " : ""}return ${body};\n}\n`;
	const apiOf = (result: ReturnType<typeof run>, name: string) =>
		result.api!.components.find((each) => each.name === name)!;

	it("is spread on one component in a fill its child renders once", () => {
		const source = spread("<Shell class={size}><Control {...rest} /></Shell>");
		const result = run(source);
		expect(result.diagnostics).toEqual([]);
		const api = apiOf(result, "Switch");
		expect(api.fallthroughTag).toBe("input");
		expect(api.refTag).toBe("input");
		expect(api.restRef).toBe(true);
		expect(api.refFallthrough).toBe(true);
		expect(api.rootDeclarations).toEqual([
			{ name: "checked", kind: "model", component: "Control", through: "Switch", reason: "rest" },
			{ name: "toggle", kind: "event", component: "Control", through: "Switch", reason: "rest" },
		]);
	});

	it("lets an element in a fill its child renders once spread it too", () => {
		const source = spread("<Shell><input {...rest} /></Shell>");
		const result = run(source);
		expect(result.diagnostics).toEqual([]);
		expect(apiOf(result, "Switch").refTag).toBe("label");
		expect(apiOf(result, "Switch").refFallthrough).toBeUndefined();
	});

	it("reports what it doesn't apply to", () => {
		for (const [body, message] of [
			["<Shell><Control {...rest} /><Control {...rest} /></Shell>", "spread twice"],
			["<Shell><Control {...rest} /><input {...rest} /></Shell>", "spread twice"],
			[
				"<ul>{items.map((item) => <li key={item}><Control {...rest} /></li>)}</ul>",
				"inside a list",
			],
			["<Many items={items}><Control {...rest} /></Many>", "renders the slot `default` more"],
			["<Shell><Closed {...rest} /></Shell>", "spreads no `...rest` of its own"],
			["<Shell><Pair {...rest} /></Shell>", "not one element or one component"],
			["<Control {...rest} />", "the root"],
			["<><Shell /><Control {...rest} /></>", "is not one element or one component"],
		] as const) {
			const source = spread(body);
			const { diagnostics } = run(source);
			expect(problems(source, diagnostics), body).toContain("UF2001 {...rest}");
			expect(diagnostics.find((each) => each.code === "UF2001")!.message, body).toContain(message);
		}
	});

	it("reports it in the fill of a child whose API can't be read, or of a slot it doesn't declare", () => {
		const unread = `${BASES}import Unknown from "./Unknown.uf.tsx";\nexport function Switch({ ...rest }: {}) {\n  defineOptions({ inheritAttrs: false });\n  return <Shell><Unknown><Control {...rest} /></Unknown></Shell>;\n}\n`;
		const unreadRun = run(unread);
		expect(problems(unread, unreadRun.diagnostics)).toContain("UF2001 {...rest}");
		expect(unreadRun.diagnostics.find((each) => each.code === "UF2001")!.message).toContain(
			"the API of Unknown can't be read",
		);
		const undeclared = spread("<Shell>{{ other: () => <Control {...rest} /> }}</Shell>");
		const undeclaredRun = run(undeclared);
		expect(codes(undeclaredRun.diagnostics)).toEqual(["UF3038", "UF2001"]);
		expect(undeclaredRun.diagnostics[1]!.message).toContain("Shell declares no slot `other`");
		const closed = spread("<Closed><Control {...rest} /></Closed>");
		expect(codes(run(closed).diagnostics)).toEqual(["UF3038", "UF2001"]);
	});

	it("needs inheritAttrs: false, as on an element", () => {
		const source = spread("<Shell><Control {...rest} /></Shell>", false);
		const { diagnostics } = run(source);
		expect(problems(source, diagnostics)).toEqual(["UF2001 ...rest"]);
		expect(diagnostics[0]!.help).toContain("on one element or component");
	});

	it("is spread once on <component is>, which chooses among several", () => {
		const source = spread(
			'<Shell><component is={size === "a" ? Control : Closed} {...rest} /></Shell>',
		);
		const { diagnostics } = run(source);
		expect(problems(source, diagnostics)).toEqual(["UF2001 {...rest}"]);
		expect(diagnostics[0]!.message).toContain("one element or component");
	});

	it("takes no ref of the component's own on the rest's component", () => {
		const source = `${BASES}export function Switch({ ...rest }: {}) {\n  defineOptions({ inheritAttrs: false });\n  const control = useTemplateRef<HTMLInputElement>();\n  return <Shell><Control ref={control} {...rest} /></Shell>;\n}\n`;
		const { diagnostics } = run(source);
		expect(problems(source, diagnostics)).toEqual(["UF1002 ref={control}"]);
	});

	it("reports what a consumer passes that the rest's component declares, and a ref through one that exposes", () => {
		const source = `${spread("<Shell><Control {...rest} /></Shell>")}export function Page() {\n  return <div><Switch size="s" items={[]} checked={true} onToggle={() => {}} /></div>;\n}\nexport function Holder({ ...rest }: {}) {\n  defineOptions({ inheritAttrs: false });\n  return <Shell><Exposing {...rest} /></Shell>;\n}\nexport function Page2() {\n  const held = useTemplateRef<HTMLInputElement>();\n  return <div><Holder ref={held} /></div>;\n}\n`;
		const { diagnostics } = run(source);
		expect(problems(source, diagnostics)).toEqual([
			"UF1002 checked",
			"UF1002 onToggle",
			"UF3046 ref={held}",
		]);
		expect(diagnostics[0]!.message).toContain("through the props' rest Switch spreads on it");
		expect(diagnostics[2]!.message).toContain("`Holder` passes a ref on to `Exposing`");
	});
});

describe("what a parent cannot pass, and how it is told", () => {
	const module = (body: string) =>
		`import { defineEmits, defineExpose, defineOptions, defineSlots, ref, useTemplateRef } from "@uxfront/unframework";\n${body}`;
	const apiOf = (result: ReturnType<typeof run>, name: string) =>
		result.api!.components.find((each) => each.name === name)!;

	it("reports an attribute whose camel case is a prop, on every target alike", () => {
		const source = module(
			'function Tag({ ariaLabel, dataId }: { ariaLabel?: string; dataId?: string }) {\n  return <span>{ariaLabel ?? dataId}</span>;\n}\nexport function Page() {\n  return <div><Tag aria-label="hi" /><Tag data-id="x" /></div>;\n}\n',
		);
		const { diagnostics } = run(source);
		expect(problems(source, diagnostics)).toEqual(["UF3035 aria-label", "UF3035 data-id"]);
		expect(diagnostics[0]!.message).toContain("prop `ariaLabel`");
		expect(applyAndRecheck(source, diagnostics)).toContain(
			'<Tag ariaLabel="hi" /><Tag dataId="x" />',
		);
	});

	it("reports the props' rest spread inside a slot's fill, scoped or not", () => {
		for (const fill of [
			"{{ item: ({ item }) => <b {...rest}>{item}</b> }}",
			"<b {...rest}>{items[0]}</b>",
		]) {
			const source = module(
				`function List({ items }: { items: string[] }) {\n  const slots = defineSlots<{ default?(): any; item?(props: { item: string }): any }>();\n  return <ul>{items.map((item) => <li key={item}>{slots.item?.({ item })}{slots.default?.()}</li>)}</ul>;\n}\nexport function Box({ items, ...rest }: { items: string[] }) {\n  defineOptions({ inheritAttrs: false });\n  return <List items={items}>${fill}</List>;\n}\n`,
			);
			const { diagnostics } = run(source);
			expect(problems(source, diagnostics)).toEqual(["UF2001 {...rest}"]);
			expect(diagnostics[0]!.message).toContain("slot's fill");
		}
	});

	it("suggests the fallthrough element's attributes and DOM events for a misspelt name", () => {
		const { source, diagnostics } = parent(
			'<Save title="Save" tpye="submit" aria-pressd="true" onClik={() => {}} />',
		);
		expect(problems(source, diagnostics)).toEqual([
			"UF3035 tpye",
			"UF3035 aria-pressd",
			"UF3036 onClik",
		]);
		expect(diagnostics.map((each) => each.message.match(/Did you mean `([^`]+)`/)?.[1])).toEqual([
			"type",
			"aria-pressed",
			"onClick",
		]);
		expect(diagnostics[0]!.help).toContain("an attribute of <button>");
		// Never an attribute the element would reject by its name alone.
		const later = parent('<Save title="Save" autofocs />');
		expect(later.diagnostics.map((each) => each.message)).not.toContainEqual(
			expect.stringContaining("Did you mean"),
		);
		expect(applyAndRecheck(source, diagnostics)).toContain(
			'<Save title="Save" type="submit" aria-pressed="true" onClick={() => {}} />',
		);
	});

	it("reports a ref on a component whose root component exposes, saying why", () => {
		const source = module(
			"function SearchField() {\n  const input = useTemplateRef<HTMLInputElement>();\n  function focus() {\n    input.value?.focus();\n  }\n  defineExpose({ focus });\n  return <label>Search <input ref={input} /></label>;\n}\nfunction Wrap() {\n  return <SearchField />;\n}\nexport function Page() {\n  const wrap = useTemplateRef<HTMLLabelElement>();\n  return <Wrap ref={wrap} />;\n}\n",
		);
		const result = run(source);
		expect(apiOf(result, "Wrap").exposingRoot).toBe("SearchField");
		expect(codes(result.diagnostics)).toEqual(["UF3046"]);
		expect(result.diagnostics[0]!.message).toBe(
			"`Wrap` passes a ref on to `SearchField`, its root or the component its props' rest is spread on, which exposes functions `Wrap` does not expose: a ref on `Wrap` would hold those functions on most targets and an element on Vue.",
		);
	});

	it("checks what falls through to an SVG element as SVG's", () => {
		const source = module(
			'function G({ label, ...rest }: { label: string }) {\n  defineOptions({ inheritAttrs: false });\n  return <svg aria-label={label}><circle {...rest} r="1" /></svg>;\n}\nfunction Outer({ label }: { label: string }) {\n  return <G label={label} />;\n}\nexport function Page() {\n  return <div><G label="x" cx="1" stroke-width="2" /><Outer label="y" cy="2" /></div>;\n}\n',
		);
		const result = run(source);
		expect(result.diagnostics).toEqual([]);
		expect([
			apiOf(result, "G").fallthroughNamespace,
			apiOf(result, "Outer").fallthroughNamespace,
		]).toEqual(["svg", "svg"]);
		expect(
			componentNode(result.module).attributes.flatMap((each) =>
				each.kind === "Static" ? [each.name] : [],
			),
		).toEqual(["cx", "stroke-width"]);
	});

	it("passes a root component's own props, models and events on, through a chain", () => {
		const source = `import { defineEmits, defineModel, ref } from "@uxfront/unframework";
type Tone = "plain" | "loud";
function Base({ text, tone = "plain" }: { text: string; tone?: Tone }) {
  const emit = defineEmits<{ click: [count: number] }>();
  const value = defineModel<string>("value", { default: "idle" });
  return <button type="button" data-tone={tone} onClick={() => emit("click", 42)}>{text}: {value.value}</button>;
}
function Primary({ text }: { text: string }) {
  return <Base text={text} />;
}
function Launch({ text }: { text: string }) {
  return <Primary text={text} />;
}
export function Page() {
  const one = ref("a");
  const two = ref("b");
  const got = ref(0);
  return <div><Primary text="1" tone="loud" v-model:value={one.value} onClick={(count) => (got.value = count)} /><Launch text="2" tone="loud" v-model:value={two.value} onClick={(count) => (got.value = count)} /><p>{got.value}</p></div>;
}
`;
		const result = run(source);
		expect(result.diagnostics).toEqual([]);
		const forwards = {
			props: [
				{
					name: "tone",
					optional: true,
					type: "Tone",
					references: ["Tone"],
					literals: ['"plain"', '"loud"'],
					default: '"plain"',
				},
			],
			models: [{ name: "value", optional: true, type: "string", default: '"idle"' }],
			events: [{ name: "click", parameters: [{ name: "count", type: "number" }] }],
		};
		for (const name of ["Primary", "Launch"]) {
			const api = apiOf(result, name);
			expect(api.forwards).toEqual(forwards);
			expect(api.props.map((each) => each.name)).toEqual(["text", "tone"]);
			expect(api.rootDeclarations).toBeUndefined();
			// The lowering copies them, and keeps them out of the component's own props.
			const lowered = result.module!.components.find((each) => each.name === name)!;
			expect(lowered.forwards).toEqual(forwards);
			expect(lowered.props.map((each) => each.name)).toEqual(["text"]);
		}
		// A parent passes them as declared: a prop, a model binding and an event's listener.
		const page = result.module!.components.find((each) => each.name === "Page")!;
		const passed = page.render.kind === "Element" ? page.render.children : [];
		expect(
			passed.flatMap((child) =>
				child.kind === "Component" ? [child.attributes.map((each) => each.kind)] : [],
			),
		).toEqual([
			["Prop", "Prop", "ModelBinding", "Listener"],
			["Prop", "Prop", "ModelBinding", "Listener"],
		]);
	});

	it("passes on a prop and an event the component also sets on its root component", () => {
		const source = module(
			'function Base({ text, tone }: { text: string; tone?: string }) {\n  const emit = defineEmits<{ click: [n: number] }>();\n  return <button type="button" title={tone} onClick={() => emit("click", 42)}>{text}</button>;\n}\nfunction Accent() {\n  const emit = defineEmits<{ pressed: [] }>();\n  return <Base text="go" tone="loud" onClick={() => emit("pressed")} />;\n}\nfunction Wrap() {\n  return <Accent />;\n}\nexport function Page() {\n  const out = ref(0);\n  return <div><Accent text="mine" tone="soft" onPressed={() => {}} onClick={(n) => (out.value = n)} /><p>{out.value}</p></div>;\n}\n',
		);
		const result = run(source);
		expect(result.diagnostics).toEqual([]);
		// Optional to a consumer, which may leave them out, since the component sets them; its
		// forwards keep Base's own optionality, which the targets type them with.
		const accent = apiOf(result, "Accent");
		// Both are held: whether a consumer passes them at all decides the value.
		expect(accent.props).toEqual([
			{ name: "text", optional: true, type: "string", held: true },
			{ name: "tone", optional: true, type: "string", held: true },
		]);
		expect(accent.forwards!.props).toEqual([
			{ name: "text", optional: false, type: "string", held: true },
			{ name: "tone", optional: true, type: "string", held: true },
		]);
		// And so they are to a component that only passes them on, further up the chain.
		expect(apiOf(result, "Wrap").forwards!.props).toEqual(accent.props);
		expect(apiOf(result, "Accent").events.map((each) => each.name)).toEqual(["pressed", "click"]);
	});

	it("checks a misspelt name against what passes on", () => {
		const source = module(
			'function Base({ tone, dataNote }: { tone?: "plain" | "loud"; dataNote?: string }) {\n  const emit = defineEmits<{ click: [n: number] }>();\n  return <button type="button" title={tone ?? dataNote} onClick={() => emit("click", 1)}>x</button>;\n}\nfunction Primary() {\n  return <Base />;\n}\nexport function Page() {\n  return <div><Primary tnoe="x" /><Primary onClik={() => {}} /><Primary data-note="n" /><Primary tone="quiet" /></div>;\n}\n',
		);
		const { diagnostics } = run(source);
		// The root component's literal union holds for what passes on (UF3039).
		expect(problems(source, diagnostics)).toEqual([
			"UF3035 tnoe",
			"UF3036 onClik",
			"UF3035 data-note",
			'UF3039 "quiet"',
		]);
		expect(
			diagnostics.slice(0, 3).map((each) => each.message.match(/Did you mean `([^`]+)`/)?.[1]),
		).toEqual(["tone", "onClick", undefined]);
		// As for a prop of its own (UF3035's kebab-case rule).
		expect(diagnostics[2]!.help).toBe("Pass the prop by its own name, `dataNote`.");
	});

	it("reports a model the component binds itself, and what reaches a generic root", () => {
		const source = `import { defineEmits, defineModel, ref } from "@uxfront/unframework";
function Base({ text }: { text: string }) {
  const value = defineModel<string>("value", { default: "idle" });
  return <button type="button">{text}: {value.value}</button>;
}
function Held() {
  const own = ref("a");
  return <Base text="x" v-model:value={own.value} />;
}
function Outer() {
  return <Held />;
}
function List<T>({ items }: { items: Array<T> }) {
  const emit = defineEmits<{ pick: [item: T] }>();
  return <button type="button" onClick={() => emit("pick", items[0]!)}>{items.length}</button>;
}
function Users() {
  return <List items={[1, 2]} />;
}
export function Page() {
  const mine = ref("b");
  return <div><Held v-model:value={mine.value} /><Outer v-model:value={mine.value} /><Users items={[3]} onPick={() => {}} /></div>;
}
`;
		const result = run(source);
		expect(problems(source, result.diagnostics)).toEqual([
			"UF1002 v-model:value",
			"UF1002 v-model:value",
			"UF1002 items",
			"UF1002 onPick",
		]);
		expect(result.diagnostics[0]!.message).toBe(
			"`v-model:value` reaches Base's own model `value`, which Held binds on its root itself: a model a consumer binds too would have two owners, which drift apart (ADR-0130).",
		);
		expect(result.diagnostics[0]!.help).toBe(
			"Declare the model on Held, and bind it on Base with Held's own.",
		);
		expect(result.diagnostics[3]!.message).toBe(
			"`onPick` reaches List's own `pick` event through Users's root, and List has type parameters, which the targets cannot give a consumer's value alike (ADR-0130).",
		);
		expect(apiOf(result, "Held").forwards).toEqual({
			props: [{ name: "text", optional: false, type: "string", held: true }],
			models: [],
			events: [],
		});
		expect(apiOf(result, "Outer").rootDeclarations).toEqual([
			{ name: "value", kind: "model", component: "Base", through: "Held", reason: "bound" },
		]);
		expect(apiOf(result, "Users").forwards).toBeUndefined();
	});

	it("gives the same API when it fills it again", () => {
		const source = module(
			'function Base({ tone }: { tone?: string }) {\n  const emit = defineEmits<{ click: [n: number] }>();\n  return <button type="button" title={tone} onClick={() => emit("click", 1)}>x</button>;\n}\nfunction Primary() {\n  return <Base />;\n}\nexport function Launch() {\n  return <Primary />;\n}\n',
		);
		const result = run(source);
		const apis = result.api!.components;
		const before = JSON.stringify(apis);
		const program = parseModule("Test.uf.tsx", source).program;
		const nodes = program.body.flatMap((statement) => {
			const fn = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
			return fn?.type === "FunctionDeclaration" && fn.id ? [fn] : [];
		});
		fillRootComponents(
			nodes.map((node) => ({ node, api: apis.find((each) => each.name === node.id!.name)! })),
			(name) => apis.find((each) => each.name === name.name),
		);
		expect(JSON.stringify(apis)).toBe(before);
		expect(apiOf(result, "Launch").props.map((each) => each.name)).toEqual(["tone"]);
	});

	it("checks a fallthrough listener's accessibility with the root's own attributes", () => {
		// A role and a tabindex of the root's own make its listeners reachable (no UF3030).
		const reachable = module(
			'function Box({ label }: { label: string }) {\n  return <div role="button" tabindex="0" aria-label={label}>x</div>;\n}\nexport function Page() {\n  return <Box label="x" onDblclick={() => {}} />;\n}\n',
		);
		expect(run(reachable).diagnostics).toEqual([]);
		// A role-less <div> root is reported as the same listener on the <div> is (UF3030 twice).
		const card = module(
			'function Card({ label }: { label: string }) {\n  return <div class="card">{label}</div>;\n}\nexport function Page() {\n  return <Card label="x" onClick={() => {}} />;\n}\n',
		);
		expect(codes(run(card).diagnostics)).toEqual(["UF3030", "UF3030"]);
		// The root's own key listener counts, and a consumer's role and tabindex count too.
		const keyed = module(
			'function Card({ label }: { label: string }) {\n  return <div role="button" tabindex="0" onKeydown={() => {}}>{label}</div>;\n}\nfunction Plain({ label }: { label: string }) {\n  return <div>{label}</div>;\n}\nexport function Page() {\n  return <section><Card label="x" onClick={() => {}} /><Plain label="y" role="button" tabindex="0" onClick={() => {}} onKeydown={() => {}} /></section>;\n}\n',
		);
		expect(run(keyed).diagnostics).toEqual([]);
	});

	it("suggests no name that would be rejected too", () => {
		const source = module(
			'function Card() {\n  const slots = defineSlots<{ title?(): any }>();\n  return <button type="button">{slots.title?.()}</button>;\n}\nfunction Tag({ ariaLabel }: { ariaLabel?: string }) {\n  return <span>{ariaLabel}</span>;\n}\nfunction Base<T>({ text }: { text: string; item?: T }) {\n  const emit = defineEmits<{ click: [n: number] }>();\n  return <button type="button" onClick={() => emit("click", 1)}>{text}</button>;\n}\nfunction Primary({ text }: { text: string }) {\n  return <Base text={text} />;\n}\nexport function Page() {\n  return <div><Card titel="x" /><Tag aria-labl="x" /><Primary text="go" onClik={() => {}} /></div>;\n}\n',
		);
		const meant = run(source).diagnostics.map(
			(each) => each.message.match(/Did you mean `([^`]+)`/)?.[1] ?? null,
		);
		// Not the slot `title`, nor `aria-label` for the prop `ariaLabel`, nor the generic Base's own
		// `click`, which does not pass on (ADR-0130).
		expect(meant).toEqual([null, "ariaLabel", null]);
	});

	it("names a slot passed as an attribute a slot", () => {
		const source = module(
			'function Card() {\n  const slots = defineSlots<{ title?(): any }>();\n  return <button type="button">{slots.title?.()}</button>;\n}\nexport function Page() {\n  return <Card title="x" />;\n}\n',
		);
		const { diagnostics } = run(source);
		expect(problems(source, diagnostics)).toEqual(["UF3035 title"]);
		expect(diagnostics[0]!.message).toContain("is a slot of Card");
	});

	it("rejects the props' rest on <component is> once", () => {
		const source = module(
			'export function Box({ tag, ...rest }: { tag: "h2" | "h3" }) {\n  defineOptions({ inheritAttrs: false });\n  return <component is={tag} {...rest}>x</component>;\n}\n',
		);
		const result = run(source);
		expect(problems(source, result.diagnostics)).toEqual(["UF2001 {...rest}"]);
		expect(apiOf(result, "Box").fallthroughTag).toBeUndefined();
	});

	it("adds defineOptions to the import once for two components", () => {
		const source = `import { ref } from "@uxfront/unframework";\nexport function A({ label, ...rest }: { label: string }) {\n  const on = ref(false);\n  return <p {...rest} class={on.value ? "on" : "off"}>{label}</p>;\n}\nexport function B({ label, ...rest }: { label: string }) {\n  const on = ref(true);\n  return <p {...rest} class={on.value ? "on" : "off"}>{label}</p>;\n}\n`;
		const { diagnostics } = run(source);
		expect(codes(diagnostics)).toEqual(["UF2001", "UF2001"]);
		expect(applyAndRecheck(source, diagnostics)).toContain(
			'import { ref, defineOptions } from "@uxfront/unframework";',
		);
	});
});

describe("<component is> with component candidates", () => {
	it("passes them class and style, and reports the rest of what would fall through", () => {
		const { source, diagnostics } = parent(
			'<component is={on.value ? Save : Wrapped} title="Save" class="a" id="x" onClick={() => {}} />',
			"const on = ref(false);",
		);
		expect(problems(source, diagnostics)).toEqual(["UF1002 id", "UF1002 onClick"]);
	});
});

describe("a default that passes on (ADR-0140)", () => {
	const CASE = new URL(
		"../../../tests/integration/cases/fallthrough/root-component-own-values/",
		import.meta.url,
	).pathname;
	/** The API of a module of the case, or `source` as `file` there, with its imports' APIs. */
	const apiOf = async (
		file: string,
		imports: Record<string, ModuleApi>,
		source?: string,
	): Promise<ModuleApi> => {
		const written = source ?? (await readFile(`${CASE}${file}`, "utf8"));
		const oracle = createSyntacticOracle({
			root: CASE,
			readFile: (path) =>
				path === `${CASE}${file}`
					? Promise.resolve(written)
					: readFile(path, "utf8").catch(() => undefined),
		});
		const parsed = parseModule(file, written);
		const shapes = new Map<string, TypeShape>();
		for (const query of shapeQueries(parsed)) {
			shapes.set(`${query.span.start}:${query.span.end}`, await oracle.resolveShape(query));
		}
		const result = analyze(parsed, {
			shapes: (span) => shapes.get(`${span.start}:${span.end}`),
			imports: new Map(
				Object.entries(imports).map(([name, api]) => [`./${name}`, { ...api, file: name }]),
			),
		});
		expect(result.diagnostics.filter((each) => each.severity === "error")).toEqual([]);
		return result.api!;
	};
	const tone = (api: ModuleApi) => {
		const [component] = api.components;
		return [
			component!.props.find((each) => each.name === "tone"),
			component!.forwards?.props.find((each) => each.name === "tone"),
		];
	};

	it("drops the default of a held prop, and keeps it where the prop only passes through", async () => {
		const base = await apiOf("Base.uf.tsx", {});
		expect(tone(base)[0]).toMatchObject({ default: '"plain"' });
		// Accent sets `tone` on Base itself, and Wrap's root, Accent, holds it: neither renders
		// Base's default when a consumer leaves it out.
		const accent = await apiOf("Accent.uf.tsx", { "Base.uf.tsx": base });
		const wrap = await apiOf("Wrap.uf.tsx", { "Accent.uf.tsx": accent });
		for (const api of [accent, wrap]) {
			for (const member of tone(api)) {
				expect(member).toMatchObject({ name: "tone", held: true });
				expect(member).not.toHaveProperty("default");
			}
		}
		// A pure pass-through, whose root holds nothing, keeps it.
		const plain = await apiOf(
			"Plain.uf.tsx",
			{ "Base.uf.tsx": base },
			'import Base from "./Base.uf.tsx";\n\nexport default function Plain({ text }: { text: string }) {\n  return <Base text={text} />;\n}\n',
		);
		for (const member of tone(plain)) {
			expect(member).toMatchObject({ name: "tone", default: '"plain"' });
			expect(member).not.toHaveProperty("held");
		}
	});
});
