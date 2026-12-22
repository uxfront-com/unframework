import type { ComponentProps, JSX } from "@solidjs/web";
import {
	For,
	createEffect,
	createMemo,
	createRenderEffect,
	createSignal,
	getObserver,
	onCleanup,
	untrack,
} from "solid-js";

export default function LateWrites(
	props: Omit<ComponentProps<"section">, "class" | "style"> & {
		class?: string;
		style?: JSX.CSSProperties;
	},
) {
	let form: HTMLFormElement | null = null;
	let badge: HTMLInputElement | null = null;
	const [code, setCode] = createState("");
	const [name, setName] = createState("");
	const [zip, setZip] = createState("");
	const [word, setWord] = createState("Two");
	const [pick, setPick] = createState("a");
	const [sizes, setSizes] = createState<Array<string | number>>([1]);
	const [numbers] = createState([1, 2, 3]);

	return (
		<section {...props}>
			<form
				ref={clearedRef(
					(element) => {
						form = element;
					},
					() => {
						form = null;
					},
				)}
				onSubmit={(event) => {
					event.preventDefault();
					setCode("");
					setZip("");
				}}
			>
				<input
					aria-label="Code"
					value={/* @static */ untrack(code)}
					ref={modelText(code, setCode, {})}
					onInput={() => {
						if (code().length === 1) form?.requestSubmit();
					}}
				/>
				<div onInput={() => form?.requestSubmit()}>
					<input
						aria-label="Zip"
						value={/* @static */ untrack(zip)}
						ref={modelText(zip, setZip, {})}
					/>
				</div>
			</form>
			<input
				ref={[
					clearedRef(
						(element) => {
							badge = element;
						},
						() => {
							badge = null;
						},
					),
					modelText(name, setName, {}),
				]}
				aria-label="Badge"
				value={/* @static */ untrack(name)}
				onInput={() => badge?.blur()}
				onBlur={() => {
					setName("");
				}}
			/>
			<select
				aria-label="Pick"
				onChange={(event) => {
					setPick(event.currentTarget.value);
					if (pick() === "never") setPick("a");
				}}
				ref={selectOptions(pick)}
			>
				<option selected={/* @static */ untrack(() => pick() === "a")}>a</option>
				<option
					selected={
						/* @static */ untrack(
							() =>
								pick() ===
								String(word())
									.replace(/[\t\n\f\r ]+/g, " ")
									.replace(/^ | $/g, ""),
						)
					}
				>
					{word()}
				</option>
			</select>
			<select
				multiple
				aria-label="Sizes"
				ref={selectOptions(sizes)}
				onChange={(event) => {
					setSizes(selectedValues(event.currentTarget));
					setSizes([1]);
				}}
			>
				<KeyedFor each={numbers()} by={(each) => each}>
					{(each) => (
						<option
							value={each.value}
							selected={/* @static */ untrack(() => sizes().includes(each.value))}
						>
							{each.value}
						</option>
					)}
				</KeyedFor>
			</select>
			<button
				type="button"
				onClick={() => {
					setPick("Deux");
				}}
			>
				Choose
			</button>
			<button
				type="button"
				onClick={() => {
					setWord("Deux");
				}}
			>
				Translate
			</button>
			<button
				type="button"
				onClick={() => {
					setWord("Zwei");
				}}
			>
				Rename
			</button>
			<button
				type="button"
				onClick={() => {
					setSizes([2, 3]);
				}}
			>
				Resize
			</button>
		</section>
	);
}

/** A list whose rows follow their keys, so a row keeps its element while the list reorders and while its item is replaced. */
function KeyedFor<T>(props: {
	each: readonly T[];
	by: (item: T, index: number) => unknown;
	children: (row: { readonly value: T; readonly index: number }) => JSX.Element;
}): JSX.Element {
	const items = createMemo(() => {
		const rows = new Map<unknown, T>();
		props.each.forEach((item, index) => {
			const key = props.by(item, index);
			rows.set(rows.has(key) ? {} : key, item);
		});
		return rows;
	});
	return (
		<For each={[...items().keys()]}>
			{(key, index) => {
				const item = createMemo(() => items().get(key) as T);
				return untrack(() =>
					props.children({
						get value() {
							return item();
						},
						get index() {
							return index();
						},
					}),
				);
			}}
		</For>
	);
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

/** A `ref` that calls `callback` with its element, and `clear` once the element is removed. */
function clearedRef<T>(callback: (element: T) => void, clear: () => void): (element: T) => void {
	onCleanup(clear);
	return callback;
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
