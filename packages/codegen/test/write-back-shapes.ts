// The `v-model`s that other code writes back, in the shapes the corpus's `models/write-back-*`
// cases leave out (ADR-0153). Angular and Qwik print code of their own for them, so each runs this
// suite in its browser project on what it emits for ./write-back-shapes/*.uf.tsx. Every action is
// the page's own input: a dispatched event would skip the order the browser fires them in.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

/** A mounted shape: its container, and an action on it, settled. */
export interface Shape {
	container: HTMLElement;
	act(action: () => Promise<unknown>): Promise<void>;
}

/** How long a person holds the button down: a release after the `change` fires `click` then. */
const HOLD = 100;

/** Runs the suite on a target, given how it mounts a shape by its source's name. */
export function writeBackShapes(start: (name: string) => Promise<Shape>): void {
	const logged: Array<Array<unknown>> = [];
	let shape: Shape;

	const control = <T extends HTMLElement = HTMLInputElement>(label: string): T => {
		const found = shape.container.querySelectorAll<T>(`[aria-label="${label}"]`);
		expect(found, label).toHaveLength(1);
		return found[0]!;
	};
	const models = (): Array<unknown> =>
		JSON.parse(shape.container.querySelector("output")!.textContent) as Array<unknown>;
	const type = async (label: string, keys: string): Promise<void> => {
		await shape.act(() => userEvent.click(control(label)));
		for (const key of keys) {
			await shape.act(() => userEvent.keyboard(key));
		}
	};
	const pick = (label: string, value: string) =>
		shape.act(() =>
			userEvent.click(control(label).querySelector(`option[value="${value}"]`)!, { delay: HOLD }),
		);
	const chosen = (label: string) =>
		[...control<HTMLSelectElement>(label).selectedOptions].map(({ value }) => value);

	describe("v-models that other code writes back (ADR-0153)", () => {
		beforeEach(() => {
			logged.length = 0;
			vi.spyOn(console, "warn").mockImplementation((...args) => void logged.push(args));
			vi.spyOn(console, "error").mockImplementation((...args) => void logged.push(args));
		});

		afterEach(() => {
			vi.restoreAllMocks();
			expect(logged).toEqual([]);
		});

		it.each([
			["filled", 0, ""],
			["branch", 1, ""],
			["reffed", 2, ""],
			["nullable", 3, null],
			["released", 4, ""],
		])("empties a field, %s", async (label, index, model) => {
			shape = await start("Places");
			await type(label, "ab");
			expect([control(label).value, models()[index]]).toEqual(["", model]);
		});

		it("empties a field that rendered again in place of another", async () => {
			shape = await start("Places");
			const toggle = () =>
				shape.act(() => userEvent.click(shape.container.querySelector("button")!));
			await type("branch", "a");
			await toggle();
			await toggle();
			await type("branch", "b");
			expect([control("branch").value, models()[1]]).toEqual(["", ""]);
		});

		it.each([
			["submitted", 0],
			["pressed", 1],
		])("empties a lazy field that Enter commits, %s", async (label, index) => {
			shape = await start("Forms");
			for (const text of ["a", "b"]) {
				await type(label, text);
				await shape.act(() => userEvent.keyboard("{Enter}"));
				expect([control(label).value, models()[index]]).toEqual(["", ""]);
			}
		});

		it.each([
			["salad", "soup", 0, "soup"],
			["size 2", "size 1", 1, 1],
			["right", "left", 2, "left"],
		])("keeps the radio the model holds, not %s", async (label, kept, index, model) => {
			shape = await start("Choices");
			for (const _turn of [1, 2]) {
				await shape.act(() => userEvent.click(control(label)));
				expect([control(label).checked, control(kept).checked]).toEqual([false, true]);
				expect(models()[index]).toBe(model);
			}
		});

		it.each(["loose salad", "joined soup"])(
			"keeps each form's own radios, not %s",
			async (label) => {
				shape = await start("Radios");
				await shape.act(() => userEvent.click(control(label)));
				const checked = [...shape.container.querySelectorAll<HTMLInputElement>("input")].filter(
					(radio) => radio.checked,
				);
				expect(checked.map((radio) => radio.ariaLabel)).toEqual([
					"loose soup",
					"inside salad",
					"joined salad",
				]);
				expect(models()).toEqual(["soup", "salad", "salad"]);
			},
		);

		it.each([
			["list", 3, "p"],
			["option", 4, "p"],
			["many", 5, ["p"]],
		])("keeps the choice the model holds in the open list %s", async (label, index, model) => {
			shape = await start("Choices");
			for (const _turn of [1, 2]) {
				await pick(label, "q");
				expect([chosen(label), models()[index]]).toEqual([["p"], model]);
			}
		});

		it("checks a checkbox that its own double click checks", async () => {
			shape = await start("Choices");
			await shape.act(() => userEvent.dblClick(control("twice"), { delay: 80 }));
			expect([control("twice").checked, models()[6]]).toEqual([true, true]);
		});

		it.each([
			["trimmed", 0],
			["relayed", 1],
			["shared", 4],
			["row 1", 5],
			["row 2", 5],
			["watched", 6],
		])("empties a component's field, %s", async (label, index) => {
			shape = await start("Children");
			await type(label, "ab");
			expect([control(label).value, models()[index]]).toEqual(["", ""]);
		});

		it("empties a field through a function its component exposes", async () => {
			shape = await start("Children");
			await type("exposed", "ab");
			expect(control("exposed").value).toBe("");
			expect(control("exposed").parentElement!.querySelector("span")!.textContent).toBe("[]");
		});

		it("keeps the choice of a component around a select", async () => {
			shape = await start("Children");
			for (const _turn of [1, 2]) {
				await shape.act(() => userEvent.selectOptions(control("picked"), "q"));
				expect([chosen("picked"), models()[2]]).toEqual([["p"], "p"]);
			}
		});

		it("gives a component its model again where a click wrote it", async () => {
			shape = await start("Children");
			for (const _turn of [1, 2]) {
				await shape.act(() => userEvent.click(control("steps")));
				expect([control("steps").textContent.trim(), models()[3]]).toEqual(["0", 0]);
			}
		});

		it.each(["child", "own"])(
			"says nothing where the same action removes the field, %s",
			async (label) => {
				shape = await start("Removed");
				await type(label, "a");
				expect(shape.container.querySelector(`[aria-label="${label}"]`)).toBeNull();
				expect(models()).toEqual(["", ""]);
			},
		);

		it.each(["showModel", "track", "value", "passModel", "showChildModel", "modelText"])(
			"empties the field of state named %s",
			async (label) => {
				shape = await start("Names");
				await type(label, "ab");
				expect([control(label).value, ...models()]).toEqual(["", "", "", "", "", "", ""]);
			},
		);

		it("keeps the typing that nothing writes back", async () => {
			shape = await start("Typing");
			await type("signed", "-5");
			await type("spaced", "a ");
			expect([control("signed").value, control("spaced").value]).toEqual(["-5", "a "]);
			expect(models().slice(0, 2)).toEqual([-5, "a"]);
		});

		it("keeps a half-typed minus over a number", async () => {
			shape = await start("Typing");
			await type("signed", "5");
			control("signed").select();
			await shape.act(() => userEvent.keyboard("-"));
			expect(control("signed").validity.badInput).toBe(true);
			await shape.act(() => userEvent.keyboard("3"));
			expect([control("signed").value, models()[0]]).toEqual(["-3", -3]);
		});

		it("empties a lazy field's draft only once the person commits it", async () => {
			shape = await start("Typing");
			await type("late", "!");
			expect([control("late").value, models()[2]]).toEqual(["kept!", "kept"]);
			await shape.act(() => userEvent.click(shape.container.querySelector("button")!));
			expect([control("late").value, models()[2]]).toEqual(["kept", "kept"]);
		});
	});
}
