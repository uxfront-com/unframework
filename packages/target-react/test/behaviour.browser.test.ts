// What the React target's output does in Chromium (the semantics contract, ADR-0046 to
// ADR-0048), where React's own model differs from the source's: each component is one of
// test/behaviour-sources.ts, compiled through the analyser and this target and mounted with the
// toolchain's adapter. The corpus checks the same contract on every target (L8, L9); these tests
// pin React's shapes on what the corpus does not reach: a listener changed by a rerender,
// StrictMode's second mount, nothing logged, and an app's render without `act`.
import type { MountedComponent, MountListener } from "@unframework.dev/codegen";
import { act as reactAct, createElement, StrictMode } from "react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { mount } from "../src/toolchain/client.ts";
import { MODEL_TIMER_DELAY } from "./behaviour-sources.ts";

/** A behaviour component, as the browser project serves it (test/behaviour-modules.ts). */
async function component(name: string): Promise<ComponentType<Record<string, unknown>>> {
	const module = (await import(/* @vite-ignore */ `/__uf_behaviour__/${name}.tsx`)) as {
		default: ComponentType<Record<string, unknown>>;
	};
	return module.default;
}

/** How long a parent that applies a model's change late waits, in milliseconds. */
const PARENT_DELAY = 100;

const logged: Array<Array<unknown>> = [];
let container: HTMLElement;
let mounted: MountedComponent | undefined;
let events: Array<[string, ...Array<unknown>]>;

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

/** Listeners that record every emit of `names`, in order, as `[name, ...args]`. */
function recording(...names: Array<string>): Record<string, MountListener> {
	return Object.fromEntries(
		names.map((name) => [name, (...args: Array<unknown>) => void events.push([name, ...args])]),
	);
}

/** The props a parent passes to record emits of `names` without the adapter: `onChange`. */
function props(...names: Array<string>): Record<string, MountListener> {
	return Object.fromEntries(
		Object.entries(recording(...names)).map(([name, listener]) => [
			`on${name.charAt(0).toUpperCase()}${name.slice(1)}`,
			listener,
		]),
	);
}

async function start(
	type: ComponentType<Record<string, unknown>>,
	names: Array<string>,
	props: Record<string, unknown> = {},
): Promise<MountedComponent> {
	mounted = await mount(type, container, { props, on: recording(...names) });
	return mounted;
}

const button = (name: string) =>
	[...container.querySelectorAll("button")].find((element) => element.textContent === name)!;

/** The component's field, by its label where it has several. */
const field = (name?: string) =>
	container.querySelector<HTMLInputElement>(name ? `input[aria-label="${name}"]` : "input")!;

const select = (name: string) =>
	container.querySelector<HTMLSelectElement>(`select[aria-label="${name}"]`)!;

/**
 * Mounts a component under `<StrictMode>` at the root, inside `act` as the adapter does: React
 * 19 runs each effect, its cleanup and the effect again on mount only for a root's StrictMode, not
 * for one a component renders.
 */
async function startStrict(
	type: ComponentType<Record<string, unknown>>,
	names: Array<string>,
): Promise<MountedComponent> {
	const root = createRoot(container);
	const inAct = async <T>(callback: () => T | Promise<T>): Promise<T> => {
		Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
		try {
			return await reactAct(callback);
		} finally {
			Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", false);
		}
	};
	await inAct(async () =>
		root.render(createElement(StrictMode, null, createElement(type, props(...names)))),
	);
	mounted = {
		async settle() {
			await inAct(async () => {});
			await new Promise<void>((resolve) => {
				setTimeout(resolve, 0);
			});
		},
		rerender: () => Promise.reject(new Error("A StrictMode test does not rerender.")),
		interact: (action) => inAct(action),
		unmount: () => inAct(async () => root.unmount()),
	};
	return mounted;
}

/** Runs a user's action through the adapter, then lets React's scheduled work land. */
async function act(action: () => Promise<unknown>): Promise<void> {
	await mounted!.interact!(action);
	await mounted!.settle();
}

