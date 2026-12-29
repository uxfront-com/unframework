// Solid's client render of composition's forms the corpus does not reach (src/composition.ts,
// src/models.ts): the fixtures are the emitter's own output (test/output.test.ts pins them). Each
// is rendered as a parent's compiled JSX passes its props, a slot's prop a getter that creates its
// content on every read, so a test counts how many times the output creates it.
import { createSignal } from "solid-js";
import type { Component, JSX } from "solid-js";
import { createComponent, insert, render } from "solid-js/web";
import { afterEach, expect, it } from "vitest";

/** A fixture's component, loaded by URL: its Solid TSX is not this package's to type-check. */
async function fixture(name: string): Promise<Component<Record<string, unknown>>> {
	const url = new URL(`./fixtures/${name}.tsx`, import.meta.url).href;
	const { default: component } = (await import(/* @vite-ignore */ url)) as {
		default: Component<Record<string, unknown>>;
	};
	return component;
}

/** A slot's content as a parent's compiled JSX passes it: new each time it is read. */
function content(text: string, created: { count: number }): () => JSX.Element {
	return () => {
		created.count += 1;
		const span = document.createElement("span");
		span.textContent = text;
		return span;
	};
}

/** What `ScopedRows` passes its `row` slot. */
interface Row {
	id: string;
	name: string;
}

/** `<b>{text()}</b>`, as Solid compiles it. */
function labeled(text: () => string): JSX.Element {
	const label = document.createElement("b");
	insert(label, text);
	return label;
}

const container = document.createElement("div");
let dispose: (() => void) | undefined;
afterEach(() => {
	dispose?.();
	container.replaceChildren();
	container.remove();
});

/** Renders a fixture with props, as a parent would. */
async function mount(name: string, props: Record<string, unknown>): Promise<void> {
	document.body.append(container);
	const component = await fixture(name);
	dispose = render(() => createComponent(component, props), container);
	await Promise.resolve();
}

it("renders a slot a list's row tests in every row, once each", async () => {
	const created = { count: 0 };
	const badge = content("badge", created);
	await mount("RowSlots", {
		items: ["a", "b", "c"],
		get badge() {
			return badge();
		},
	});
	expect([...container.querySelectorAll("li")].map((row) => row.innerHTML)).toEqual([
		"a<b><span>badge</span></b>",
		"b<b><span>badge</span></b>",
		"c<b><span>badge</span></b>",
	]);
	expect(created.count).toBe(3);
});

// A native app may write a fill that destructures its props, which reads them where Solid renders
// the slot: it shows new values in new elements, and one that reads them in place keeps its own
// (ADR-0184).
it.each([
	["reads its props in place", (props: { row: Row }) => labeled(() => props.row.name), true],
	["destructures its props", ({ row }: { row: Row }) => labeled(() => row.name), false],
] as const)("shows a row's new props in a hand-written fill that %s", async (_, row, kept) => {
	await mount("ScopedRows", { row });
	const labels = () => [...container.querySelectorAll("b")];
	const [x, y] = labels();
	expect(labels().map((label) => label.textContent)).toEqual(["Xray", "Yankee"]);
	container.querySelector("button")!.click();
	await Promise.resolve();
	expect(labels().map((label) => label.textContent)).toEqual(["Xenon", "Yankee"]);
	expect(labels()[0] === x).toBe(kept);
	expect(labels()[1]).toBe(y);
});

it("creates a tested slot it forwards once", async () => {
	const created = { count: 0 };
	const body = content("body", created);
	await mount("ForwardedSlot", {
		depth: 1,
		get children() {
			return body();
		},
	});
	expect(
		[...container.querySelectorAll("[data-filled]")].map((each) =>
			each.getAttribute("data-filled"),
		),
	).toEqual(["yes", "yes"]);
	expect(created.count).toBe(1);
});

it("selects the option whose text, collapsed as the DOM's, is the state", async () => {
	await mount("OptionText", { unit: "kg" });
	const select = container.querySelector("select")!;
	expect(select.value).toBe("2 kg");
	expect(select.selectedIndex).toBe(1);
});

// A native app may pass `value`, which a `.uf.tsx` consumer can't (UF1002): it wins over the model,
// as any attribute does (ADR-0118), and one that holds nothing leaves the model.
it.each([
	[{}, "40"],
	[{ value: 30 }, "30"],
	[{ value: 150, max: 200 }, "150"],
	[{ value: undefined }, "40"],
	[{ value: null }, "40"],
])(
	"starts a slider its consumer passes %o at its value, and hands over its ref",
	async (props, shown) => {
		let held: unknown;
		await mount("BoundSlider", { ...props, ref: (element: unknown) => (held = element) });
		const slider = container.querySelector("input")!;
		expect(slider.value).toBe(shown);
		expect(held).toBe(slider);
	},
);

it("selects the option a child component renders", async () => {
	await mount("SelectRows", { values: ["x", "y"] });
	expect(container.querySelector("select")!.value).toBe("y");
});

it("selects the option a child component renders after the mount", async () => {
	const [values, setValues] = createSignal(["x"]);
	await mount("SelectRows", {
		get values() {
			return values();
		},
	});
	const select = container.querySelector("select")!;
	setValues(["x", "y"]);
	// The browser reports added options in a microtask (MutationObserver).
	await new Promise((resolve) => {
		setTimeout(resolve);
	});
	expect([select.value, select.selectedIndex]).toEqual(["y", 1]);
});

it("shows a number field's text as its number once it changes, as Vue's vModelText", async () => {
	await mount("NumberText", {});
	const field = container.querySelector("input")!;
	field.value = "12.5kg";
	field.dispatchEvent(new Event("input"));
	expect(field.value).toBe("12.5kg");
	field.dispatchEvent(new Event("change"));
	expect(field.value).toBe("12.5");
});

it("selects no option where the state holds none of the marked ones, as Vue's vModelSelect", async () => {
	await mount("UnmatchedSelect", {});
	const select = container.querySelector("select")!;
	const [m, xs] = container.querySelectorAll("button");
	expect(select.selectedIndex).toBe(-1);
	m!.click();
	expect(select.selectedIndex).toBe(1);
	xs!.click();
	expect(select.selectedIndex).toBe(-1);
});

it("selects no option where the state holds none of a child component's", async () => {
	await mount("SelectRows", { values: ["a", "b"] });
	expect(container.querySelector("select")!.selectedIndex).toBe(-1);
});

it("selects no option once the selected one leaves the list, as Vue's vModelSelect", async () => {
	await mount("ListedSelect", {});
	const select = container.querySelector("select")!;
	expect(select.selectedIndex).toBe(1);
	container.querySelector("button")!.click();
	// The browser reports removed options in a microtask (MutationObserver).
	await new Promise((resolve) => {
		setTimeout(resolve);
	});
	expect([select.value, select.selectedIndex, select.options.length]).toEqual(["", -1, 2]);
});
