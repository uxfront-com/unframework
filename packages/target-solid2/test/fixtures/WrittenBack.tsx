import type { ComponentProps, JSX } from "@solidjs/web";
import {
	createEffect,
	createRenderEffect,
	createSignal,
	getObserver,
	onCleanup,
	untrack,
} from "solid-js";

import { WrittenField } from "./WrittenField";
import { WrittenFrame } from "./WrittenFrame";

export default function WrittenBack(
	props: Omit<ComponentProps<"section">, "class" | "style"> & {
		class?: string;
		style?: JSX.CSSProperties;
	},
) {
	const [terms, setTerms] = createState(false);
	const [dish, setDish] = createState("soup");
	const [seat, setSeat] = createState("aisle");
	const [guest, setGuest] = createState("");
	const [note, setNote] = createState("");
	const [remark, setRemark] = createState("");
	const [size, setSize] = createState("small");
	const [story, setStory] = createState("");
	const [city, setCity] = createState("");
	const [drinks, setDrinks] = createState<string[]>([]);
	const [topics, setTopics] = createState<string[]>(["news"]);
	const [memo, setMemo] = createState("");
	const [course, setCourse] = createState("main");

	function refuse() {
		setDrinks([]);
	}

	return (
		<section {...props}>
			<input
				type="checkbox"
				aria-label="Terms"
				checked={/* @static */ untrack(terms)}
				onChange={(event) => {
					setTerms(event.currentTarget.checked);
					setTerms(false);
				}}
				ref={modelChecked(terms)}
			/>
			<input
				type="radio"
				name="dish"
				value="soup"
				aria-label="Soup"
				checked={/* @static */ untrack(() => dish() === "soup")}
				onChange={() => setDish("soup")}
				ref={modelChecked(() => dish() === "soup")}
			/>
			<input
				type="radio"
				name="dish"
				value="salad"
				aria-label="Salad"
				checked={/* @static */ untrack(() => dish() === "salad")}
				onChange={() => {
					setDish("salad");
					setDish("soup");
				}}
				ref={modelChecked(() => dish() === "salad")}
			/>
			<select
				aria-label="Seat"
				onChange={(event) => {
					setSeat(event.currentTarget.value);
					setSeat("aisle");
				}}
				ref={selectOptions(seat)}
			>
				<option value="aisle" selected={/* @static */ untrack(() => seat() === "aisle")}>
					Aisle
				</option>
				<option value="window" selected={/* @static */ untrack(() => seat() === "window")}>
					Window
				</option>
			</select>
			<WrittenField
				value={guest()}
				onValueChange={setGuest}
				onInput={() => {
					setGuest("");
				}}
			/>
			<div
				onInput={() => {
					setNote("");
				}}
			>
				<input
					aria-label="Note"
					value={/* @static */ untrack(note)}
					ref={modelText(note, setNote, {})}
				/>
			</div>
			<WrittenFrame
				onEdited={() => {
					setRemark("");
				}}
			>
				<input
					aria-label="Remark"
					value={/* @static */ untrack(remark)}
					ref={modelText(remark, setRemark, {})}
				/>
			</WrittenFrame>
			<div
				onChange={() => {
					setSize("small");
				}}
			>
				<select
					aria-label="Size"
					onChange={(event) => setSize(event.currentTarget.value)}
					ref={selectOptions(size)}
				>
					<option value="small" selected={/* @static */ untrack(() => size() === "small")}>
						Small
					</option>
					<option value="large" selected={/* @static */ untrack(() => size() === "large")}>
						Large
					</option>
				</select>
			</div>
			<div
				onInput={() => {
					setStory("");
				}}
			>
				<textarea
					aria-label="Story"
					value={/* @static */ untrack(story)}
					ref={[modelText(story, setStory, {}), textCaret]}
				/>
			</div>
			<div
				onChange={() => {
					setCity("");
				}}
			>
				<input
					aria-label="City"
					value={/* @static */ untrack(city)}
					ref={modelText(city, setCity, { lazy: true })}
				/>
			</div>
			<input
				type="checkbox"
				value="tea"
				aria-label="Tea"
				checked={/* @static */ untrack(() => drinks().includes("tea"))}
				onChange={(event) => {
					setDrinks(toggle(drinks(), "tea", event.currentTarget.checked));
					refuse();
				}}
				ref={modelChecked(() => drinks().includes("tea"))}
			/>
			<select
				multiple
				aria-label="Topics"
				ref={selectOptions(topics)}
				onChange={(event) => {
					setTopics(selectedValues(event.currentTarget));
					setTopics(["news"]);
				}}
			>
				<option value="news" selected={/* @static */ untrack(() => topics().includes("news"))}>
					News
				</option>
				<option value="offers" selected={/* @static */ untrack(() => topics().includes("offers"))}>
					Offers
				</option>
			</select>
			<WrittenFrame
				onInput={() => {
					setMemo("");
				}}
			>
				<input
					aria-label="Memo"
					value={/* @static */ untrack(memo)}
					ref={modelText(memo, setMemo, {})}
				/>
			</WrittenFrame>
			<WrittenFrame
				onChange={() => {
					setCourse("main");
				}}
			>
				<select
					aria-label="Course"
					onChange={(event) => setCourse(event.currentTarget.value)}
					ref={selectOptions(course)}
				>
					<option value="main" selected={/* @static */ untrack(() => course() === "main")}>
						Main
					</option>
					<option value="dessert" selected={/* @static */ untrack(() => course() === "dessert")}>
						Dessert
					</option>
				</select>
			</WrittenFrame>
			<output>
				{[
					terms(),
					dish(),
					seat(),
					guest(),
					note(),
					remark(),
					size(),
					story(),
					city(),
					drinks().join(),
					topics().join(),
					memo(),
					course(),
				].join("|")}
			</output>
		</section>
	);
}

