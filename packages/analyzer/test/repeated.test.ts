// Whether a component may render a slot more than once at a time (ADR-0126): computed once, in
// the API, and copied onto the slot's declaration by the lowering.
import type { ComponentApi, ModuleApi } from "@unframework.dev/ir";
import { parseModule } from "@unframework.dev/parser";
import { describe, expect, it } from "vitest";

import { analyze } from "../src/index.ts";
import { codes, run } from "./helpers.ts";

const API =
	'import { defineSlots, Transition, Teleport } from "@uxfront/unframework";\nimport type { Element } from "@uxfront/unframework";\n';

const SLOTS =
	"const slots = defineSlots<{ default?(): Element; title?(): Element; row?(props: { n: number }): Element }>();";

/** The slots a component may render more than once at a time, from its API and its declaration. */
function repeated(
	source: string,
	imports: ReadonlyMap<string, ModuleApi> = new Map(),
	name = "Test",
): Array<string> {
	const result = run(`${API}${source}`, "Test.uf.tsx", { imports });
	expect(codes(result.diagnostics)).toEqual([]);
	const api = result.api!.components.find((each) => each.name === name)!;
	const fromApi = api.slots.flatMap((slot) => (slot.repeated ? [slot.name] : []));
	const component = result.module!.components.find((each) => each.name === name)!;
	const declared = (component.slots?.slots ?? []).flatMap((slot) =>
		slot.repeated ? [slot.name] : [],
	);
	// One rule, read by the parent's API and by the component's own lowering.
	expect(declared).toEqual(fromApi);
	return fromApi;
}

/** A component that renders its slot once per row, `row` for a scoped one, `title` otherwise. */
function child(file: string, body: string, name = "List"): ModuleApi {
	const { api, diagnostics } = analyze(
		parseModule(
			file,
			`${API}export default function ${name}({ items }: { items: number[] }) {\n  ${SLOTS}\n  return ${body};\n}`,
		),
	);
	expect(codes(diagnostics)).toEqual([]);
	return { ...api!, file };
}

const PER_ROW = child(
	"List.uf.tsx",
	"<ul>{items.map((n) => <li key={n}>{slots.title?.()}{slots.row?.({ n })}{slots.default?.()}</li>)}</ul>",
);
const ONCE = child(
	"List.uf.tsx",
	"<div>{slots.title?.()}{slots.row?.({ n: 1 })}{slots.default?.()}</div>",
);

function component(render: string, props = "{ items, on }: { items: number[]; on: boolean }") {
	return `export default function Test(${props}) {\n  ${SLOTS}\n  return ${render};\n}`;
}

