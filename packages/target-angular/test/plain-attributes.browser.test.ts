// What a hand-written consumer's plain `id` and `title` do in Chromium (ADR-0154). Angular sets
// the input a static attribute names and keeps the attribute on the host too, where a
// `popovertarget` finds it first and the browser shows a `title` as a tooltip. So a component that
// declares the prop clears its host's, and one that does not leaves it there.
import PlainAttributes from "virtual:uf-angular/consumer/PlainAttributes";
import { afterEach, expect, it } from "vitest";

import { cleanup, render } from "./browser.ts";

afterEach(cleanup);

/** The `id` and `title` of an element. */
const named = (element: Element | null) => [
	element?.getAttribute("id"),
	element?.getAttribute("title"),
];

it("puts a plain id and title on the root alone where the component declares them", async () => {
	const { container } = await render(PlainAttributes, []);
	const panel = container.querySelector("uf-plain-panel")!;
	expect(named(panel)).toEqual([null, null]);
	expect(named(panel.firstElementChild)).toEqual(["filters", "Filters"]);
	const heading = container.querySelector("uf-plain-heading")!;
	expect(named(heading)).toEqual([null, null]);
	expect(named(heading.firstElementChild)).toEqual(["heading", null]);
	expect(heading.firstElementChild?.textContent).toBe("Heading");
});

it("takes a plain title off the host of a component with a model of that name", async () => {
	const { container } = await render(PlainAttributes, []);
	const field = container.querySelector("uf-plain-field")!;
	expect(named(field)).toEqual([null, null]);
	expect(field.querySelector("input")?.value).toBe("Ada");
});

it("opens the popover a plain id names", async () => {
	const view = await render(PlainAttributes, []);
	expect(view.container.querySelectorAll("#filters")).toHaveLength(1);
	await view.click("button", "Open");
	expect(view.container.querySelector("#filters")?.matches(":popover-open")).toBe(true);
});

it("renders a bound id and title on the root, and their changes", async () => {
	const view = await render(PlainAttributes, []);
	const host = view.container.querySelectorAll("uf-plain-panel")[1]!;
	expect(named(host)).toEqual([null, null]);
	expect(named(host.firstElementChild)).toEqual(["bound", "Bound"]);
	await view.rerender({ id: "changed", title: "Changed" });
	expect(named(host)).toEqual([null, null]);
	expect(named(host.firstElementChild)).toEqual(["changed", "Changed"]);
});

it("keeps a plain id and title on the host of a component that declares neither", async () => {
	const { container } = await render(PlainAttributes, []);
	const host = container.querySelector("uf-plain-button")!;
	expect(named(host)).toEqual(["save", "Save it"]);
	expect(named(host.firstElementChild)).toEqual([null, null]);
});
