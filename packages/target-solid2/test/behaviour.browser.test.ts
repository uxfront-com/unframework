// What the setup's lowering does in Chromium (ADR-0045 to ADR-0049, the semantics contract v1):
// the fixtures are the emitter's own output for test/sources.ts (test/output.test.ts pins them),
// mounted by the toolchain's adapter with listeners for every event they declare. The corpus
// checks the same contract against Vue's traces; these pin the shapes that give it on Solid 2: the
// watchers' scheduler (one callback per synchronous run of client code, whatever its shape), the
// watcher helper's previous value and cleanups, `createWatchEffect`, `onSettled` and the cleanup it
// returns, template refs emptied with their element, options as native listeners.
import type { MountedComponent } from "@unframework.dev/codegen";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { mount } from "../src/toolchain/client.ts";

/** A fixture's component, loaded by URL: its Solid TSX is not this package's to type-check. */
async function fixture(name: string): Promise<unknown> {
	const url = new URL(`./fixtures/${name}.tsx`, import.meta.url).href;
	const { default: component }: { default: unknown } = await import(/* @vite-ignore */ url);
	return component;
}

const logged: Array<Array<unknown>> = [];
let container: HTMLElement;
let mounted: MountedComponent | undefined;
/** Every emit, in order, as `[event, ...payload]`. */
let events: Array<Array<unknown>> = [];