describe("repeated slots (ADR-0126)", () => {
	it("sets nothing for a slot rendered once", () => {
		const result = run(`${API}${component("<p>{slots.default?.()}{slots.title?.()}</p>")}`);
		expect(result.api!.components[0]!.slots.some((slot) => "repeated" in slot)).toBe(false);
		expect(result.module!.components[0]!.slots!.slots.some((slot) => "repeated" in slot)).toBe(
			false,
		);
	});

	describe("an outlet under a list", () => {
		it("repeats the default slot, a named one and a scoped one", () => {
			expect(
				repeated(
					component(
						"<ul>{items.map((n) => <li key={n}>{slots.default?.()}{slots.title?.()}{slots.row?.({ n })}</li>)}</ul>",
					),
				),
			).toEqual(["default", "title", "row"]);
		});

		it("repeats it in a list inside a conditional, and with a fallback", () => {
			expect(
				repeated(
					component(
						"<ul>{on ? items.map((n) => <li key={n}>{slots.default?.() ?? n}</li>) : null}</ul>",
					),
				),
			).toEqual(["default"]);
		});

		it("repeats it in a `<component is>` under a list", () => {
			expect(
				repeated(
					component(
						'<ul>{items.map((n) => <li key={n}><component is={on ? "a" : "button"}>{slots.default?.()}</component></li>)}</ul>',
					),
				),
			).toEqual(["default"]);
		});

		it("leaves a slot outside the list alone", () => {
			expect(
				repeated(
					component(
						"<div>{slots.title?.()}<ul>{items.map((n) => <li key={n}>{n}</li>)}</ul></div>",
					),
				),
			).toEqual([]);
		});
	});

	describe("two outlets of one slot", () => {
		it("repeats a slot rendered in two places that render together", () => {
			expect(
				repeated(
					component(
						"<div><header>{slots.default?.()}</header><footer>{slots.default?.()}</footer></div>",
					),
				),
			).toEqual(["default"]);
		});

		it("repeats two outlets in one branch", () => {
			expect(
				repeated(
					component("<div>{on ? <p>{slots.default?.()}{slots.default?.()}</p> : null}</div>"),
				),
			).toEqual(["default"]);
		});

		it("repeats an outlet beside a conditional that holds another", () => {
			expect(
				repeated(component("<div>{slots.default?.()}{on && <b>{slots.default?.()}</b>}</div>")),
			).toEqual(["default"]);
		});

		it("leaves two branches of one conditional alone", () => {
			expect(
				repeated(
					component("<div>{on ? <b>{slots.default?.()}</b> : <i>{slots.default?.()}</i>}</div>"),
				),
			).toEqual([]);
		});

		it("leaves every branch of an else-if chain alone", () => {
			expect(
				repeated(
					component(
						"<div>{on ? <b>{slots.default?.()}</b> : items.length ? <i>{slots.default?.()}</i> : <u>{slots.default?.()}</u>}</div>",
					),
				),
			).toEqual([]);
		});

		it("leaves the cases of a `<component is>` alone", () => {
			expect(
				repeated(
					component(
						'<component is={on ? "a" : "button"}>{on ? <b>{slots.default?.()}</b> : <i>{slots.default?.()}</i>}</component>',
					),
				),
			).toEqual([]);
		});

		it("repeats two branches a `<Transition>` animates, which render together as one leaves", () => {
			expect(
				repeated(
					component(
						'<div><Transition name="fade">{on ? <b>{slots.default?.()}</b> : <i>{slots.default?.()}</i>}</Transition></div>',
					),
				),
			).toEqual(["default"]);
		});

		it("repeats the branches of an else-if chain a `<Transition>` animates", () => {
			expect(
				repeated(
					component(
						'<div><Transition name="fade">{on ? <b>a</b> : items.length ? <i>{slots.default?.()}</i> : <u>{slots.default?.()}</u>}</Transition></div>',
					),
				),
			).toEqual(["default"]);
		});

		it("leaves one outlet under a `<Transition>` alone, and one in a teleport", () => {
			expect(
				repeated(
					component(
						'<div><Transition name="fade">{on && <b>{slots.default?.()}</b>}</Transition><Teleport to="body"><p>{slots.title?.()}</p></Teleport></div>',
					),
				),
			).toEqual([]);
		});

		it("leaves an outlet in another slot's fallback alone", () => {
			expect(repeated(component("<p>{slots.title?.() ?? slots.default?.()}</p>"))).toEqual([]);
		});
	});

	describe("an outlet in a child's fill", () => {
		const imports = (api: ModuleApi) => new Map([["./List.uf.tsx", api]]);
		const parent = (fill: string) =>
			`import List from "./List.uf.tsx";\n${component(`<List items={items}>${fill}</List>`)}`;

		it("repeats the default slot in the default fill of a child that renders it per row", () => {
			expect(repeated(parent("{slots.default?.()}"), imports(PER_ROW))).toEqual(["default"]);
		});

		it("repeats it in a named fill of a child that renders it per row", () => {
			expect(
				repeated(parent("{{ title: () => <b>{slots.default?.()}</b> }}"), imports(PER_ROW)),
			).toEqual(["default"]);
		});

		it("repeats it in a scoped fill of a child that renders it per row", () => {
			expect(
				repeated(parent("{{ row: ({ n }) => <b>{slots.default?.() ?? n}</b> }}"), imports(PER_ROW)),
			).toEqual(["default"]);
		});

		it("repeats a slot forwarded to a slot the child renders per row", () => {
			expect(repeated(parent("{{ title: slots.title }}"), imports(PER_ROW))).toEqual(["title"]);
		});

		it("leaves the fills of a child that renders each slot once alone, a scoped one included", () => {
			expect(
				repeated(
					parent(
						"{{ title: () => <b>{slots.title?.()}</b>, row: ({ n }) => <i>{slots.default?.() ?? n}</i> }}",
					),
					imports(ONCE),
				),
			).toEqual([]);
		});

		it("repeats it in a fill of a child whose API can't be read", () => {
			const result = run(`${API}${parent("{slots.default?.()}")}`, "Test.uf.tsx", {
				imports: new Map(),
			});
			expect(
				result.api!.components[0]!.slots.find((slot) => slot.name === "default"),
			).toMatchObject({ repeated: true });
		});

		it("repeats it in a fill of a `<component is>` candidate that renders it per row", () => {
			const api = (render: string): ModuleApi => child("Other.uf.tsx", render, "Other");
			expect(
				repeated(
					`import List from "./List.uf.tsx";\nimport Other from "./Other.uf.tsx";\n${component(
						"<component is={on ? List : Other} items={items}>{slots.default?.()}</component>",
					)}`,
					new Map([
						["./List.uf.tsx", ONCE],
						[
							"./Other.uf.tsx",
							api("<ul>{items.map((n) => <li key={n}>{slots.default?.()}</li>)}</ul>"),
						],
					]),
				),
			).toEqual(["default"]);
		});

		it("reads the module's own components, through a chain of fills", () => {
			const source = `function Rows({ items }: { items: number[] }) {
  ${SLOTS}
  return <ul>{items.map((n) => <li key={n}>{slots.title?.()}</li>)}</ul>;
}
function Middle({ items }: { items: number[] }) {
  ${SLOTS}
  return <Rows items={items}>{{ title: () => <b>{slots.default?.()}</b> }}</Rows>;
}
${component("<Middle items={items}>{slots.title?.()}</Middle>")}`;
			expect(repeated(source, new Map(), "Middle")).toEqual(["default"]);
			expect(repeated(source)).toEqual(["title"]);
			expect(repeated(source, new Map(), "Rows")).toEqual(["title"]);
		});
	});

	it("names a child's repeated slot in the API a parent in another file reads", () => {
		const slots = (api: ModuleApi): Array<ComponentApi["slots"][number]> =>
			api.components[0]!.slots;
		expect(slots(PER_ROW)).toEqual([
			{ name: "default", optional: true, repeated: true },
			{ name: "title", optional: true, repeated: true },
			{ name: "row", optional: true, props: "{ n: number }", repeated: true },
		]);
		expect(slots(ONCE).some((slot) => "repeated" in slot)).toBe(false);
	});
});