describe("react output in the browser", () => {
	it("runs a listener beside a v-model after the model's write, which it reads", async () => {
		await start(await component("ModelReads"), ["seen"]);
		const field = (label: string) =>
			container.querySelector<HTMLElement>(`[aria-label="${label}"]`)!;
		await act(() => userEvent.selectOptions(field("Size"), "s"));
		for (let click = 0; click < 3; click++) {
			await act(() => userEvent.click(field("Agree")));
		}
		await act(() => userEvent.type(field("Name"), "Al"));
		// React's onChange on a checkbox or a radio fires on click, before the DOM's input: a listener
		// of input reads the model after its write, where Vue's reads it before (the declared
		// difference of two-way-binding).
		for (let click = 0; click < 2; click++) {
			await act(() => userEvent.click(field("Notify")));
		}
		await act(() => userEvent.click(field("B")));
		expect(events).toEqual([
			["seen", "select:s"],
			["seen", "box:true"],
			["seen", "box:false"],
			["seen", "box:true"],
			["seen", "name:A"],
			["seen", "name:Al"],
			["seen", "boxin:true"],
			["seen", "boxin:false"],
			["seen", "radio:b"],
		]);
		expect(logged).toEqual([]);
	});

	it("keeps a checked control's click beside listeners that write state, and unchecks a vetoed one", async () => {
		await start(await component("DirtyForm"), []);
		const field = (label: string) =>
			container.querySelector<HTMLInputElement>(`[aria-label="${label}"]`)!;
		for (const label of ["Agree", "B", "Solo", "Veto"]) {
			await act(() => userEvent.click(field(label)));
		}
		expect(container.querySelector("output")!.textContent).toBe("true|b|true|2|1|false");
		expect([field("Agree").checked, field("A").checked, field("B").checked]).toEqual([
			true,
			false,
			true,
		]);
		expect(field("Solo").checked).toBe(true);
		expect(field("Veto").checked).toBe(false);
		expect(logged).toEqual([]);
	});

	it("asks a parent that holds a model's value for the same value on every write", async () => {
		const changes: Array<unknown> = [];
		await start(await component("HeldStepper"), [], {
			value: 5,
			onValueChange: (value: unknown) => void changes.push(value),
		});
		for (let click = 0; click < 4; click++) {
			await act(() => userEvent.click(button("Fewer")));
		}
		expect(changes).toEqual([4, 4, 4, 4]);
		expect(logged).toEqual([]);
	});

	it("reads a write in another listener of the same event and after a called function", async () => {
		await start(await component("Phases"), ["logged", "total"]);
		await act(() => userEvent.click(button("Log")));
		await act(() => userEvent.click(button("Add")));
		expect(events).toEqual([
			["logged", ["capture", "bubble"]],
			["total", 12],
		]);
		expect(container.querySelector("output")!.textContent).toBe("12");
		expect(logged).toEqual([]);
	});

	it("runs a watcher once per handler, with previous values and cleanups, and not for a value written back", async () => {
		await start(await component("Watcher"), ["ran", "cleaned"]);
		await act(() => userEvent.click(button("Twice")));
		await act(() => userEvent.click(button("Twice")));
		await act(() => userEvent.click(button("Back")));
		expect(events).toEqual([
			["ran", 2, 0],
			["cleaned", 2],
			["ran", 4, 2],
		]);
		await mounted!.unmount();
		mounted = undefined;
		expect(events.at(-1)).toEqual(["cleaned", 4]);
		expect(logged).toEqual([]);
	});

	it("runs onMounted with its element in the document, and onUnmounted when it goes", async () => {
		await start(await component("Ticker"), ["mounted", "tick", "unmounted"]);
		expect(events[0]).toEqual(["mounted", true]);
		// The interval keeps ticking while the poll waits, so a slow runner sees more than two.
		const ticks = () => events.filter(([name]) => name === "tick").map(([, count]) => count);
		await vi.waitFor(() => expect(ticks().length).toBeGreaterThanOrEqual(2));
		await mounted!.unmount();
		expect(ticks()).toEqual(ticks().map((_, index) => index + 1));
		mounted = undefined;
		const count = events.length;
		expect(events.at(-1)).toEqual(["unmounted"]);
		await new Promise((resolve) => {
			setTimeout(resolve, 100);
		});
		expect(events).toHaveLength(count);
	});

	it("runs a once listener once per element, and lets a later click through", async () => {
		await start(await component("Options"), []);
		await act(() => userEvent.click(button("a")));
		await act(() => userEvent.click(button("a")));
		await act(() => userEvent.click(button("b")));
		expect(container.querySelector("p")!.textContent).toBe("a outer b");
	});

	it("hears a wheel through a passive listener", async () => {
		await start(await component("Options"), []);
		const wheel = container.querySelector<HTMLElement>("[aria-label='Wheel']")!;
		await act(() => userEvent.wheel(wheel, { delta: { y: 100 } }));
		expect(container.querySelector("p")!.textContent).toBe("down");
	});

	it("hears a text field's change when it commits, and a focus only at its target", async () => {
		await start(await component("Fields"), []);
		const name = container.querySelector<HTMLInputElement>("[name='name']")!;
		const log = () => container.querySelector("p")!.textContent;
		await act(() => userEvent.click(name));
		await act(() => userEvent.keyboard("Ada"));
		// Neither the keystrokes (React's own onChange) nor the field's focus (React's onFocus is
		// focusin) reach the listeners.
		expect(log()).toBe("");
		await act(() => userEvent.click(container.querySelector<HTMLElement>("[name='other']")!));
		expect(log()).toBe("change Ada");
	});

	it("types after a bound textarea's text, as Vue's set value leaves the caret", async () => {
		await start(await component("Notes"), ["mounted", "picked"]);
		// The template ref and the native listener share the caret's callback, and placing the caret
		// selects nothing: Vue's set value fires no `select`.
		await act(
			() =>
				new Promise((resolve) => {
					setTimeout(resolve, 50);
				}),
		);
		expect(events).toEqual([["mounted", true]]);
		for (const [label, text] of [
			["Note", "Buy milk"],
			["Draft", "Call Bo"],
		] as const) {
			const field = container.querySelector<HTMLTextAreaElement>(`[aria-label='${label}']`)!;
			// A script's focus, as Playwright's type, keeps the caret where the page left it.
			await act(async () => field.focus());
			await act(() => userEvent.keyboard(" now"));
			expect(field.value).toBe(`${text} now`);
			// Declared once, the callback never runs again: a render keeps the caret where it is.
			field.setSelectionRange(0, 0);
			await act(() => userEvent.keyboard("AB"));
			expect(field.value).toBe(`AB${text} now`);
		}
	});

	it("emits through the listener and with the props of the latest render after an await", async () => {
		const first = vi.fn();
		const second = vi.fn();
		mounted = await mount(await component("Deferred"), container, {
			props: { label: "A", onDone: first },
		});
		await act(() => userEvent.click(button("Start")));
		await mounted.rerender({ label: "B", onDone: second });
		await act(() => userEvent.click(button("Finish")));
		await vi.waitFor(() => expect(second).toHaveBeenCalledWith("B"));
		expect(first).not.toHaveBeenCalled();
	});

	it("calls the model callback of the latest render from a native listener", async () => {
		const first = vi.fn();
		const second = vi.fn();
		mounted = await mount(await component("ModelListener"), container, {
			props: { onOnChange: first },
		});
		await mounted.rerender({ onOnChange: second });
		await act(() => userEvent.click(container.querySelector("input")!));
		expect(second.mock.calls).toEqual([[true]]);
		expect(first).not.toHaveBeenCalled();
	});

	it("writes a lazy model through the latest render's callback, then runs its change listener", async () => {
		const first = vi.fn();
		const heard: Array<string> = [];
		const onHeard = (line: string) => void heard.push(line);
		mounted = await mount(await component("LazyModel"), container, {
			props: { onCityChange: first, onHeard },
		});
		await mounted.rerender({
			onCityChange: (city: string) => void heard.push(`second ${city}`),
			onHeard,
		});
		await act(() => userEvent.fill(field(), "a"));
		expect(heard).toEqual([]);
		await act(() => userEvent.tab());
		expect(heard).toEqual(["second a", "city a"]);
		expect(first).not.toHaveBeenCalled();
		expect(logged).toEqual([]);
	});

	it.each(["Tab", "Enter"])(
		"shows the model a lazy field's change listener writes back, on each commit with %s",
		async (key) => {
			await start(await component("LazyWriteBack"), []);
			const output = () => container.querySelector("output")!.textContent;
			const commit = async (name: string, text: string) => {
				await act(() => userEvent.fill(field(name), text));
				await act(() => userEvent.keyboard(`{${key}}`));
			};
			for (const tags of ["a", "a+a"]) {
				await commit("Code", "ab");
				expect(field("Code").value).toBe("AB");
				await commit("Tag", "a");
				expect(field("Tag").value).toBe("");
				await commit("Seats", "12");
				expect(field("Seats").value).toBe("9");
				expect(output()).toBe(`AB||${tags}|10`);
			}
			expect(logged).toEqual([]);
		},
	);

	it("shows the model where the field's own keydown listener blurs it", async () => {
		await start(await component("LazyWriteBack"), []);
		await act(() => userEvent.fill(field("Code"), "ab"));
		await act(() => userEvent.keyboard("{Escape}"));
		expect(field("Code").value).toBe("AB");
		expect(container.querySelector("output")!.textContent).toBe("AB|||2");
	});

	it("runs a lazy field's capture listener before its write", async () => {
		await start(await component("LazyOther"), []);
		await act(() => userEvent.fill(field("City"), "a"));
		await act(() => userEvent.tab());
		expect(container.querySelector("output")!.textContent).toBe("a||capture []");
	});

	it("shows a state written while the person types in a lazy field, in place of the draft", async () => {
		await start(await component("LazyOther"), []);
		await act(() => userEvent.fill(field("Code"), "a"));
		expect(field("Code").value).toBe("a");
		await act(() => userEvent.keyboard("{Escape}"));
		expect(field("Code").value).toBe("none");
		expect(container.querySelector("output")!.textContent).toBe("|none|");
	});

	it("runs a lazy root's own listeners after its write, then its consumer's", async () => {
		const heard: Array<string> = [];
		mounted = await mount(await component("LazyRoot"), container, {
			props: {
				onHeard: (line: string) => void heard.push(line),
				onBlur: () => void heard.push("consumer blur"),
			},
		});
		await act(() => userEvent.fill(field(), "a"));
		await act(() => userEvent.keyboard("{Enter}"));
		expect(heard).toEqual(["own a"]);
		await act(() => userEvent.tab());
		expect(heard).toEqual(["own a", "blur a", "consumer blur"]);
	});

	it.each([
		["TextRoot", "a", ["write a", "own a", "consumer input", "consumer change"]],
		["NumberRoot", "4", ["write 4", "own 5 input", "consumer input", "consumer change"]],
		["TrimRoot", "a", ["write a", "consumer input", "consumer change"]],
	])(
		"writes %s's model, then runs its own listener, then its consumer's",
		async (name, text, lines) => {
			const heard: Array<string> = [];
			const consumer = (event: Event) => void heard.push(`consumer ${event.type}`);
			// `TrimRoot` has no listener of its own, so it declares no event to hear.
			const own = name === "TrimRoot" ? {} : { onHeard: (line: string) => void heard.push(line) };
			mounted = await mount(await component(name), container, {
				props: {
					onTextChange: (value: unknown) => void heard.push(`write ${String(value)}`),
					...own,
					onInput: consumer,
					onChange: consumer,
				},
			});
			await act(() => userEvent.fill(field(), text));
			expect(heard).toEqual(lines);
			expect(field().value).toBe(text);
			expect(logged).toEqual([]);
		},
	);

	it.each([
		["TrimRoot", "ignores", ["a", "ab", "abc"]],
		["TrimRoot", "applies late", ["a", "ab", "abc"]],
		["CutRoot", "ignores", ["a", "ab", "ab"]],
		["CutRoot", "applies late", ["a", "ab", "ab"]],
	])(
		"shows what is typed in %s, or its own correction, where the parent %s the change",
		async (name, parent, shown) => {
			const onTextChange = (text: unknown) => {
				if (parent === "applies late") {
					setTimeout(() => void mounted?.rerender({ text, onTextChange }), PARENT_DELAY);
				}
			};
			mounted = await mount(await component(name), container, {
				props: { text: "", onTextChange },
			});
			await act(() => userEvent.click(field()));
			const texts: Array<string> = [];
			for (const key of "abc") {
				await act(() => userEvent.keyboard(key));
				texts.push(field().value);
			}
			expect(texts).toEqual(shown);
			// The late parent's last change leaves the field as it is.
			await new Promise((resolve) => {
				setTimeout(resolve, 2 * PARENT_DELAY);
			});
			expect(field().value).toBe(shown.at(-1));
		},
	);

	it("writes a lazy field on Enter before a listener around it, which empties it", async () => {
		await start(await component("LazyAround"), []);
		for (const log of ["5", "5,5"]) {
			await act(() => userEvent.fill(field(), "5"));
			await act(() => userEvent.keyboard("{Enter}"));
			expect(field().value).toBe("");
			expect(container.querySelector("output")!.textContent).toBe(`${log}|`);
		}
		expect(logged).toEqual([]);
	});

	it("shows what a watcher left in a lazy field each time Enter commits it", async () => {
		await start(await component("LazyWatch"), []);
		for (const text of ["abc", "abd"]) {
			await act(() => userEvent.fill(field(), text));
			await act(() => userEvent.keyboard("{Enter}"));
			expect(field().value).toBe("ab");
		}
		expect(logged).toEqual([]);
	});

	it("writes a select, then runs its own listener and those around it, from the inside out", async () => {
		await start(await component("SelectAround"), ["heard"]);
		const heard = () => events.splice(0).map(([, line]) => line);
		await act(() => userEvent.selectOptions(select("Size"), "b"));
		expect(heard()).toEqual(["own b", "inner b", "once", "outer b change"]);
		// A listener that runs once has run, whichever control it heard.
		await act(() => userEvent.click(field("Agree")));
		expect(heard()).toEqual(["inner b", "outer b change"]);
		await act(() => userEvent.selectOptions(select("Held"), "b"));
		expect(heard()).toEqual([]);
		expect(logged).toEqual([]);
	});

	it("hears each control of its own row once, and no select rendered elsewhere", async () => {
		await start(await component("SelectRows"), ["heard"]);
		for (const row of ["x", "y"]) {
			await act(() => userEvent.selectOptions(select(`Size ${row}`), "b"));
			await act(() => userEvent.click(field(`Agree ${row}`)));
		}
		await act(() =>
			userEvent.selectOptions(document.querySelector('select[aria-label="Away"]')!, "b"),
		);
		expect(events.map(([, line]) => line)).toEqual(["x", "x", "y", "y"]);
	});

	it("writes a child's field before a listener around the child, which resets it", async () => {
		await start(await component("ChildrenAround"), ["heard"]);
		await act(() => userEvent.selectOptions(select("Size"), "b"));
		await act(() => userEvent.fill(field("Code"), "5"));
		await act(() => userEvent.tab());
		await act(() => userEvent.fill(field("Note"), "5"));
		expect(events.map(([, line]) => line)).toEqual(["b", "5", "5"]);
		expect([select("Size").value, field("Code").value, field("Note").value]).toEqual(["a", "", ""]);
		expect(logged).toEqual([]);
	});

	it("runs a root's own change listener, then its consumer's, for a select and a checkbox", async () => {
		const heard: Array<string> = [];
		mounted = await mount(await component("ChangeRoot"), container, {
			props: {
				onHeard: (line: string) => void heard.push(line),
				onChange: () => void heard.push("consumer"),
			},
		});
		await act(() => userEvent.selectOptions(select("Size"), "b"));
		expect(heard.splice(0)).toEqual(["own b", "consumer"]);
		// React runs the consumer's `onChange` of a checkbox from the click, before the DOM's `change`.
		await act(() => userEvent.click(field("Agree")));
		expect(heard.toSorted()).toEqual(["consumer", "own b"]);
	});

	it("shows what a listener around a modified field corrects, and keeps the typing it leaves", async () => {
		await start(await component("TrimAround"), []);
		const output = () => container.querySelector("output")!.textContent;
		await act(() => userEvent.type(field("Tag"), "a "));
		expect([field("Tag").value, output()]).toEqual(["a ", "a|"]);
		await act(() => userEvent.fill(field("Tag"), "none"));
		expect([field("Tag").value, output()]).toEqual(["", "|"]);
		await act(() => userEvent.fill(field("Tag"), "none"));
		expect([field("Tag").value, output()]).toEqual(["", "|"]);
		await act(() => userEvent.type(field("Seats"), "1."));
		expect([field("Seats").value, output()]).toEqual(["1.", "|1"]);
		for (const text of ["12", "123"]) {
			await act(() => userEvent.fill(field("Seats"), text));
			expect([field("Seats").value, output()]).toEqual(["9", "|9"]);
		}
		expect(logged).toEqual([]);
	});

	it("calls the model callback of the latest render after the await of the value it writes", async () => {
		const first = vi.fn();
		const second = vi.fn();
		mounted = await mount(await component("ModelAwait"), container, {
			props: { onOnChange: first },
		});
		await act(() => userEvent.click(button("Start")));
		await mounted.rerender({ onOnChange: second });
		await act(() => userEvent.click(button("Finish")));
		await vi.waitFor(() => expect(second.mock.calls).toEqual([[true]]));
		expect(first).not.toHaveBeenCalled();
	});

	it("calls the model callback of the latest render from a timer", async () => {
		const first = vi.fn();
		const second = vi.fn();
		// The clock still runs, for the adapter's own timers: the component's fires when it is moved.
		vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"], shouldAdvanceTime: true });
		try {
			mounted = await mount(await component("ModelTimer"), container, {
				props: { onOnChange: first },
			});
			await mounted.rerender({ onOnChange: second });
			await act(async () => void vi.advanceTimersByTime(MODEL_TIMER_DELAY));
		} finally {
			vi.useRealTimers();
		}
		expect(second.mock.calls).toEqual([[true]]);
		expect(first).not.toHaveBeenCalled();
		expect(container.querySelector("p")!.textContent).toBe("on");
	});

	it("resolves nextTick once React has rendered and the watchers have run", async () => {
		await start(await component("Ticked"), ["watched", "read"]);
		await act(() => userEvent.click(button("Bump")));
		await vi.waitFor(() => expect(events).toHaveLength(2));
		expect(events).toEqual([
			["watched", 1],
			["read", "1"],
		]);
		expect(logged).toEqual([]);
	});

	it("replaces a branch's element, as the other targets do, so focus leaves with it", async () => {
		await start(await component("Branches"), []);
		await act(() => userEvent.click(button("Edit")));
		expect(button("Save")).toBeDefined();
		expect(document.activeElement).not.toBe(button("Save"));
	});

	it("runs two native listeners of one event on one element, when the first writes state", async () => {
		const added = vi.spyOn(EventTarget.prototype, "addEventListener");
		await start(await component("Pair"), ["first"]);
		const field = (label: string) =>
			container.querySelector<HTMLInputElement>(`[aria-label='${label}']`)!;
		await act(() => userEvent.fill(field("Name"), "Ada"));
		await act(() => userEvent.click(field("Row a")));
		await act(() => userEvent.fill(field("Row a"), "Bo"));
		await act(() => userEvent.click(field("Name")));
		expect(events).toEqual([
			["first", "Ada"],
			["first", "a Bo"],
		]);
		expect(container.querySelector("p")!.textContent).toBe("a Bo");
		// The field's ref callback is declared once: React never adds its listener again.
		const name = field("Name");
		const changes = added.mock.calls.filter(
			([type], index) => type === "change" && added.mock.contexts[index] === name,
		);
		expect(changes).toHaveLength(1);
	});

	it("keeps the DOM's order of focus and focusin, and of a checkbox's click, input and change", async () => {
		await start(await component("Choices"), []);
		const field = (label: string) =>
			container.querySelector<HTMLInputElement>(`[aria-label='${label}']`)!;
		await act(() => userEvent.click(field("Name")));
		await act(() => userEvent.click(field("News")));
		await act(() => userEvent.click(field("Held")));
		expect(container.querySelector("p")!.textContent.split(", ")).toEqual([
			"input focus",
			"group focusin",
			"input blur",
			"group focusout",
			"group focusin",
			"click",
			"input",
			"change",
			"group focusout",
			"group focusin",
		]);
		// A prevented click leaves the box as it was, and the DOM fires no change.
		expect(field("Held").checked).toBe(false);
	});

	it("replaces a branch's element with a nested branch's, as the other targets do", async () => {
		await start(await component("Modes"), []);
		const first = button("A");
		await act(() => userEvent.click(first));
		expect(button("B")).not.toBe(first);
		expect(document.activeElement).not.toBe(button("B"));
	});

	it("replaces the element of a nested conditional that tests no conflict of its own, as the other targets do", async () => {
		await start(await component("NestKeys"), []);
		const first = button("A");
		const third = button("C");
		await act(() => userEvent.click(first));
		expect(button("B")).not.toBe(first);
		expect(button("E")).not.toBe(third);
		expect(document.activeElement).not.toBe(button("B"));
	});

	it("never carries an element or what was typed into another branch, wherever React would reconcile them", async () => {
		await start(await component("Switches"), []);
		const field = (label: string) =>
			container.querySelector<HTMLInputElement>(`[aria-label='${label}']`)!;
		// A single root against the first of a fragment's, the conditional its parent's only child.
		await act(() => userEvent.fill(field("Password"), "hunter2"));
		await act(() => userEvent.click(button("Switch")));
		expect(field("Email").value).toBe("");
		expect(field("Email").type).toBe("text");
		// Two fragments, position by position, a nested conditional at a position among them.
		const first = button("A");
		await act(() => userEvent.click(first));
		expect(button("B")).not.toBe(first);
		expect(document.activeElement).not.toBe(button("B"));
		// Keyed siblings, and lists as branches, whose rows React reconciles by their own keys.
		await act(() => userEvent.fill(field("Left secret"), "left"));
		await act(() => userEvent.fill(field("Right secret"), "right"));
		await act(() => userEvent.fill(field("Secret row"), "row"));
		await act(() => userEvent.click(button("Flip")));
		expect([field("Left").value, field("Right").value, field("Open row").value]).toEqual([
			"",
			"",
			"",
		]);
		expect(logged).toEqual([]);
	});

	it("adds and removes one document listener for the instance's life, as a function passed as a value", async () => {
		await start(await component("Shortcuts"), ["shortcut"]);
		for (let toggles = 0; toggles < 3; toggles++) {
			await act(() => userEvent.click(button("Toggle")));
		}
		await act(() => userEvent.keyboard("k"));
		expect(events).toEqual([["shortcut", "k", 1]]);
		expect(container.querySelector("p")!.textContent).toBe("Used: 1");
		await mounted!.unmount();
		mounted = undefined;
		await userEvent.keyboard("j");
		document.dispatchEvent(new KeyboardEvent("keydown", { key: "j" }));
		expect(events).toEqual([["shortcut", "k", 1]]);
	});

	it("runs a post watcher once the DOM shows what a pre watcher wrote, declared before it or not", async () => {
		await start(await component("Measured"), ["rendered"]);
		await act(() => userEvent.click(button("Search")));
		expect(events).toEqual([["rendered", 2]]);
	});

	it("passes the value its branch narrows, from the latest render, to a native listener there", async () => {
		mounted = await mount(await component("Narrowed"), container, {
			props: { owner: { name: "Ada" }, value: "x" },
			on: recording("picked"),
		});
		const field = (label: string) =>
			container.querySelector<HTMLInputElement>(`[aria-label='${label}']`)!;
		await act(() => userEvent.fill(field("Owner"), "a"));
		await act(() => userEvent.click(button("Pick")));
		await mounted.rerender({ owner: { name: "Bo" }, value: "y" });
		await act(() => userEvent.fill(field("Owner"), "b"));
		await act(() => userEvent.fill(field("Value"), "c"));
		await act(() => userEvent.click(button("Pick")));
		// Each field's change fires as the next action moves the focus away from it.
		expect(events).toEqual([
			["picked", "Ada"],
			["picked", "Ada"],
			["picked", "Bo"],
			["picked", "y"],
			["picked", "Bo"],
		]);
		expect(logged).toEqual([]);
	});

	describe("a directive", () => {
		/** The calls `Marked`'s directive reports, in order. */
		const calls: Array<string> = [];
		const record = (event: Event) => void calls.push(String((event as CustomEvent).detail));
		beforeEach(() => {
			calls.length = 0;
			document.addEventListener("uf-directive", record);
		});
		afterEach(() => document.removeEventListener("uf-directive", record));

		it("mounts once, updates on a new value only, and unmounts when its element goes", async () => {
			await start(await component("Marked"), []);
			expect(calls).toEqual(["mounted 0"]);
			await act(() => userEvent.click(button("Render")));
			expect(calls).toEqual(["mounted 0"]);
			await act(() => userEvent.click(button("Raise")));
			expect(calls).toEqual(["mounted 0", "updated 1 0"]);
			await act(() => userEvent.click(button("Toggle")));
			expect(calls.at(-1)).toBe("unmounted");
			await act(() => userEvent.click(button("Toggle")));
			expect(calls.at(-1)).toBe("mounted 1");
			await mounted!.unmount();
			mounted = undefined;
			expect(calls.at(-1)).toBe("unmounted");
			expect(logged).toEqual([]);
		});

		it("under StrictMode, mounts, unmounts and mounts again, and ends unmounted", async () => {
			await startStrict(await component("Marked"), []);
			// StrictMode attaches the ref and runs the layout effects twice, as onMounted's (ADR-0048).
			expect(calls).toEqual(["mounted 0", "unmounted", "mounted 0"]);
			await act(() => userEvent.click(button("Raise")));
			expect(calls.at(-1)).toBe("updated 1 0");
			await mounted!.unmount();
			mounted = undefined;
			const count = (prefix: string) => calls.filter((call) => call.startsWith(prefix)).length;
			expect(count("mounted")).toBe(count("unmounted"));
			expect(logged).toEqual([]);
		});
	});

	describe("a directive on every element one use renders", () => {
		/** The calls each element got, by element, in the order of their first call. */
		const calls = new Map<Element, Array<string>>();
		const record = (event: Event) => {
			const { call, el } = (event as CustomEvent<{ call: string; el: Element }>).detail;
			calls.set(el, [...(calls.get(el) ?? []), call]);
		};
		beforeEach(() => {
			calls.clear();
			document.addEventListener("uf-rows", record);
		});
		afterEach(() => document.removeEventListener("uf-rows", record));
		/** Each element's calls since `mark`, the calls each had then. */
		const since = (mark: Map<Element, number>) =>
			[...calls].flatMap(([el, list]) => {
				const added = list.slice(mark.get(el) ?? 0);
				return added.length ? [added] : [];
			});
		const mark = () => new Map([...calls].map(([el, list]) => [el, list.length]));

		it("under StrictMode, follows each row's element apart as a child adds and removes rows", async () => {
			await startStrict(await component("Repeat"), []);
			// Two rows, each mounted once for good, as StrictMode mounts, unmounts and mounts again.
			expect(calls.size).toBe(2);
			for (const list of calls.values()) {
				expect(list.at(-1)).toBe("mounted 0");
				expect(list.filter((call) => call === "mounted 0").length).toBe(
					list.filter((call) => call === "unmounted").length + 1,
				);
			}
			let before = mark();
			await act(() => userEvent.click(button("Remove")));
			expect(since(before)).toEqual([["unmounted"]]);
			before = mark();
			await act(() => userEvent.click(button("Add")));
			expect(since(before)).toEqual([["mounted 0"]]);
			expect(calls.size).toBe(3);
			before = mark();
			await act(() => userEvent.click(button("Raise")));
			expect(since(before)).toEqual([["updated 1 0"], ["updated 1 0"]]);
			before = mark();
			await mounted!.unmount();
			mounted = undefined;
			expect(since(before)).toEqual([["unmounted"], ["unmounted"]]);
			expect(logged).toEqual([]);
		});
	});

	describe("under StrictMode", () => {
		it("keeps an onMounted timer running, and stops it at unmount", async () => {
			await startStrict(await component("Ticker"), ["mounted", "tick", "unmounted"]);
			const ticks = () => events.filter(([name]) => name === "tick").length;
			await vi.waitFor(() => expect(ticks()).toBeGreaterThanOrEqual(2));
			await mounted!.unmount();
			mounted = undefined;
			const count = events.length;
			await new Promise((resolve) => {
				setTimeout(resolve, 100);
			});
			expect(events).toHaveLength(count);
		});

		it("leaves an immediate watcher joined, and runs its cleanup on a change and at unmount", async () => {
			await startStrict(await component("Channel"), ["join", "leave"]);
			// StrictMode runs the effect, its cleanup and the effect again: the steady state is joined.
			expect(events.at(-1)).toEqual(["join", "general"]);
			await act(() => userEvent.click(button("general")));
			expect(events.slice(-2)).toEqual([
				["leave", "general"],
				["join", "random"],
			]);
			await mounted!.unmount();
			mounted = undefined;
			expect(events.at(-1)).toEqual(["leave", "random"]);
			const balance = (name: string) => events.filter(([, value]) => value === name).length % 2;
			expect([balance("general"), balance("random")]).toEqual([0, 0]);
		});

		it("runs the cleanups of a watcher and a watchEffect that wait for a pre watcher's writes, as many times as their callbacks", async () => {
			await startStrict(await component("Settle"), ["log"]);
			const log = () => events.map(([, entry]) => String(entry));
			// StrictMode runs the effects, their cleanups and the effects again: the steady state ran.
			expect(log().at(-1)).toBe('effect 0 for "" 0');
			await act(() => userEvent.click(button("Search")));
			await act(() => userEvent.click(button("Clear")));
			expect(log().slice(-5)).toEqual([
				"post  vue 2",
				'effect cleanup 0 for ""',
				'effect 2 for "vue" 2',
				'effect cleanup 2 for "vue"',
				'effect 0 for "vue" 0',
			]);
			await mounted!.unmount();
			mounted = undefined;
			expect(log().slice(-3)).toEqual([
				"post cleanup vue",
				'effect cleanup 0 for "vue"',
				"unmounted",
			]);
			const runs = (prefix: string) => log().filter((entry) => entry.startsWith(prefix)).length;
			expect(runs("effect cleanup")).toBe(runs("effect ") - runs("effect cleanup"));
			expect(runs("post cleanup")).toBe(runs("post ") - runs("post cleanup"));
		});

		it("runs a watcher once per change", async () => {
			await startStrict(await component("Watcher"), ["ran", "cleaned"]);
			await act(() => userEvent.click(button("Twice")));
			expect(events).toEqual([["ran", 2, 0]]);
		});
	});

	// An app renders without `act`, which drains every update before a promise's continuation
	// runs: these mount with `createRoot` alone and click as a user does.
	describe("outside act", () => {
		it("keeps a checked control's click beside listeners that write state, and unchecks a vetoed one", async () => {
			const root = createRoot(container);
			const field = (label: string) =>
				container.querySelector<HTMLInputElement>(`[aria-label="${label}"]`)!;
			const output = () => container.querySelector("output")?.textContent;
			try {
				root.render(createElement(await component("DirtyForm")));
				await vi.waitFor(() => expect(output()).toBe("false|a|false|0|0|false"));
				for (const label of ["Agree", "B", "Solo", "Veto"]) {
					await userEvent.click(field(label));
				}
				await vi.waitFor(() => expect(output()).toBe("true|b|true|2|1|false"));
				expect(["Agree", "B", "Solo", "Veto"].map((label) => field(label).checked)).toEqual([
					true,
					true,
					true,
					false,
				]);
				expect(logged).toEqual([]);
			} finally {
				root.unmount();
			}
		});

		it("resolves nextTick once the writes before it, and those of the watchers they run, render", async () => {
			const root = createRoot(container);
			try {
				root.render(createElement(await component("Ready"), props("shown", "measured")));
				await vi.waitFor(() => expect(events).toHaveLength(1));
				await userEvent.click(button("Bump"));
				await vi.waitFor(() => expect(events).toHaveLength(2));
				await userEvent.click(button("Bump"));
				await vi.waitFor(() => expect(events).toHaveLength(3));
				expect(events).toEqual([
					["shown", "Ready"],
					["measured", "2"],
					["measured", "4"],
				]);
				expect(logged).toEqual([]);
			} finally {
				root.unmount();
			}
		});

		it("starts every listener of an event in its dispatch, after an async one awaits", async () => {
			const root = createRoot(container);
			const log = () => events.map(([, entry]) => entry);
			try {
				root.render(createElement(await component("AsyncPair"), props("log")));
				await vi.waitFor(() => expect(button("Save")).toBeDefined());
				await userEvent.click(button("Save"));
				await vi.waitFor(() => expect(log()).toContain("save done"));
				expect(log()).toEqual(["save start", "first click", "save done"]);
				events.length = 0;
				await userEvent.fill(container.querySelector<HTMLInputElement>("input")!, "Ada");
				await userEvent.keyboard("{Tab}");
				await vi.waitFor(() => expect(log()).toContain("change done"));
				expect(log()).toEqual(["change start", "change second", "change done"]);
				events.length = 0;
				// The link's second listener prevents the navigation, though the first one awaits.
				await userEvent.click(container.querySelector("a")!);
				await vi.waitFor(() => expect(log()).toContain("first done"));
				expect(log()).toEqual(["first", "held", "first done"]);
				expect(location.hash).toBe("");
			} finally {
				root.unmount();
				history.replaceState(null, "", location.pathname + location.search);
			}
		});

		it("runs post watchers and watchEffect once what pre watchers wrote has rendered, and each cleanup only before its next run", async () => {
			const root = createRoot(container);
			const log = () => events.map(([, entry]) => entry);
			try {
				root.render(createElement(await component("Settle"), props("log")));
				await vi.waitFor(() => expect(log()).toHaveLength(1));
				await userEvent.click(button("Search"));
				await vi.waitFor(() => expect(log()).toContain('effect 2 for "vue" 2'));
				await userEvent.click(button("Clear"));
				await vi.waitFor(() => expect(log()).toContain('effect 0 for "vue" 0'));
			} finally {
				root.unmount();
			}
			// Vue runs every watcher's cleanup as it stops the component's effects, then `onUnmounted`.
			expect(log()).toEqual([
				'effect 0 for "" 0',
				"post  vue 2",
				'effect cleanup 0 for ""',
				'effect 2 for "vue" 2',
				'effect cleanup 2 for "vue"',
				'effect 0 for "vue" 0',
				"post cleanup vue",
				'effect cleanup 0 for "vue"',
				"unmounted",
			]);
			expect(logged).toEqual([]);
		});

		it("runs post watchers and watchEffect, and resumes after nextTick, when a pre watcher's writes end where they were", async () => {
			const root = createRoot(container);
			try {
				root.render(
					createElement(await component("Checked"), props("saved", "summary", "focused")),
				);
				await vi.waitFor(() => expect(events).toHaveLength(1));
				await userEvent.click(button("Suggest"));
				await vi.waitFor(() => expect(events.map(([name]) => name)).toContain("focused"), {
					timeout: 2000,
				});
				// As on Vue: the flag the pre watcher sets around its `await` is back where it was, and
				// nothing else it wrote changed, yet the post effects run and `nextTick` resolves.
				expect(events).toEqual([
					["summary", "ada@example.com is valid"],
					["saved", "ada@lovelace.dev"],
					["summary", "ada@lovelace.dev is valid"],
					["focused", "Email"],
				]);
				expect(document.activeElement).toBe(container.querySelector("input"));
				expect(logged).toEqual([]);
			} finally {
				root.unmount();
			}
		});

		it("runs post watchers and watchEffect when a pre watcher's writes end where they were, with no nextTick to wait", async () => {
			const root = createRoot(container);
			try {
				root.render(createElement(await component("CheckedPlain"), props("saved", "summary")));
				await vi.waitFor(() => expect(events).toHaveLength(1));
				await userEvent.click(button("Suggest"));
				await vi.waitFor(() => expect(events).toHaveLength(3));
				// A later commit would let them run late: none comes on its own.
				await new Promise((resolve) => {
					setTimeout(resolve, 100);
				});
				expect(events).toEqual([
					["summary", "ada@example.com is valid"],
					["saved", "ada@lovelace.dev"],
					["summary", "ada@lovelace.dev is valid"],
				]);
				expect(logged).toEqual([]);
			} finally {
				root.unmount();
			}
		});

		it("resumes after nextTick when a watcher's writes end where they were, with no effect waiting", async () => {
			const root = createRoot(container);
			try {
				root.render(createElement(await component("TickFlag"), props("focused")));
				await vi.waitFor(() => expect(button("Suggest")).toBeDefined());
				await userEvent.click(button("Suggest"));
				await vi.waitFor(() => expect(events).toEqual([["focused", "Email"]]), { timeout: 2000 });
				expect(document.activeElement).toBe(container.querySelector("input"));
			} finally {
				root.unmount();
			}
		});

		it("reads a state a handler writes after its write, under a condition on that state that narrows nothing", async () => {
			const root = createRoot(container);
			try {
				root.render(createElement(await component("Pager"), props("moved")));
				await vi.waitFor(() => expect(button("Next")).toBeDefined());
				await userEvent.click(button("Next"));
				await userEvent.click(button("Next"));
				await userEvent.click(button("Previous"));
				await userEvent.click(button("Remove two"));
				await vi.waitFor(() => expect(events).toHaveLength(4));
				// As on Vue: each emit carries the value the handler just wrote.
				expect(events).toEqual([
					["moved", 2],
					["moved", 3],
					["moved", 2],
					["moved", 0],
				]);
			} finally {
				root.unmount();
			}
		});

		it("runs a listener that removes itself through the helper it calls, and the helper from a button", async () => {
			const root = createRoot(container);
			try {
				root.render(createElement(await component("Escapable"), props("closed")));
				await vi.waitFor(() => expect(button("Options")).toBeDefined());
				await userEvent.click(button("Options"));
				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => expect(events).toEqual([["closed", "escape"]]));
				await userEvent.keyboard("{Escape}");
				await userEvent.click(button("Options"));
				await userEvent.click(button("Close"));
				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => expect(events).toHaveLength(2));
				await new Promise((resolve) => {
					setTimeout(resolve, 50);
				});
				expect(events).toEqual([
					["closed", "escape"],
					["closed", "button"],
				]);
				expect(logged).toEqual([]);
			} finally {
				root.unmount();
			}
		});

		it("resumes after nextTick in the task of the key that wrote, before the key's next event", async () => {
			const root = createRoot(container);
			try {
				root.render(createElement(await component("Editor"), props("focused", "renamed")));
				await vi.waitFor(() => expect(button("Rename")).toBeDefined());
				await userEvent.click(button("Rename"));
				await vi.waitFor(() => expect(events).toHaveLength(1));
				await userEvent.keyboard("Budget{Enter}");
				await vi.waitFor(() => expect(events).toHaveLength(4));
				// As on Vue: the focus is on the button before Enter's keypress, whose activation clicks
				// it, so the editor opens again.
				expect(events).toEqual([
					["focused", "Name"],
					["renamed", "Budget"],
					["focused", "Rename"],
					["focused", "Name"],
				]);
				expect(container.querySelector("input")).not.toBeNull();
			} finally {
				root.unmount();
			}
		});

		it("resolves nextTick when its component unmounts with the writes before it", async () => {
			const root = createRoot(container);
			const type = await component("TickClose");
			const render = (open: boolean) =>
				root.render(
					open
						? createElement(type, {
								onClose: () => render(false),
								onDone: (open: boolean) => void events.push(["done", open]),
							})
						: null,
				);
			try {
				render(true);
				await vi.waitFor(() => expect(button("Dismiss")).toBeDefined());
				await userEvent.click(button("Dismiss"));
				await vi.waitFor(() => expect(events).toEqual([["done", false]]));
				expect(container.childElementCount).toBe(0);
			} finally {
				root.unmount();
			}
		});

		it("runs a listener that returns early beside another of its event, each as written", async () => {
			const root = createRoot(container);
			const log = () => events.map(([, entry]) => entry);
			try {
				root.render(createElement(await component("Guards"), props("log")));
				await vi.waitFor(() => expect(button("Save")).toBeDefined());
				await userEvent.click(button("Save"));
				await userEvent.click(button("Tag"));
				await userEvent.click(button("Save"));
				await vi.waitFor(() => expect(log()).toHaveLength(2));
				const name = container.querySelector<HTMLInputElement>("input")!;
				await userEvent.fill(name, "Ada");
				await userEvent.keyboard("{Tab}");
				await userEvent.fill(name, "");
				await userEvent.keyboard("{Tab}");
				await userEvent.fill(name, "Bo");
				await userEvent.keyboard("{Tab}");
				await vi.waitFor(() => expect(log()).toHaveLength(5));
				expect(log()).toEqual(["first save", "saved 1", "named Ada", "first name Ada", "named Bo"]);
				expect(logged).toEqual([]);
			} finally {
				root.unmount();
			}
		});
	});
});