/** Shows a checkbox's or a radio's state as its model is written, also back to what it was. */
function modelChecked(checked: () => boolean): (field: HTMLInputElement) => void {
	let bound: HTMLInputElement | undefined;
	// Created here, as the `ref` is evaluated: Solid 2 creates no computation in a `ref` callback.
	createRenderEffect(checked, (next) => {
		if (bound) bound.checked = next;
	});
	return (field) => {
		bound = field;
		if (!field.isConnected) field.checked = checked();
	};
}

/** Binds a text field to a signal as Vue's `vModelText` does: see its modifiers. */
function modelText<T extends string | number | null | undefined>(
	value: () => T | undefined,
	setValue: (value: T) => void,
	modifiers: { trim?: boolean; lazy?: boolean; number?: boolean },
): (field: HTMLInputElement | HTMLTextAreaElement) => void {
	const cast = (text: string): string | number => {
		const number = Number.parseFloat(text);
		return Number.isNaN(number) ? text : number;
	};
	let bound: HTMLInputElement | HTMLTextAreaElement | undefined;
	// Created here, as the `ref` is evaluated: Solid 2 creates no computation in a `ref` callback.
	createRenderEffect(
		() => value() ?? "",
		(next) => {
			const field = bound;
			if (!field) return;
			const shown = modifiers.number && !/^0\d/.test(field.value) ? cast(field.value) : field.value;
			if (shown === next) return;
			const typing = document.activeElement === field && field.type !== "range";
			if (typing && modifiers.trim && field.value.trim() === next) return;
			field.value = String(next);
		},
	);
	return (field) => {
		bound = field;
		if (!field.isConnected) field.value = String(value() ?? "");
		field.addEventListener(modifiers.lazy ? "change" : "input", () => {
			const text = modifiers.trim ? field.value.trim() : field.value;
			setValue((modifiers.number ? cast(text) : text) as T);
		});
		if (modifiers.trim || modifiers.number) {
			field.addEventListener("change", () => {
				const text = modifiers.trim ? field.value.trim() : field.value;
				field.value = String(modifiers.number ? cast(text) : text);
			});
		}
	};
}

/** The values with `value` added when `checked`, and removed otherwise. */
function toggle<T>(values: readonly T[], value: T, checked: boolean): T[] {
	return checked ? [...values, value] : values.filter((each) => each !== value);
}

/** Puts a field's caret after its text, as setting the text of an empty field leaves it. */
function textCaret(field: HTMLTextAreaElement) {
	const text = field.value;
	field.value = "";
	field.value = text;
}

/** The values of a `<select multiple>`'s selected options, in their order. */
function selectedValues(select: HTMLSelectElement): string[] {
	return Array.from(select.selectedOptions, (option) => option.value);
}

/**
 * The `ref` of a `<select>` whose options that hold `value`, or a value of it for an array, it
 * selects, and none where none holds it: as the value changes, and as options come and go.
 */
function selectOptions(value: () => unknown): (select: HTMLSelectElement) => void {
	let bound: HTMLSelectElement | undefined;
	let observer: MutationObserver | undefined;
	const choose = (current: unknown) => {
		const select = bound;
		if (!select) return;
		if (!Array.isArray(current)) {
			// `selectedIndex` -1 where no option holds it: unselecting each one selects the first.
			select.selectedIndex = [...select.options].findIndex(
				(option) => option.value === String(current),
			);
			return;
		}
		const values = new Set(current.map(String));
		for (const option of select.options) option.selected = values.has(option.value);
	};
	// Created here, as the `ref` is evaluated: Solid 2 creates no computation in a `ref` callback.
	createEffect(value, choose);
	onCleanup(() => observer?.disconnect());
	return (select) => {
		bound = select;
		observer = new MutationObserver(() => choose(value()));
		observer.observe(select, {
			childList: true,
			subtree: true,
			characterData: true,
			attributeFilter: ["value"],
		});
	};
}

/**
 * Vue's `ref`: a signal whose read returns the value last written, as Vue's does, and tracks the
 * signal where something observes it. Solid applies a write when it flushes.
 */
function createState<T>(): [() => T | undefined, (value: T | undefined) => void];
function createState<T>(initial: T): [() => T, (value: T) => void];
function createState<T>(initial?: T): [() => T | undefined, (value: T | undefined) => void] {
	let current = initial;
	// A version, never the value: `createSignal` would take a function for a computation.
	const [tracked, notify] = createSignal(0, { ownedWrite: true });
	function read(): T | undefined {
		if (getObserver()) tracked();
		return current;
	}
	function write(value: T | undefined): void {
		if (Object.is(value, current)) return;
		current = value;
		notify((version) => version + 1);
	}
	return [read, write];
}