describe("slots in a fill a child renders (ADR-0128)", () => {
	/** The slots a component renders inside a fill a child renders, from its API and declaration. */
	function inFill(
		source: string,
		imports: ReadonlyMap<string, ModuleApi> = new Map(),
		name = "Test",
	): Array<string> {
		const result = run(`${API}${source}`, "Test.uf.tsx", { imports });
		expect(codes(result.diagnostics)).toEqual([]);
		const api = result.api!.components.find((each) => each.name === name)!;
		const fromApi = api.slots.flatMap((slot) => (slot.inFill ? [slot.name] : []));
		const component = result.module!.components.find((each) => each.name === name)!;
		const declared = (component.slots?.slots ?? []).flatMap((slot) =>
			slot.inFill ? [slot.name] : [],
		);
		expect(declared).toEqual(fromApi);
		return fromApi;
	}

	const imports = (api: ModuleApi) => new Map([["./List.uf.tsx", api]]);
	const parent = (fill: string) =>
		`import List from "./List.uf.tsx";\n${component(`<List items={items}>${fill}</List>`)}`;
	/** `ONCE`, whose default slot it renders inside a fill a child renders. */
	const IN_FILL: ModuleApi = {
		...ONCE,
		components: ONCE.components.map((each) => ({
			...each,
			slots: each.slots.map((slot) =>
				slot.name === "default" ? { ...slot, inFill: true as const } : slot,
			),
		})),
	};

	it("sets nothing for a slot rendered outside any fill", () => {
		expect(inFill(component("<p>{slots.default?.()}{slots.title?.()}</p>"))).toEqual([]);
	});

	it("sets it in a scoped fill of a child that renders the fill once, which isn't repeated", () => {
		const source = parent("{{ row: ({ n }) => <b>{slots.default?.() ?? n}</b> }}");
		expect(inFill(source, imports(ONCE))).toEqual(["default"]);
		expect(repeated(source, imports(ONCE))).toEqual([]);
	});

	it("sets it in a named fill", () => {
		expect(
			inFill(
				parent("{{ title: () => <b>{slots.default?.()}{slots.title?.()}</b> }}"),
				imports(ONCE),
			),
		).toEqual(["default", "title"]);
	});

	it("leaves a plain default fill of a child alone, written as children or as a member", () => {
		expect(inFill(parent("{slots.default?.()}"), imports(ONCE))).toEqual([]);
		expect(
			inFill(parent("{{ default: () => <b>{slots.default?.()}</b> }}"), imports(ONCE)),
		).toEqual([]);
	});

	it("sets it in the default fill of a child whose default slot is `inFill`", () => {
		expect(inFill(parent("{slots.default?.()}"), imports(IN_FILL))).toEqual(["default"]);
		expect(
			inFill(parent("{{ default: () => <b>{slots.title?.()}</b> }}"), imports(IN_FILL)),
		).toEqual(["title"]);
	});

	it("leaves the default fill of a child whose API can't be read alone", () => {
		const result = run(`${API}${parent("{slots.default?.()}")}`, "Test.uf.tsx", {
			imports: new Map(),
		});
		expect(result.api!.components[0]!.slots.some((slot) => "inFill" in slot)).toBe(false);
	});

	it("sets it in the default fill of a `<component is>` candidate whose default slot is `inFill`", () => {
		expect(
			inFill(
				`import List from "./List.uf.tsx";\nimport Other from "./Other.uf.tsx";\n${component(
					"<component is={on ? List : Other} items={items}>{slots.default?.()}</component>",
				)}`,
				new Map([
					["./List.uf.tsx", ONCE],
					["./Other.uf.tsx", IN_FILL],
				]),
			),
		).toEqual(["default"]);
	});

	it("reads the module's own components, through a chain of fills", () => {
		const source = `function Once({ items }: { items: number[] }) {
  ${SLOTS}
  return <p>{slots.title?.()}</p>;
}
function Middle({ items }: { items: number[] }) {
  ${SLOTS}
  return <Once items={items}>{{ title: () => <b>{slots.default?.()}</b> }}</Once>;
}
${component("<Middle items={items}>{slots.title?.()}</Middle>")}`;
		expect(inFill(source, new Map(), "Middle")).toEqual(["default"]);
		expect(inFill(source)).toEqual(["title"]);
		expect(inFill(source, new Map(), "Once")).toEqual([]);
	});

	it("names it in the API a parent in another file reads", () => {
		const { api, diagnostics } = analyze(
			parseModule(
				"Action.uf.tsx",
				`${API}import List from "./List.uf.tsx";\n${component("<List items={items}>{{ row: () => slots.default?.() }}</List>").replace("Test", "Action")}`,
			),
			{ imports: imports(ONCE) },
		);
		expect(codes(diagnostics)).toEqual([]);
		expect(api!.components[0]!.slots.find((slot) => slot.name === "default")).toEqual({
			name: "default",
			optional: true,
			inFill: true,
		});
	});
});