beforeEach(() => {
	logged.length = 0;
	events = [];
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

/** Listeners that record every one of `names`' emits. */
function listeners(...names: Array<string>) {
	return Object.fromEntries(
		names.map((name) => [name, (...args: Array<unknown>) => void events.push([name, ...args])]),
	);
}

/** The emits since the last call, and clears them. */
function drain(): Array<Array<unknown>> {
	const drained = events;
	events = [];
	return drained;
}

const button = (name: string) =>
	[...container.querySelectorAll("button")].find(
		(element) => element.textContent?.trim() === name,
	)!;

it.each(["Code", "Badge", "Zip"])(
	"shows the model in %s once another event it fires writes it back, with no warning",
	async (name) => {
		mounted = await mount(await fixture("LateWrites"), container, {});
		const field = container.querySelector<HTMLInputElement>(`[aria-label="${name}"]`)!;
		for (const _ of [1, 2]) {
			field.focus();
			await userEvent.keyboard("x");
			await mounted.settle();
			expect(field.value).toBe("");
		}
		expect(logged).toEqual([]);
	},
);

it("selects an option once its text becomes the model", async () => {
	mounted = await mount(await fixture("LateWrites"), container, {});
	const pick = container.querySelector<HTMLSelectElement>('[aria-label="Pick"]')!;
	await userEvent.click(button("Choose"));
	await mounted.settle();
	expect(pick.value).toBe("");
	await userEvent.click(button("Translate"));
	await mounted.settle();
	expect(pick.value).toBe("Deux");
});

it("selects no option once the model's option changes its text, with no warning", async () => {
	mounted = await mount(await fixture("LateWrites"), container, {});
	const pick = container.querySelector<HTMLSelectElement>('[aria-label="Pick"]')!;
	await userEvent.click(button("Translate"));
	await userEvent.click(button("Choose"));
	await mounted.settle();
	expect(pick.value).toBe("Deux");
	await userEvent.click(button("Rename"));
	await mounted.settle();
	expect(pick.selectedIndex).toBe(-1);
	expect(logged).toEqual([]);
});

it("selects the options of a multiple select that hold its numbers", async () => {
	mounted = await mount(await fixture("LateWrites"), container, {});
	const sizes = container.querySelector<HTMLSelectElement>('[aria-label="Sizes"]')!;
	const chosen = () => [...sizes.selectedOptions].map((option) => option.value);
	expect(chosen()).toEqual(["1"]);
	await userEvent.click(button("Resize"));
	await mounted.settle();
	expect(chosen()).toEqual(["2", "3"]);
});

it("runs a watcher once per synchronous run of writes, only on a change, with its previous value", async () => {
	mounted = await mount(await fixture("Watchers"), container, {
		props: { label: "L" },
		on: listeners("queryRun", "pageRun", "left", "span", "labelled", "effect", "released"),
	});
	await mounted.settle();
	// The immediate watcher runs once at first, without a previous value; `watchEffect` runs once.
	expect(drain()).toEqual([
		["labelled", "L", undefined],
		["effect", " L"],
	]);

	// Two writes in one handler: one callback, with the value before both.
	await userEvent.click(button("Boots"));
	await mounted.settle();
	expect(drain()).toEqual([
		["queryRun", "boots", ""],
		["released", " L"],
		["effect", "boots L"],
	]);

	// Written away and back in one run: no callback, and no cleanup, though `watchEffect`, which
	// tracks what it reads, runs again, as Vue's does.
	await userEvent.click(button("Boots"));
	await mounted.settle();
	expect(drain()).toEqual([
		["released", "boots L"],
		["effect", "boots L"],
	]);

	// A getter's value, twice written: one callback.
	await userEvent.click(button("Turn"));
	await mounted.settle();
	expect(drain()).toEqual([["pageRun", 6, 2]]);

	// An array of sources: one callback for both writes, with the arrays before and after.
	await userEvent.click(button("Shift"));
	await mounted.settle();
	expect(drain()).toEqual([["span", [20, 60], [10, 50]]]);
	// One of them written away and back: nothing.
	await userEvent.click(button("Wobble"));
	await mounted.settle();
	expect(drain()).toEqual([]);

	// A prop the immediate watcher and `watchEffect` read.
	await mounted.rerender({ label: "M" });
	expect(drain()).toEqual([
		["labelled", "M", "L"],
		["released", "boots L"],
		["effect", "boots M"],
	]);

	// At unmount, each watcher's and effect's cleanups run.
	await mounted.unmount();
	mounted = undefined;
	expect(drain().toSorted((a, b) => String(a[0]).localeCompare(String(b[0])))).toEqual([
		["left", "boots"],
		["released", "boots M"],
	]);
	expect(container.textContent).toBe("");
	expect(logged).toEqual([]);
});

it("keeps the DOM's order, phases and options for every listener", async () => {
	mounted = await mount(await fixture("Listeners"), container, { on: listeners("logged") });
	const log = () => container.querySelector("p")!.textContent.split(", ").filter(Boolean);
	// A capture listener runs before the target's, a container's bubble listener after it.
	await userEvent.click(button("Inside"));
	await mounted.settle();
	expect(log()).toEqual(["capture", "inside", "bubble"]);
	// `stopPropagation()` in a native target listener stops the container's.
	await userEvent.click(button("Stop"));
	await mounted.settle();
	expect(log().slice(3)).toEqual(["capture", "stopped"]);
	// A once listener runs once.
	await userEvent.click(button("Once"));
	await userEvent.click(button("Once"));
	await mounted.settle();
	expect(log().slice(5)).toEqual(["capture", "once", "bubble", "capture", "bubble"]);
	// Two listeners of one event on one element: the capture one (from its `ref`) first.
	await userEvent.click(button("Report"));
	await mounted.settle();
	expect(log().slice(10)).toEqual(["own capture", "report"]);
	expect(drain()).toEqual([["logged", [...log()]]]);
	// A passive wheel listener.
	const output = container.querySelector("output")!;
	await userEvent.hover(output);
	output.parentElement!.dispatchEvent(new WheelEvent("wheel", { deltaY: -10, bubbles: true }));
	await mounted.settle();
	expect(output.textContent).toBe("1");
	// `focus`, a key's capture and target listeners, `change` when the field commits, `blur`.
	const field = container.querySelector("input")!;
	await userEvent.click(field);
	await userEvent.keyboard("ab{Enter}");
	field.blur();
	await mounted.settle();
	expect(log().slice(12)).toEqual([
		"focus",
		"key capture",
		"key capture",
		"key capture",
		"enter",
		"change ab",
		"blur",
	]);
	// A plain and a once listener of one event and phase run in attribute order, in either order
	// (both from the element's `ref` callback).
	await userEvent.click(button("Pair"));
	await userEvent.click(button("Pair"));
	await userEvent.click(button("Swap"));
	await userEvent.click(button("Swap"));
	await mounted.settle();
	expect(log().slice(19)).toEqual(["plain", "first", "plain", "first swap", "swap", "swap"]);
	expect(logged).toEqual([]);
});

/** Waits for timers and promise continuations the component started. */
const tasks = () =>
	new Promise((resolve) => {
		setTimeout(resolve, 20);
	});

it("coalesces each synchronous run where it runs, and runs a post watcher after a pre watcher's render", async () => {
	mounted = await mount(await fixture("Runs"), container, {
		props: { label: "L" },
		on: listeners("moved", "rendered", "saved"),
	});
	await tasks();
	// The async `watchEffect` emits after its `await`; a continuation `onMounted` starts writes two
	// watched refs in one run: one callback.
	expect(drain()).toEqual([
		["saved", "L "],
		["moved", 1, 11],
	]);

	// A pre watcher's write renders before the post watcher measures the list.
	await userEvent.click(button("Search"));
	await tasks();
	expect(drain().toSorted((a, b) => String(a[0]).localeCompare(String(b[0])))).toEqual([
		["rendered", 2],
		["saved", "L a"],
	]);

	// A timer's callback writes both in one run.
	await userEvent.click(button("Later"));
	await tasks();
	expect(drain()).toEqual([["moved", 2, 12]]);

	// So does a promise continuation, which reads the latest values: its emit runs as it is made,
	// the watcher once the run ends.
	await userEvent.click(button("Chained"));
	await tasks();
	expect(drain()).toEqual([
		["saved", "L 7"],
		["moved", 7, 17],
	]);

	// An async function's runs, one of which declares between its changes: one callback each.
	await userEvent.click(button("Save"));
	await tasks();
	expect(drain()).toEqual([
		["moved", 8, 18],
		["moved", 18, 25],
	]);
	expect(container.querySelector("p")!.textContent).toBe("18-25");
	expect(logged).toEqual([]);
});

it("coalesces a run past an await, a try, a guard and a local arrow's calls, and tears down in Vue's order", async () => {
	mounted = await mount(await fixture("AsyncRuns"), container, {
		on: listeners("pair", "gone", "stopped"),
	});
	await tasks();
	expect(drain()).toEqual([]);
	const pairs = async (name: string) => {
		await userEvent.click(button(name));
		await tasks();
		return drain();
	};
	// A write of the awaited value and the write after it: one run, one callback each side.
	expect(await pairs("Fetched")).toEqual([
		["pair", 1, 0],
		["pair", 2, 10],
	]);
	// The write after a `try` joins the run of the block's end, or of the `catch`'s.
	expect(await pairs("Tried")).toEqual([
		["pair", 3, 10],
		["pair", 4, 30],
	]);
	expect(await pairs("Failed")).toEqual([
		["pair", 3, 30],
		["pair", 4, -1],
	]);
	// A guard's return after a change, and the run past the guard: one callback each.
	expect(await pairs("Skipped")).toEqual([["pair", 5, 50]]);
	expect(await pairs("Guarded")).toEqual([
		["pair", 5, 51],
		["pair", 6, 51],
	]);
	// A local arrow's two calls are one run with what follows them.
	expect(await pairs("Twice")).toEqual([
		["pair", 8, 51],
		["pair", 9, 52],
	]);
	// A continuation's writes, read through `filter`'s callback.
	expect(await pairs("Filtered")).toEqual([["pair", 9, 2]]);
	await userEvent.click(button("Arm"));
	expect(await pairs("Halt")).toEqual([["stopped", 9]]);
	expect(container.querySelector("p")!.textContent).toBe("9/2");
	// Every watcher's and effect's cleanup, then the hooks in source order.
	await mounted.unmount();
	mounted = undefined;
	const gone = drain().map(([, what]) => what);
	expect(gone.slice(-2)).toEqual(["first", "last"]);
	expect(gone.slice(0, -2).toSorted((a, b) => String(a).localeCompare(String(b)))).toEqual([
		"effect 3",
		"watch 3",
	]);
	expect(logged).toEqual([]);
});

it("calls a watcher back once per synchronous run of every shape, as Vue does", async () => {
	// Each step's emits are Vue 3.5's for the same source, run through the corpus harness on both
	// targets: one state per synchronous run (ADR-0048).
	mounted = await mount(await fixture("Coalesced"), container, { on: listeners("state", "saved") });
	await tasks();
	expect(drain()).toEqual([]);
	const step = async (name: string) => {
		await userEvent.click(button(name));
		await tasks();
		return drain();
	};
	// Two `x.value = await …` statements in one function.
	expect(await step("Load")).toEqual([
		["state", "user", 0, false],
		["state", "posts", 1, false],
		["state", "done", 2, false],
	]);
	// A validating guard after a change: one callback for both writes.
	expect(await step("Validate")).toEqual([["state", "Name is required", 2, false]]);
	// A guard's `return` returns from the function: no `saved` for an empty name.
	expect(await step("Save")).toEqual([["state", "", 2, false]]);
	expect(await step("Name")).toEqual([]);
	expect(await step("Save")).toEqual([
		["state", "", 2, true],
		["state", "", 2, false],
		["saved", "Ada"],
	]);
	// A payload declared before the awaited call, read after it.
	expect(await step("Submit")).toEqual([
		["state", "", 2, true],
		["state", "", 2, false],
		["saved", "Ada"],
	]);
	expect(await step("Validate")).toEqual([
		["state", "", 2, true],
		["saved", "Ada"],
		["state", "", 2, false],
	]);
	// An `await` that does not run when the value is cached: one run, one callback.
	expect(await step("Cached")).toEqual([
		["state", "", 2, true],
		["state", "", 3, false],
	]);
	expect(await step("Clear")).toEqual([["state", "", 0, false]]);
	expect(await step("Cached")).toEqual([["state", "", 3, false]]);
	// A throw after a write in a `try`: the `catch`'s write joins the run, and the component lives.
	expect(await step("Check")).toEqual([["state", "invalid", 3, false]]);
	expect(container.querySelector("p")!.textContent).toBe("invalid 3 idle");
	expect(await step("Fix")).toEqual([]);
	expect(await step("Check")).toEqual([
		["state", "checking", 5, false],
		["state", "checked", 5, false],
	]);
	expect(container.querySelector("p")!.textContent).toBe("checked 5 idle");
	// A callback parameter, and an object's arrows, called after an `await`.
	expect(await step("Busy")).toEqual([
		["state", "checked", 5, true],
		["state", "checked", 7, false],
	]);
	expect(await step("Loud")).toEqual([["state", "DONE", 8, false]]);
	expect(await step("Quiet")).toEqual([["state", "done", 9, false]]);
	// A `catch` that returns, and the writes after the `try`.
	expect(await step("Report")).toEqual([
		["state", "done", 9, true],
		["saved", "3"],
		["state", "done", 3, false],
	]);
	expect(await step("Fail")).toEqual([
		["state", "done", 3, true],
		["state", "Error: no", 3, false],
	]);
	// A statement whose `await` is not the first thing it evaluates.
	expect(await step("Sum")).toEqual([
		["state", "summing", 3, false],
		["state", "summed", 3, false],
	]);
	expect(logged).toEqual([]);
});

it("narrows state in a branch and reads a branch's value in its handler", async () => {
	mounted = await mount(await fixture("NarrowedState"), container, {
		props: { member: { name: "Ada" } },
		on: listeners("picked"),
	});
	await mounted.settle();
	expect(container.textContent).toBe("NobodyAdaDraft");
	// The handler passes the branch's value: the member the branch shows.
	await userEvent.click(button("Ada"));
	await mounted.settle();
	expect(drain()).toEqual([["picked", "Ada"]]);
	await userEvent.click(button("Draft"));
	await mounted.settle();
	expect(container.textContent).toBe("AdaXAdaDraft");
	// A new member, through the same branch.
	await mounted.rerender({ member: { name: "Grace" } });
	await userEvent.click(button("Grace"));
	await mounted.settle();
	expect(drain()).toEqual([["picked", "Grace"]]);
	expect(container.textContent).toBe("GraceXGraceDraft");
	await mounted.rerender({});
	expect(container.textContent).toBe("GraceXDraft");
	expect(logged).toEqual([]);
});

it("runs lifecycle hooks in the browser, empties a template ref with its element, and coalesces between awaits", async () => {
	mounted = await mount(await fixture("Lifecycle"), container, {
		props: { title: "Title" },
		on: listeners("ready", "ticked", "toggled", "saved"),
	});
	await mounted.settle();
	// `onMounted` reads the element through its template ref, once it is in the document.
	expect(events[0]).toEqual(["ready", 5]);
	const heading = container.querySelector("h2")!;
	expect(heading.id).toMatch(/^uf-id-/);
	expect(container.querySelector("section")!.getAttribute("aria-labelledby")).toBe(heading.id);
	await expect.poll(() => events.filter(([name]) => name === "ticked").length).toBeGreaterThan(1);
	drain();

	// `nextTick`'s callback reads the DOM the write made: the list, then none once removed.
	await userEvent.click(button("Details"));
	await mounted.settle();
	await expect.poll(() => events.filter(([name]) => name === "toggled")).toEqual([["toggled", 2]]);
	await userEvent.click(button("Details"));
	await mounted.settle();
	await expect
		.poll(() => events.filter(([name]) => name === "toggled"))
		.toEqual([
			["toggled", 2],
			["toggled", 0],
		]);

	// Each run between awaits calls back once; the last reads every write before it.
	await userEvent.click(button("Save"));
	await mounted.settle();
	await expect
		.poll(() => events.filter(([name]) => name === "saved"))
		.toEqual([["saved", 2, "saved 2"]]);
	expect(container.querySelector("p")!.textContent).toBe("1s saved 2");

	// `onUnmounted` clears the interval: no tick after the component is gone.
	await mounted.unmount();
	mounted = undefined;
	drain();
	await new Promise((resolve) => {
		setTimeout(resolve, 100);
	});
	expect(events).toEqual([]);
	expect(logged).toEqual([]);
});

// The helper's declaration (src/index.ts, `next-tick`): after `await nextTick()`, the watchers of
// what the handler wrote have run, a child's too, whose scheduler only learns of the write when
// Solid applies it.
it("resumes `await nextTick()` after a child's watcher of the prop it wrote has run", async () => {
	mounted = await mount(await fixture("TickParent"), container, { on: listeners("checked") });
	await mounted.settle();
	await userEvent.click(button("Bump"));
	await mounted.settle();
	expect(drain()).toEqual([["checked", 1]]);
	expect(container.querySelector("output")!.textContent).toBe("1");
	expect(logged).toEqual([]);
});

it("writes a `v-model` before its element's own listeners of the event, and loses neither", async () => {
	mounted = await mount(await fixture("BoundListeners"), container, { on: listeners("heard") });
	const labelled = (name: string) => page.elementLocator(container).getByLabelText(name);
	/** What the listeners heard of one user action. */
	const heard = async (act: () => Promise<void>) => {
		await act();
		await mounted!.settle();
		return drain().map(([, line]) => line);
	};
	const typed = (name: string, text: string) => async () => {
		await userEvent.fill(labelled(name), text);
		await userEvent.tab();
	};
	const clicked = (name: string) => () => userEvent.click(labelled(name));
	// `modelText` writes a lazy field from the `ref`, alone and beside a template ref.
	expect(await heard(typed("City", "Porto"))).toEqual(["city Porto"]);
	expect(await heard(typed("Street", "Rua"))).toEqual(["street Rua Rua"]);
	// On `change`, a number field shows its number before its own listener reads the field.
	expect(await heard(typed("Amount", "4kg"))).toEqual(["amount 4 4"]);
	// Each value once, though the listener has locals named as the output's `event` and `toggle`.
	expect(await heard(clicked("Tea"))).toEqual(["drinks tea"]);
	expect(await heard(() => userEvent.selectOptions(labelled("Sizes"), ["s", "l"]))).toEqual([
		"sizes s+l",
	]);
	// At the target, a capture listener runs first, as on Vue.
	expect(await heard(clicked("Agree"))).toEqual(["capture false", "agreed true"]);
	// A local named as the constant the radio's `value` reads leaves the write its constant.
	expect(await heard(clicked("Yearly"))).toEqual(["plan yearly shadowed"]);
	expect(logged).toEqual([]);
});

it.each([
	["BoundLazyRoot", "onChange", ["own a", "consumer"]],
	["BoundTextRoot", "onInput", ["own a", "consumer"]],
	["BoundPairRoot", "onChange", ["own true", "once true", "consumer"]],
	["BoundEarlyRoot", "onChange", ["own true", "consumer"]],
	["BoundRest", "onChange", ["own true", "consumer"]],
	["PairRoot", "onChange", ["own", "once", "consumer"]],
])("runs %s's own listeners, then its consumer's, once each", async (name, prop, lines) => {
	const heard: Array<string> = [];
	const component = (await fixture(name)) as (props: Record<string, unknown>) => unknown;
	// A parent passes plain props, where the adapter's are signals the rest's split would read.
	const parent = () =>
		component({
			label: "Field",
			onHeard: (line: string) => void heard.push(line),
			[prop]: () => void heard.push("consumer"),
		});
	mounted = await mount(parent, container, {});
	const field = container.querySelector("input")!;
	if (field.type === "checkbox") {
		await userEvent.click(field);
	} else {
		await userEvent.fill(field, "a");
		await userEvent.tab();
	}
	await mounted.settle();
	expect(heard).toEqual(lines);
	expect(logged).toEqual([]);
});

it.each(["BoundQuietRoot", "BoundHeldRoot"])(
	"writes %s's lazy model before its consumer's listener, which runs once",
	async (name) => {
		const heard: Array<string> = [];
		let held: HTMLInputElement | undefined;
		const component = (await fixture(name)) as (props: Record<string, unknown>) => unknown;
		const parent = () =>
			component({
				ref: (element: HTMLInputElement) => void (held = element),
				onChange: (event: Event) => void heard.push((event.currentTarget as HTMLElement).title),
			});
		mounted = await mount(parent, container, {});
		const field = container.querySelector("input")!;
		await userEvent.fill(field, "a");
		await userEvent.tab();
		await mounted.settle();
		expect(heard).toEqual(["a"]);
		expect(held).toBe(field);
		expect(logged).toEqual([]);
	},
);

it.each([
	["BoundBackRoot", ["own a", "consumer A"], "A"],
	["BoundEmailRoot", ["consumer a"], "a"],
])("writes %s's model before each input listener, which runs once", async (name, lines, shown) => {
	const heard: Array<string> = [];
	const component = (await fixture(name)) as (props: Record<string, unknown>) => unknown;
	const parent = () =>
		component({
			...(name === "BoundBackRoot" && { onHeard: (line: string) => void heard.push(line) }),
			onInput: (event: Event) => {
				flush();
				heard.push(`consumer ${(event.currentTarget as HTMLElement).title}`);
			},
		});
	mounted = await mount(parent, container, {});
	const field = container.querySelector("input")!;
	await userEvent.fill(field, "a");
	await mounted.settle();
	expect(heard).toEqual(lines);
	expect(field.value).toBe(shown);
	expect(field.title).toBe(shown);
	expect(logged).toEqual([]);
});

it("calls a consumer's listener of a `change` the component declares once, with its payload", async () => {
	mounted = await mount(await fixture("BoundEmitRoot"), container, { on: listeners("change") });
	await userEvent.fill(container.querySelector("input")!, "a");
	await userEvent.tab();
	await mounted.settle();
	expect(drain()).toEqual([["change", "a"]]);
	expect(logged).toEqual([]);
});

it.each([
	["Due", ["0", "2", "0", "2", "2", "0", "2", "4"], "2024-02-02"],
	["Email", ["a", " ", "b"], "a b"],
	["Site", ["a", " ", "b"], "a b"],
	["Start", ["0", "2", "3", "0", "A"], "02:30"],
	["Month", ["F", "{Tab}", "2", "0", "2", "4"], "2024-02"],
	["Week", ["0", "5", "2", "0", "2", "4"], "2024-W05"],
	[
		"Slot",
		["0", "2", "0", "2", "2", "0", "2", "4", "{Tab}", "0", "2", "3", "0", "A"],
		"2024-02-02T02:30",
	],
	["Balance", ["-", "5"], "-5"],
	["Code", ["1", "2"], "uf12"],
	["Tag", ["a", "b"], ""],
	["Note", ["a", "b"], ""],
])("shows what the user types in %s, with no warning", async (name, keys, text) => {
	mounted = await mount(
		await fixture(name === "Code" ? "TypedBranch" : "TypedDrafts"),
		container,
		{},
	);
	const field = container.querySelector<HTMLInputElement>(`[aria-label="${name}"]`)!;
	field.focus();
	await userEvent.keyboard("{End}");
	for (const key of keys) {
		await userEvent.keyboard(key);
		await mounted.settle();
	}
	expect(field.value).toBe(text);
	expect(logged).toEqual([]);
});

it("shows a root's first value, and keeps what the user types over it", async () => {
	const component = (await fixture("TypedRoot")) as (props: Record<string, unknown>) => unknown;
	const [keys, setKeys] = createSignal(0);
	const parent = () =>
		component({
			get "data-keys"() {
				return keys();
			},
			onKeyUp: () => setKeys((count) => count + 1),
		});
	mounted = await mount(parent, container, {});
	const field = container.querySelector("input")!;
	expect(field.value).toBe("2024-02-05");
	field.focus();
	for (const key of "03032025") {
		await userEvent.keyboard(key);
		await mounted.settle();
	}
	expect(field.value).toBe("2025-03-03");
	expect(keys()).toBe(8);
	expect(logged).toEqual([]);
});

/** Edits a control of WrittenBack, whose listener writes its model back: it shows `shown`. */
async function editsWrittenBack(name: string, act: string, shown: string | boolean) {
	mounted = await mount(await fixture("WrittenBack"), container, {});
	const control = container.querySelector<HTMLInputElement | HTMLSelectElement>(
		`[aria-label="${name}"]`,
	)!;
	const models = container.querySelector("output")!;
	const before = models.textContent;
	// Twice: the second edit starts from a control that was written back.
	for (const _ of [1, 2]) {
		if (control instanceof HTMLSelectElement) {
			await userEvent.selectOptions(control, act);
		} else if (act === "click") {
			await userEvent.click(control);
		} else {
			control.focus();
			await userEvent.keyboard(act);
		}
		await mounted.settle();
		const radio = container.querySelector<HTMLInputElement>('[aria-label="Soup"]')!;
		expect(act === "click" ? (control as HTMLInputElement).checked : control.value).toBe(shown);
		expect(radio.checked).toBe(true);
		expect(models.textContent).toBe(before);
	}
	expect(logged).toEqual([]);
}

it.each([
	["Terms", "click", false],
	["Salad", "click", false],
	["Seat", "window", "aisle"],
	["Guest", "x", ""],
	["Note", "x", ""],
	["Remark", "x", ""],
	["Size", "large", "small"],
	["Story", "x", ""],
	["City", "x{Tab}", ""],
	["Tea", "click", false],
	["Topics", "offers", "news"],
])("shows the model in %s once a listener writes it back, with no warning", (name, act, shown) =>
	editsWrittenBack(name, act, shown),
);

// `onInput` on a component that declares no such event lands on its root element.
it.each([
	["Memo", "x", ""],
	["Course", "dessert", "main"],
])(
	"shows the model in %s once a native listener on a component around it writes it back, with no warning",
	(name, act, shown) => editsWrittenBack(name, act, shown),
);
