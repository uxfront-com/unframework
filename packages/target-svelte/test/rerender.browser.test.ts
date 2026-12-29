// The mount adapter's rerender in Chromium (ADR-0043): a hand-written Svelte component
// (./fixtures/Badge.svelte), rendered again with new props through the toolchain's adapter,
// updates its text, an attribute, a branch and a list, and a prop the new props lack takes its
// `$props()` default again. The adapter settles before it resolves, so the DOM is read at once,
// and nothing is logged.
import type { MountedComponent } from "@unframework.dev/codegen";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { mount } from "../src/toolchain/client.ts";
import Badge from "./fixtures/Badge.svelte";
import Portrait from "./fixtures/Portrait.svelte";

/** What the test reads back: the text, the attributes, the branch and the list. */
function read(container: HTMLElement) {
	const p = container.querySelector("p");
	return {
		label: p?.textContent,
		tone: p?.getAttribute("class"),
		count: p?.getAttribute("data-count"),
		warning: container.querySelector("strong")?.textContent ?? null,
		items: [...container.querySelectorAll("li")].map((li) => li.textContent),
	};
}

const logged: Array<Array<unknown>> = [];
let container: HTMLElement;
let mounted: MountedComponent | undefined;

beforeEach(() => {
	logged.length = 0;
	vi.spyOn(console, "warn").mockImplementation((...args) => void logged.push(args));
	vi.spyOn(console, "error").mockImplementation((...args) => void logged.push(args));
	container = document.createElement("div");
	document.body.append(container);
});

afterEach(async () => {
	await mounted?.unmount();
	mounted = undefined;
	container.remove();
	vi.restoreAllMocks();
});

it("replaces the props whole, updating text, attributes, branches and lists", async () => {
	mounted = await mount(Badge, container, {
		props: { label: "A", tone: "warn", items: ["x", "y"], count: 3 },
	});
	expect(read(container)).toEqual({
		label: "A",
		tone: "warn",
		count: "3",
		warning: "warning",
		items: ["x", "y"],
	});

	// `tone` and `count` are absent: `tone` takes its default, and `count` is gone.
	await mounted.rerender({ label: "B", items: ["z"] });
	expect(read(container)).toEqual({
		label: "B",
		tone: "info",
		count: null,
		warning: null,
		items: ["z"],
	});

	// Back again, and `items` absent now takes its default.
	await mounted.rerender({ label: "C", tone: "warn", count: 0 });
	expect(read(container)).toEqual({
		label: "C",
		tone: "warn",
		count: "0",
		warning: "warning",
		items: [],
	});
	expect(logged).toEqual([]);
});

/** What `Portrait` shows of each of its props. */
function readPortrait() {
	return {
		src: container.querySelector("img")?.getAttribute("data-src"),
		width: container.querySelector("output")?.textContent,
		online: container.querySelector("strong") !== null,
	};
}

// One prop at a time: a reader that also reads a prop it follows would run again for that one.
it.each([
	{
		place: "an attribute",
		first: { src: "a.png" },
		second: { src: "b.png" },
		shown: [{ src: "a.png" }, { src: "b.png" }],
	},
	{
		place: "a derived value",
		first: { size: 40 },
		second: { size: 64 },
		shown: [{ width: "40px" }, { width: "64px" }],
	},
	{
		place: "a branch's condition",
		first: { online: true },
		second: { online: false },
		shown: [{ online: true }, { online: false }],
	},
])("applies a prop absent at mount that only $place reads", async ({ first, second, shown }) => {
	const unset = { src: null, width: "auto", online: false };
	mounted = await mount(Portrait, container, { props: {} });
	expect(readPortrait()).toEqual(unset);

	await mounted.rerender(first);
	expect(readPortrait()).toEqual({ ...unset, ...shown[0] });
	await mounted.rerender(second);
	expect(readPortrait()).toEqual({ ...unset, ...shown[1] });
	await mounted.rerender({});
	expect(readPortrait()).toEqual(unset);
	expect(logged).toEqual([]);
});