describe("slots a component tests or forwards (ADR-0144)", () => {
	/** The slots a component tests or forwards, from its API and its declaration. */
	function tested(
		source: string,
		imports: ReadonlyMap<string, ModuleApi> = new Map(),
		name = "Test",
	): Array<string> {
		const result = run(`${API}${source}`, "Test.uf.tsx", { imports });
		expect(codes(result.diagnostics)).toEqual([]);
		const api = result.api!.components.find((each) => each.name === name)!;
		const fromApi = api.slots.flatMap((slot) => (slot.tested ? [slot.name] : []));
		const component = result.module!.components.find((each) => each.name === name)!;
		const declared = (component.slots?.slots ?? []).flatMap((slot) =>
			slot.tested ? [slot.name] : [],
		);
		expect(declared).toEqual(fromApi);
		return fromApi;
	}

	const imports = new Map([["./List.uf.tsx", ONCE]]);
	const parent = (fill: string) =>
		`import List from "./List.uf.tsx";\n${component(`<List items={items}>${fill}</List>`)}`;

	it("sets nothing for a slot it only renders, with or without a fallback", () => {
		expect(tested(component("<p>{slots.default?.()}{slots.title?.() ?? 'Untitled'}</p>"))).toEqual(
			[],
		);
	});

	it("sets it for a slot tested in a conditional or a logical and", () => {
		expect(
			tested(
				component(
					"<p>{slots.default ? <b>{slots.default?.()}</b> : null}{slots.title && <i>{slots.title?.()}</i>}</p>",
				),
			),
		).toEqual(["default", "title"]);
	});

	it("sets it for a slot tested inside a fill", () => {
		expect(
			tested(
				parent("{{ title: () => (slots.default ? <b>{slots.default?.()}</b> : null) }}"),
				imports,
			),
		).toEqual(["default"]);
	});

	it("sets it for a slot forwarded into the same slot, another slot, or a `<component is>`", () => {
		expect(tested(parent("{{ default: slots.default }}"), imports)).toEqual(["default"]);
		expect(tested(parent("{{ title: slots.default }}"), imports)).toEqual(["default"]);
		expect(tested(parent("{slots.default?.()}"), imports)).toEqual(["default"]);
		expect(tested(parent("<b>{slots.default?.()}</b>"), imports)).toEqual([]);
		expect(
			tested(
				`import List from "./List.uf.tsx";\nimport Other from "./Other.uf.tsx";\n${component(
					"<component is={on ? List : Other} items={items}>{{ title: slots.title }}</component>",
				)}`,
				new Map([
					["./List.uf.tsx", ONCE],
					["./Other.uf.tsx", ONCE],
				]),
			),
		).toEqual(["title"]);
	});

	it("names it in the API a parent in another file reads", () => {
		const { api, diagnostics } = analyze(
			parseModule(
				"Card.uf.tsx",
				`${API}${component("<p>{slots.default ? <b>{slots.default?.()}</b> : null}</p>").replace("Test", "Card")}`,
			),
		);
		expect(codes(diagnostics)).toEqual([]);
		expect(api!.components[0]!.slots.find((slot) => slot.name === "default")).toEqual({
			name: "default",
			optional: true,
			tested: true,
		});
	});
});

describe("slots a component renders inside a provider (ADR-0157)", () => {
	const PROVIDES =
		'import { defineSlots, provide } from "@uxfront/unframework";\nimport type { Element, InjectionKey } from "@uxfront/unframework";\n';

	/** A component that provides a key and renders its slots once, named `name`. */
	function provider(file: string, name = "Provider", provides = true): ModuleApi {
		const { api, diagnostics } = analyze(
			parseModule(
				file,
				`${PROVIDES}export const Key: InjectionKey<string> = Symbol("key");\nexport default function ${name}() {\n  const slots = defineSlots<{ default?(): Element; title?(): Element }>();\n  ${provides ? 'provide(Key, "value");\n  ' : ""}return <div>{slots.title?.()}{slots.default?.()}</div>;\n}`,
			),
		);
		expect(codes(diagnostics)).toEqual([]);
		return { ...api!, file };
	}

	/** The slots a component renders inside a provider, from its API and its declaration. */
	function wrapped(
		source: string,
		imports: ReadonlyMap<string, ModuleApi>,
		name = "Test",
	): Array<string> {
		const result = run(`${API}${source}`, "Test.uf.tsx", { imports });
		expect(codes(result.diagnostics)).toEqual([]);
		const api = result.api!.components.find((each) => each.name === name)!;
		const fromApi = api.slots.flatMap((slot) => (slot.wrapped ? [slot.name] : []));
		const component = result.module!.components.find((each) => each.name === name)!;
		const declared = (component.slots?.slots ?? []).flatMap((slot) =>
			slot.wrapped ? [slot.name] : [],
		);
		expect(declared).toEqual(fromApi);
		return fromApi;
	}

	const imports = new Map([["./Provider.uf.tsx", provider("Provider.uf.tsx")]]);
	const parent = (fill: string) =>
		`import Provider from "./Provider.uf.tsx";\n${component(`<Provider>${fill}</Provider>`)}`;

	it("names a component that calls `provide` in its API, and only it", () => {
		expect(imports.get("./Provider.uf.tsx")!.components[0]!.provides).toBe(true);
		expect(provider("Plain.uf.tsx", "Plain", false).components[0]).not.toHaveProperty("provides");
	});

	it("sets it for a slot in a default fill, a forward, an element and a named fill", () => {
		expect(wrapped(parent("{{ default: () => slots.default?.() }}"), imports)).toEqual(["default"]);
		expect(wrapped(parent("{slots.default?.()}"), imports)).toEqual(["default"]);
		expect(wrapped(parent("<section><b>{slots.default?.()}</b></section>"), imports)).toEqual([
			"default",
		]);
		expect(wrapped(parent("{{ title: slots.title }}"), imports)).toEqual(["title"]);
		expect(wrapped(parent("{{ title: () => <b>{slots.default?.()}</b> }}"), imports)).toEqual([
			"default",
		]);
	});

	it("sets nothing for a slot outside the provider, or in a child that doesn't provide", () => {
		expect(
			wrapped(
				`import Provider from "./Provider.uf.tsx";\n${component("<div><Provider />{slots.default?.()}</div>")}`,
				imports,
			),
		).toEqual([]);
		expect(
			wrapped(
				`import Plain from "./Plain.uf.tsx";\n${component("<Plain>{{ default: () => slots.default?.() }}</Plain>")}`,
				new Map([["./Plain.uf.tsx", provider("Plain.uf.tsx", "Plain", false)]]),
			),
		).toEqual([]);
	});

	it("sets it through a wrapper of a wrapper, in another file and in the same one", () => {
		const { api, diagnostics } = analyze(
			parseModule(
				"Wrapper.uf.tsx",
				`${API}import Provider from "./Provider.uf.tsx";\n${component("<Provider>{{ default: () => slots.default?.() }}</Provider>").replace("Test", "Wrapper")}`,
			),
			{ imports },
		);
		expect(codes(diagnostics)).toEqual([]);
		expect(api!.components[0]!.slots.find((slot) => slot.name === "default")).toEqual({
			name: "default",
			optional: true,
			wrapped: true,
		});
		expect(
			wrapped(
				`import Wrapper from "./Wrapper.uf.tsx";\n${component("<Wrapper><i>{slots.default?.()}</i></Wrapper>")}`,
				new Map([["./Wrapper.uf.tsx", { ...api!, file: "Wrapper.uf.tsx" }]]),
			),
		).toEqual(["default"]);
		// The outer component comes first, so its flag settles in a later round.
		expect(
			wrapped(
				`import Provider from "./Provider.uf.tsx";\nexport default ${component("<Inner><i>{slots.default?.()}</i></Inner>").replace("export default ", "")}\n${component("<Provider>{slots.default?.()}</Provider>").replace("export default function Test", "function Inner")}`,
				imports,
			),
		).toEqual(["default"]);
	});

	it("keeps two outlets in the branches of one conditional inside a provider once each", () => {
		expect(
			repeated(
				parent("<b>{on ? <i>{slots.default?.()}</i> : <u>{slots.default?.()}</u>}</b>"),
				imports,
			),
		).toEqual([]);
	});
});
