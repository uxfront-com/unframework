// The preview's shell in Chromium (ADR-0088, ADR-0110): the examples as a tree by category, the
// three landmarks, the keyboard, the theme, and axe-core on the whole page in light and in dark.
// The page is the one `shellPage` writes for a fixture's catalogue, put into this document with
// its scripts run, and its frames are a stub that answers every render.
import { afterEach, describe, expect, it, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import type { ShellFixture, ShellPatch } from "./shell-commands.ts";

const THEME_KEY = "unframework-preview-theme";
const CONTROLS_KEY = "unframework-preview-controls";
const DARK_BACKGROUND = "rgb(22, 23, 27)";
const LIGHT_BACKGROUND = "rgb(255, 255, 255)";

/** Opens a fixture's shell in this document, as a fresh load of the page, at `hash`, would. */
async function open(
	name: ShellFixture,
	targets?: Array<string>,
	hash = "",
	patch?: ShellPatch,
): Promise<void> {
	const { html } = await commands.ufShellFixture(name, targets, patch);
	const shell = new DOMParser().parseFromString(html, "text/html");
	history.replaceState(null, "", location.pathname + location.search + hash);
	delete document.documentElement.dataset.theme;
	delete document.documentElement.dataset.controls;
	document.head.querySelector("style[data-shell]")?.remove();
	const style = shell.querySelector("style")!;
	style.dataset.shell = "";
	document.head.append(style);
	document.documentElement.lang = shell.documentElement.lang;
	document.body.replaceChildren(...shell.body.childNodes);
	// A parsed script never runs: each runs again as a new element, the head's first, as on a load.
	for (const parsed of [
		...shell.head.querySelectorAll("script"),
		...document.body.querySelectorAll("script"),
	]) {
		if (parsed.type === "application/json") {
			continue;
		}
		const script = document.createElement("script");
		script.textContent = parsed.textContent;
		document.body.append(script);
		if (parsed.isConnected) {
			parsed.remove();
		}
	}
}

/** The names of a tree's or a group's own items, in order. */
function names(list: Element): Array<string> {
	return [...list.querySelectorAll(":scope > [role='treeitem']")].map((item) =>
		item.querySelector(":scope > .row")!.textContent.trim(),
	);
}

/** The group of the item named `name` among a list's own items. */
function group(list: Element, name: string): Element {
	const items = [...list.querySelectorAll(":scope > [role='treeitem']")];
	return items[names(list).indexOf(name)]!.querySelector(":scope > [role='group']")!;
}

const tree = (name: string) => page.getByRole("tree", { name });
const item = (name: string) => page.getByRole("treeitem", { name, exact: true });
const focused = () => document.activeElement;

/** Each render a frame answered: the stub frame gives back the entry and the props it was sent. */
const renders: Array<{ entry: unknown; props: unknown }> = [];
addEventListener("message", (event) => {
	const data = event.data as { kind?: unknown; entry?: unknown; props?: unknown } | null;
	if (data?.kind === "rendered") {
		renders.push({ entry: data.entry, props: data.props });
	}
});

/** The name of each control group, in order: the text of the elements its `aria-labelledby` names. */
const groupNames = () =>
	[...document.querySelectorAll("[data-uf-group]")].map((group) =>
		group
			.getAttribute("aria-labelledby")!
			.split(" ")
			.map((id) => document.getElementById(id)!.textContent)
			.join(" "),
	);

/** The text of the elements an element's `aria-labelledby` names, as its accessible name is. */
const labelOf = (element: Element) =>
	element
		.getAttribute("aria-labelledby")!
		.split(" ")
		.map((id) => document.getElementById(id)!.textContent)
		.join(" ");

/** A field's prop name as the panel shows it, without " (changed)". */
const propName = (name: Element) =>
	[...name.childNodes]
		.filter((node) => !(node instanceof Element && node.classList.contains("visually-hidden")))
		.map((node) => node.textContent)
		.join("");

/** The prop names of the fields in `root`, in order. */
const fieldNames = (root: Element) => [...root.querySelectorAll(".uf-name")].map(propName);

/** The value each field in the controls region sends from: the checked radio's for segments. */
const fieldValues = () =>
	[...document.querySelectorAll("[data-uf-field]")].map((field) => {
		const radios = [...field.querySelectorAll<HTMLInputElement>("input[type='radio']")];
		return radios.length
			? radios.find((radio) => radio.checked)!.value
			: field.querySelector<HTMLInputElement | HTMLSelectElement>("input, select")!.value;
	});

/** A field's name, changed or not. */
const named = (name: string) => new RegExp(`^${name}( \\(changed\\))?$`);

const region = () => page.getByRole("region", { name: "Controls" });
const statusText = () => region().getByRole("status").element().textContent;

afterEach(async () => {
	renders.length = 0;
	localStorage.removeItem(THEME_KEY);
	localStorage.removeItem(CONTROLS_KEY);
	await commands.ufShellColorScheme("light");
});

describe("the sidebar", () => {
	it("puts the design system's examples under Examples, and its components apart", async () => {
		await open("design-system");
		const examples = tree("Examples").element();
		expect(examples.getAttribute("role")).toBe("tree");
		expect(names(examples)).toEqual(["Examples"]);
		const top = examples.querySelector(":scope > [role='treeitem']")!;
		expect(top.getAttribute("aria-expanded")).toBe("true");
		expect(names(group(examples, "Examples"))).toEqual(["Buttons", "Card", "Text Field"]);
		expect(names(tree("Components").element())).toEqual([
			"src/Button",
			"src/Card",
			"src/Counter",
			"src/TextField",
		]);
	});

	it("nests a category's segments, and orders a group's examples by their order", async () => {
		await open("shell-tree");
		const examples = tree("Examples").element();
		expect(names(examples)).toEqual(["A", "Examples"]);
		const a = group(examples, "A");
		expect(names(a)).toEqual(["B", "Top"]);
		// Zeta's order is 1 and Alpha's 2: the order wins over the titles.
		expect(names(group(a, "B"))).toEqual(["Zeta", "Alpha"]);
		expect(names(group(examples, "Examples"))).toEqual(["Plain"]);
		for (const each of examples.querySelectorAll("[role='treeitem']:has(> [role='group'])")) {
			expect(each.getAttribute("aria-expanded")).toBe("true");
		}
		// A fixture with no components shows no empty section for them.
		expect(tree("Components").query()).toBeNull();
	});
});

describe("the layout", () => {
	it("has the sidebar's navigation, the canvas and the controls region", async () => {
		await open("design-system");
		await expect.element(page.getByRole("navigation", { name: "Catalogue" })).toBeVisible();
		await expect.element(page.getByRole("main")).toBeVisible();
		const controls = page.getByRole("region", { name: "Controls" });
		await expect.element(controls).toBeVisible();
		await expect.element(page.getByRole("heading", { level: 1 })).toHaveTextContent("Buttons");
		// A component's props take their controls in the region.
		(item("src/Button").element() as HTMLElement).click();
		await expect.element(controls.getByRole("group", { name: "variant" })).toBeVisible();
		await expect.element(page.getByRole("heading", { level: 1 })).toHaveTextContent("Button");
		expect(document.querySelectorAll("figure[data-target]")).toHaveLength(7);
		// One target at a time, then all of them again.
		(page.getByRole("radio", { name: "vue" }).element() as HTMLElement).click();
		const shown = () =>
			[...document.querySelectorAll<HTMLElement>("figure[data-target]")]
				.filter((figure) => !figure.hidden)
				.map((figure) => figure.dataset.target);
		expect(shown()).toEqual(["vue"]);
		(page.getByRole("radio", { name: "All" }).element() as HTMLElement).click();
		expect(shown()).toHaveLength(7);
	});

	it("shows one target across the whole canvas, with no Targets switch", async () => {
		await open("design-system", ["react"]);
		const frames = document.querySelector<HTMLElement>(".frames")!;
		const figure = document.querySelector<HTMLElement>("figure[data-target='react']")!;
		expect(document.querySelectorAll("figure[data-target]")).toHaveLength(1);
		// The one-target view from the first paint, not after a click.
		expect(frames.dataset.view).toBe("one");
		expect(page.getByRole("group", { name: "Targets" }).query()).toBeNull();
		expect(page.getByRole("main").getByRole("radio").query()).toBeNull();
		// The frame takes the canvas's width and height, less its padding.
		const canvas = frames.getBoundingClientRect();
		const style = getComputedStyle(frames);
		const box = figure.getBoundingClientRect();
		expect(box.width).toBeCloseTo(
			canvas.width - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight),
			0,
		);
		expect(box.height).toBeCloseTo(
			canvas.height - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom),
			0,
		);
	});

	it("opens two or more targets on All", async () => {
		await open("design-system", ["react", "vue"]);
		expect(document.querySelector<HTMLElement>(".frames")!.dataset.view).toBe("all");
		await expect.element(page.getByRole("group", { name: "Targets" })).toBeVisible();
		await expect.element(page.getByRole("radio", { name: "All" })).toBeChecked();
	});

	it("gives each selection its own message in the controls region", async () => {
		await open("design-system");
		const controls = page.getByRole("region", { name: "Controls" });
		const example = "This example has no controls.";
		const component = "This component has no props.";
		// The Card example renders only a Card, which has no props.
		(item("Card").element() as HTMLElement).click();
		await expect.element(controls.getByText(example)).toBeVisible();
		// The message shows alone: no status line without controls.
		expect(controls.getByRole("status").query()).toBeNull();
		// A component with no props, then an example: the example's message comes back.
		(item("src/Card").element() as HTMLElement).click();
		await expect.element(controls.getByText(component)).toBeVisible();
		expect(controls.getByRole("status").query()).toBeNull();
		(item("Card").element() as HTMLElement).click();
		await expect.element(controls.getByText(example)).toBeVisible();
		expect(controls.getByText(component).query()).toBeNull();
		// A component with props shows its form, the status line and no message.
		(item("src/Button").element() as HTMLElement).click();
		await expect.element(controls.getByRole("group", { name: "variant" })).toBeVisible();
		await expect.element(controls.getByRole("status")).toHaveTextContent("Nothing changed");
		expect(controls.getByText(example).query()?.checkVisibility() ?? false).toBe(false);
		expect(controls.getByText(component).query()).toBeNull();
	});
});

describe("an example's controls", () => {
	const group = (name: string) => page.getByRole("group", { name, exact: true });
	/** A field of a group: its segments' group, or its input, by the prop's name, changed or not. */
	const segments = (owner: string, name: string) =>
		group(owner).getByRole("group", { name: named(name) });
	const choose = (owner: string, name: string, choice: string) =>
		segments(owner, name).getByRole("radio", { name: choice, exact: true }).click();

	it("groups them by component, in the order each first renders, each field its own", async () => {
		await open("example-controls");
		// Badge renders first: neither the alphabetical order nor the catalogue's.
		expect(groupNames()).toEqual(["Badge", "Flag"]);
		const badge = group("Badge");
		const flag = group("Flag");
		await expect.element(flag).toBeVisible();
		expect(fieldNames(badge.element())).toEqual(["tone"]);
		expect(fieldNames(flag.element())).toEqual(["on", "tone", "size"]);
		await expect
			.element(flag.getByRole("list", { name: "Set by the example", includeHidden: true }))
			.toHaveTextContent("label");
		await expect
			.element(badge.getByRole("list", { name: "Set by the example", includeHidden: true }))
			.toHaveTextContent("text");
		// Plain has no prop a control can set: no group.
		expect(document.querySelector('[data-uf-group="src/Plain"]')).toBeNull();
		// Two `tone` fields, each with an id of its own.
		const tones = [badge, flag].map((each) => each.getByRole("group", { name: "tone" }).element());
		expect(tones[0]!.id).not.toBe(tones[1]!.id);
		expect(tones.every((tone) => document.querySelectorAll(`[id="${tone.id}"]`).length === 1)).toBe(
			true,
		);
		// Every one starts at its default (ADR-0140): each `tone` at `info`, selected, and `size`
		// empty, with its `2` as the placeholder. `on` has none, so it starts Unset, and a boolean
		// without a default takes three segments.
		expect(fieldValues()).toEqual(["info", "", "info", ""]);
		const on = flag.getByRole("group", { name: "on" });
		expect(on.element().tagName).toBe("FIELDSET");
		expect(
			on
				.getByRole("radio")
				.elements()
				.map((radio) => radio.parentElement!.textContent),
		).toEqual(["Unset", "true", "false"]);
		await expect.element(on.getByRole("radio", { name: "Unset" })).toBeChecked();
		expect(
			segments("Flag", "tone")
				.getByRole("radio")
				.elements()
				.map((radio) => radio.parentElement!.textContent),
		).toEqual(["info", "warn", "error"]);
		await expect
			.element(segments("Flag", "tone").getByRole("radio", { name: "info" }))
			.toBeChecked();
		// The type is each field's description.
		await expect
			.element(flag.getByLabelText("size", { exact: true }))
			.toHaveAttribute("placeholder", "2");
		await expect
			.element(flag.getByLabelText("size", { exact: true }))
			.toHaveAccessibleDescription("number");
		await expect.element(on).toHaveAccessibleDescription("boolean");
		await expect
			.element(segments("Flag", "tone"))
			.toHaveAccessibleDescription("info | warn | error");
		expect(document.querySelector("[data-uf-no-controls]")!.checkVisibility()).toBe(false);

		// Each value goes under its own key. Once one is set, every key goes, one at its default as
		// `undefined`, for Qwik, which follows only the props a component first rendered with.
		const unset = { ufControl0: undefined, ufControl1: undefined, ufControl3: undefined };
		await choose("Flag", "tone", "error");
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({ ...unset, ufControl2: "error" });
		await choose("Badge", "tone", "warn");
		await choose("Flag", "on", "true");
		await userEvent.fill(flag.getByLabelText(named("size")), "3");
		await expect
			.poll(() => renders.at(-1)?.props)
			.toStrictEqual({
				ufControl0: "warn",
				ufControl1: true,
				ufControl2: "error",
				ufControl3: 3,
			});
		await choose("Flag", "tone", "info");
		await expect
			.poll(() => renders.at(-1)?.props)
			.toStrictEqual({
				ufControl0: "warn",
				ufControl1: true,
				ufControl2: undefined,
				ufControl3: 3,
			});
		// Typing the default sends nothing either.
		await userEvent.fill(flag.getByLabelText(named("size")), "2");
		await expect
			.poll(() => renders.at(-1)?.props)
			.toStrictEqual({
				ufControl0: "warn",
				ufControl1: true,
				ufControl2: undefined,
				ufControl3: undefined,
			});
		expect(statusText()).toBe("2 changed");
		// Every one back at its default: no props, so the example renders as written.
		await choose("Badge", "tone", "info");
		await choose("Flag", "on", "Unset");
		await userEvent.fill(flag.getByLabelText(named("size")), "");
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({});
	});

	it("names each group's id where two components share a name", async () => {
		await open("example-twins");
		expect(groupNames()).toEqual(["Badge src/Badge", "Badge src/status/Badge"]);
		await expect
			.element(group("Badge src/status/Badge").getByRole("group", { name: "level" }))
			.toBeVisible();
		// The path is on a row of its own, under the name, and may break after each `/`.
		const path = document.getElementById("uf-controls-1-path")!;
		expect(path.querySelectorAll("wbr")).toHaveLength(2);
		const title = document.getElementById("uf-controls-1")!.getBoundingClientRect();
		expect(path.getBoundingClientRect().top).toBeGreaterThanOrEqual(title.bottom);
	});

	it("starts every control over on a reload and on a change of selection", async () => {
		const flags = "example:examples/Flags";
		await open("example-controls");
		await choose("Flag", "tone", "error");
		await expect.poll(() => renders.at(-1)?.props).toMatchObject({ ufControl2: "error" });

		// A reload keeps the selection only.
		renders.length = 0;
		await open("example-controls", undefined, `#${flags}`);
		await expect.element(group("Flag")).toBeVisible();
		expect(location.hash).toBe(`#${flags}`);
		expect(fieldValues()).toEqual(["info", "", "info", ""]);
		expect(statusText()).toBe("Nothing changed");
		await expect.poll(() => renders.at(-1)).toStrictEqual({ entry: flags, props: {} });

		// Another entry, then the example again.
		await choose("Flag", "tone", "error");
		await expect.poll(() => renders.at(-1)?.props).toMatchObject({ ufControl2: "error" });
		(item("src/Flag").element() as HTMLElement).click();
		await expect.poll(() => renders.at(-1)?.entry).toBe("component:src/Flag");
		expect(groupNames()).toEqual([]);
		(item("Flags").element() as HTMLElement).click();
		await expect.element(group("Flag")).toBeVisible();
		expect(location.hash).toBe(`#${flags}`);
		expect(fieldValues()).toEqual(["info", "", "info", ""]);
		expect(statusText()).toBe("Nothing changed");
		await expect.poll(() => renders.at(-1)).toStrictEqual({ entry: flags, props: {} });
	});

	it("shows what changed, and Reset and Reset all put it back", async () => {
		await open("example-controls");
		const badge = group("Badge");
		const flag = group("Flag");
		const reset = (name: string) =>
			page.getByRole("button", { name: `Reset ${name}`, exact: true });
		const resetAll = region().getByRole("button", { name: "Reset all" });
		const count = (each: typeof flag) => each.element().querySelector<HTMLElement>(".uf-count")!;
		await expect.element(flag).toBeVisible();
		// At the start, nothing is changed.
		expect(
			region()
				.getByRole("group", { name: /\(changed\)$/ })
				.query(),
		).toBeNull();
		expect(
			region()
				.getByRole("textbox", { name: /\(changed\)$/ })
				.query(),
		).toBeNull();
		for (const each of [badge, flag]) {
			expect(count(each).checkVisibility()).toBe(false);
		}
		expect(page.getByRole("button", { name: /^Reset/ }).query()).toBeNull();
		expect(statusText()).toBe("Nothing changed");

		// One change in each group.
		await choose("Flag", "tone", "error");
		await choose("Badge", "tone", "warn");
		for (const each of [badge, flag]) {
			await expect.element(count(each)).toHaveTextContent("1 changed");
		}
		await expect.element(reset("Flag")).toBeVisible();
		await expect.element(reset("Badge")).toBeVisible();
		expect(statusText()).toBe("2 changed");
		await expect.element(resetAll).toBeVisible();
		await expect
			.element(flag.getByRole("group", { name: "tone (changed)", exact: true }))
			.toBeVisible();
		await expect
			.element(badge.getByRole("group", { name: "tone (changed)", exact: true }))
			.toBeVisible();
		// The field shows it too: a dot before its name, its own Reset, and an accent border.
		const changed = flag.getByRole("group", { name: "tone (changed)" }).element();
		expect(changed.hasAttribute("data-changed")).toBe(true);
		const dot = changed.querySelector<HTMLElement>(".uf-reset")!;
		expect(dot.checkVisibility()).toBe(true);
		expect(dot.getAttribute("aria-label")).toBe("Reset tone");
		expect(getComputedStyle(dot, "::before").content).toBe('""');
		expect(dot.getBoundingClientRect().right).toBeLessThanOrEqual(
			changed.querySelector("legend")!.getBoundingClientRect().left,
		);
		// The name and the count are not part of the group's name.
		expect(groupNames()).toEqual(["Badge", "Flag"]);

		// A folded group keeps its count and its Reset.
		const details = flag.element().querySelector("details")!;
		(details.querySelector("summary") as HTMLElement).click();
		expect(details.open).toBe(false);
		await expect.element(count(flag)).toBeVisible();
		await expect.element(reset("Flag")).toBeVisible();
		(details.querySelector("summary") as HTMLElement).click();
		expect(details.open).toBe(true);

		// Reset on Flag: its fields alone, rendered once with Badge's change.
		await userEvent.click(reset("Flag"));
		expect(details.open).toBe(true);
		expect(focused()).toBe(details.querySelector("summary"));
		await expect
			.poll(() => renders.at(-1)?.props)
			.toStrictEqual({
				ufControl0: "warn",
				ufControl1: undefined,
				ufControl2: undefined,
				ufControl3: undefined,
			});
		expect(fieldValues()).toEqual(["warn", "", "info", ""]);
		expect(count(flag).checkVisibility()).toBe(false);
		expect(reset("Flag").query()).toBeNull();
		await expect.element(count(badge)).toHaveTextContent("1 changed");
		expect(statusText()).toBe("1 changed");

		// Reset all: every field, and the example as written.
		await userEvent.fill(flag.getByLabelText(named("size")), "3");
		expect(statusText()).toBe("2 changed");
		await userEvent.click(resetAll);
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({});
		expect(fieldValues()).toEqual(["info", "", "info", ""]);
		expect(statusText()).toBe("Nothing changed");
		expect(page.getByRole("button", { name: /^Reset/ }).query()).toBeNull();
		expect(focused()).not.toBe(document.body);
		expect(focused()).toBe(document.getElementById("uf-controls-label"));
	});

	it("names each Reset with its group's path where two groups share a name", async () => {
		await open("example-twins");
		const twin = (path: string) => group(`Badge ${path}`);
		await twin("src/Badge").getByRole("radio", { name: "warn" }).click();
		await twin("src/status/Badge").getByRole("radio", { name: "high" }).click();
		await expect
			.element(page.getByRole("button", { name: "Reset Badge, src/Badge", exact: true }))
			.toBeVisible();
		await expect
			.element(page.getByRole("button", { name: "Reset Badge, src/status/Badge", exact: true }))
			.toBeVisible();
		expect(statusText()).toBe("2 changed");
	});

	it("takes a short choice in one Tab stop, and moves it with the arrows", async () => {
		await open("example-controls");
		const on = segments("Flag", "on");
		await expect.element(on).toBeVisible();
		// From the group's heading, Tab reaches the checked segment, and Tab again leaves the row.
		(group("Flag").element().querySelector("summary") as HTMLElement).focus();
		await userEvent.keyboard("{Tab}");
		expect(focused()).toBe(on.getByRole("radio", { name: "Unset" }).element());
		await userEvent.keyboard("{Tab}");
		expect(focused()).toBe(segments("Flag", "tone").getByRole("radio", { name: "info" }).element());
		await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
		await userEvent.keyboard("{ArrowRight}");
		await expect.element(on.getByRole("radio", { name: "true" })).toBeChecked();
		expect(focused()).toBe(on.getByRole("radio", { name: "true" }).element());
		await expect.poll(() => renders.at(-1)?.props).toMatchObject({ ufControl1: true });
		// The focused segment shows the preview's focus ring.
		const label = (focused() as HTMLElement).parentElement!;
		expect(getComputedStyle(label).outlineStyle).toBe("solid");
		expect(getComputedStyle(label).outlineWidth).toBe("2px");
	});

	it("folds the props it can't set into one closed disclosure with their counts", async () => {
		await open("example-controls");
		for (const name of ["Badge", "Flag"]) {
			const disclosures = group(name)
				.element()
				.querySelectorAll<HTMLDetailsElement>(".uf-reference");
			expect(disclosures, name).toHaveLength(1);
			const [disclosure] = disclosures;
			expect(disclosure!.open, name).toBe(false);
			expect(disclosure!.querySelector("summary")!.textContent, name).toBe("1 set by the example");
			// The list sits inside it, after the group's fields.
			const list = group(name).getByRole("list", {
				name: "Set by the example",
				includeHidden: true,
			});
			expect(disclosure!.contains(list.element()), name).toBe(true);
			expect(list.element().checkVisibility(), name).toBe(false);
			(disclosure!.querySelector("summary") as HTMLElement).click();
			await expect.element(list).toBeVisible();
		}
	});

	for (const fixture of ["example-controls", "example-twins"] as const) {
		it(`has no axe violations with the ${fixture} example's groups`, async () => {
			await open(fixture);
			await expect.element(page.getByRole("group").first()).toBeVisible();
			expect(groupNames().length).toBe(2);
			await expect.element(document.body).toHaveNoAxeViolations();
		});
	}

	for (const scheme of ["light", "dark"] as const) {
		it(`has no axe violations in ${scheme} with a changed field and a focused segment`, async () => {
			await commands.ufShellColorScheme(scheme);
			await open("example-controls");
			await choose("Flag", "tone", "error");
			for (const each of document.querySelectorAll<HTMLDetailsElement>(".uf-reference")) {
				each.open = true;
			}
			segments("Flag", "on").getByRole("radio", { name: "Unset" }).element().focus();
			await expect.element(region().getByRole("button", { name: "Reset all" })).toBeVisible();
			await expect.element(document.body).toHaveNoAxeViolations();
		});
	}
});

describe("a component's controls", () => {
	const meter = () => page.getByRole("form", { name: "Controls" });

	it("counts a change, and Reset all brings the first props back", async () => {
		await open("panel-controls");
		await expect
			.poll(() => renders.at(-1))
			.toStrictEqual({
				entry: "component:src/Meter",
				props: { value: 0 },
			});
		const value = meter().getByLabelText(named("value"));
		await expect.element(value).toHaveValue(0);
		// A required number starts at 0, with no placeholder: it has no default.
		await expect.element(value).not.toHaveAttribute("placeholder");
		await expect.element(value).toHaveAccessibleDescription("number · required");
		expect(statusText()).toBe("Nothing changed");
		// Cleared, it still sends 0: not a change.
		await userEvent.fill(value, "");
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({ value: 0 });
		expect(statusText()).toBe("Nothing changed");
		expect(meter().getByLabelText("value (changed)").query()).toBeNull();
		await userEvent.fill(value, "7");
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({ value: 7 });
		expect(statusText()).toBe("1 changed");
		await expect.element(meter().getByLabelText("value (changed)", { exact: true })).toBeVisible();
		// A component has no group, so no group Reset: Reset all alone.
		expect(page.getByRole("button", { name: "Reset", exact: true }).query()).toBeNull();
		await userEvent.click(region().getByRole("button", { name: "Reset all" }));
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({ value: 0 });
		await expect.element(value).toHaveValue(0);
		expect(statusText()).toBe("Nothing changed");
		expect(focused()).toBe(document.getElementById("uf-controls-label"));
	});

	it("keeps a list for a long union, with Unset first where it has no default", async () => {
		await open("panel-controls");
		const position = meter().getByLabelText("labelPosition", { exact: true });
		const select = position.element() as HTMLSelectElement;
		expect(select.tagName).toBe("SELECT");
		expect([...select.options].map((option) => option.text)).toEqual([
			"Unset",
			"start",
			"end",
			"above",
			"below",
		]);
		expect(select.value).toBe("");
		await expect.element(position).toHaveAccessibleDescription("4 values");
		await expect.element(meter().getByLabelText("caption")).toHaveAttribute("placeholder", "Unset");
	});

	it("breaks a long name only at its camelCase humps, above its field", async () => {
		await open("panel-controls");
		const legend = meter()
			.getByRole("group", { name: "showValueWhenEmpty" })
			.element()
			.querySelector("legend")!;
		expect(propName(legend)).toBe("showValueWhenEmpty");
		expect(legend.textContent).toBe("showValueWhenEmpty");
		const breaks = [...legend.querySelectorAll("wbr")].map((each) => each.nextSibling!.textContent);
		expect(breaks).toEqual(["Value", "When", "Empty"]);
		const style = getComputedStyle(legend);
		expect(style.overflowWrap).not.toBe("anywhere");
		expect(style.wordBreak).not.toBe("break-all");
		// The name sits above its field, which takes the panel's width.
		const row = legend.parentElement!.querySelector(".uf-segments")!.getBoundingClientRect();
		expect(row.top).toBeGreaterThanOrEqual(legend.getBoundingClientRect().bottom);
		expect(row.width).toBeCloseTo(legend.parentElement!.getBoundingClientRect().width, 0);
	});

	it("folds the props it can't set, with a short reason and the type", async () => {
		await open("panel-controls");
		const disclosure = document.querySelector<HTMLDetailsElement>(
			"[data-uf-component-reference] details",
		)!;
		expect(disclosure.open).toBe(false);
		expect(disclosure.querySelector("summary")!.textContent).toBe("1 not controllable");
		(disclosure.querySelector("summary") as HTMLElement).click();
		await expect
			.element(region().getByRole("list", { name: "Not controllable" }))
			.toHaveTextContent("steps: a union of numbers, 1 | 2 | 3");
	});
});

describe("the Open link", () => {
	const TARGETS = ["react", "vue", "svelte", "solid", "angular", "qwik", "astro"];
	const links = () =>
		TARGETS.map((target) =>
			document.querySelector<HTMLAnchorElement>(`figure[data-target="${target}"] figcaption a`),
		);

	it("links each frame's caption to the selected example's own URL on that target", async () => {
		await open("design-system");
		(item("Card").element() as HTMLElement).click();
		for (const [index, link] of links().entries()) {
			const target = TARGETS[index]!;
			expect(link, target).not.toBeNull();
			expect(link!.hidden, target).toBe(false);
			const url = new URL(link!.href);
			// Beside the shell, whatever its path.
			expect(url.origin).toBe(location.origin);
			expect(url.pathname).toBe(new URL("embed.html", location.href).pathname);
			expect([...url.searchParams]).toEqual([
				["example", "examples/Card"],
				["target", target],
			]);
			expect(link!.getAttribute("href")).toMatch(/^embed\.html\?/);
			expect(link!.target).toBe("_blank");
			expect(link!.rel).toBe("noopener");
			expect(link!.textContent).toBe("Open");
			await expect
				.element(page.getByRole("link", { name: `Open Card on ${target} in a new tab` }))
				.toBeVisible();
		}
		// Another example moves every link with it.
		(item("Buttons").element() as HTMLElement).click();
		expect(links().map((link) => new URL(link!.href).searchParams.get("example"))).toEqual(
			TARGETS.map(() => "examples/Buttons"),
		);
		await expect
			.element(page.getByRole("link", { name: "Open Buttons on vue in a new tab" }))
			.toBeVisible();
		// A component takes props, which no URL holds: no caption links it.
		(item("src/Button").element() as HTMLElement).click();
		for (const link of links()) {
			expect(link!.checkVisibility()).toBe(false);
		}
		expect(page.getByRole("link").query()).toBeNull();
		// An example again brings them back.
		(item("Card").element() as HTMLElement).click();
		for (const link of links()) {
			expect(link!.checkVisibility()).toBe(true);
		}
	});

	it("keeps each caption on one line in the grid's narrowest cell", async () => {
		await open("design-system");
		const grid = document.querySelector<HTMLElement>(".frames")!;
		// The cells at their minimum width, 20rem, as in a window just wide enough for one.
		grid.style.gridTemplateColumns = "repeat(auto-fill, 20rem)";
		for (const target of TARGETS) {
			const caption = document.querySelector(`figure[data-target="${target}"] figcaption`)!;
			await expect.element(caption.querySelector("output")!).toHaveTextContent("rendered");
			const [label, link, status] = [...caption.children].map((each) =>
				each.getBoundingClientRect(),
			);
			// One line: the three share a top and a height, the line's own.
			expect(link!.top, target).toBeCloseTo(label!.top, 0);
			expect(status!.top, target).toBeCloseTo(label!.top, 0);
			expect(link!.height, target).toBeCloseTo(label!.height, 0);
			expect(status!.height, target).toBeCloseTo(label!.height, 0);
			// The link follows the name, and the status keeps the end.
			expect(link!.left, target).toBeGreaterThan(label!.right);
			expect(status!.left, target).toBeGreaterThan(link!.right);
		}
	});

	for (const scheme of ["light", "dark"] as const) {
		it(`has no axe violations in ${scheme} with an example's links shown`, async () => {
			await commands.ufShellColorScheme(scheme);
			await open("design-system");
			await expect
				.element(page.getByRole("link", { name: "Open Buttons on vue in a new tab" }))
				.toBeVisible();
			await expect.element(document.body).toHaveNoAxeViolations();
		});
	}
});

describe("the keyboard", () => {
	it("focuses the filter on /, and drives the tree with the arrows and Enter", async () => {
		await open("shell-tree");
		const filter = page.getByRole("searchbox", { name: "Filter examples and components" });
		await userEvent.keyboard("/");
		await expect.element(filter).toHaveFocus();
		await userEvent.keyboard("zet");
		// Zeta, and the groups it sits in.
		const shown = [...document.querySelectorAll<HTMLElement>("[role='treeitem']")].filter((each) =>
			each.checkVisibility(),
		);
		expect(shown).toEqual([item("A").element(), item("B").element(), item("Zeta").element()]);
		await expect.element(item("Zeta")).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await expect.element(filter).toHaveValue("");
		await expect.element(item("Plain")).toBeVisible();

		// Down from the filter enters the tree, at its first item.
		await userEvent.keyboard("{ArrowDown}");
		expect(focused()).toBe(item("A").element());
		await userEvent.keyboard("{ArrowDown}");
		expect(focused()).toBe(item("B").element());
		// Right on an open group goes to its first child.
		await userEvent.keyboard("{ArrowRight}");
		expect(focused()).toBe(item("Zeta").element());
		await userEvent.keyboard("{ArrowDown}");
		expect(focused()).toBe(item("Alpha").element());
		await userEvent.keyboard("{Enter}");
		await expect.element(item("Alpha")).toHaveAttribute("aria-selected", "true");
		await expect.element(page.getByRole("heading", { level: 1 })).toHaveTextContent("Alpha");
		expect(location.hash).toBe("#example:examples/Alpha");
		// Left on a child goes to its group, and left again closes it.
		await userEvent.keyboard("{ArrowLeft}");
		expect(focused()).toBe(item("B").element());
		await userEvent.keyboard("{ArrowLeft}");
		await expect.element(item("B")).toHaveAttribute("aria-expanded", "false");
		// A closed group's children are skipped.
		await userEvent.keyboard("{ArrowDown}");
		expect(focused()).toBe(item("Top").element());
		await userEvent.keyboard("{End}");
		expect(focused()).toBe(item("Plain").element());
		await userEvent.keyboard("{Home}");
		expect(focused()).toBe(item("A").element());
		// The tree is one tab stop: the item with focus last.
		const stops = [...tree("Examples").element().querySelectorAll<HTMLElement>("[tabindex='0']")];
		expect(stops).toEqual([item("A").element()]);

		// ? lists the shortcuts, and Escape closes the list.
		await userEvent.keyboard("?");
		const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
		await expect.element(dialog).toBeVisible();
		await userEvent.keyboard("{Escape}");
		expect(document.querySelector("dialog")!.open).toBe(false);
	});
});

describe("the theme", () => {
	it("follows the system's colour scheme", async () => {
		await commands.ufShellColorScheme("dark");
		await open("design-system");
		const toggle = page.getByRole("button", { name: "Dark theme" });
		await expect.element(toggle).toHaveAttribute("aria-pressed", "true");
		expect(getComputedStyle(document.body).backgroundColor).toBe(DARK_BACKGROUND);
		await commands.ufShellColorScheme("light");
		await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
		expect(getComputedStyle(document.body).backgroundColor).toBe(LIGHT_BACKGROUND);
	});

	it("keeps the reader's choice over the system's, across a load", async () => {
		await open("design-system");
		const toggle = page.getByRole("button", { name: "Dark theme" });
		await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
		await userEvent.click(toggle);
		await expect.element(toggle).toHaveAttribute("aria-pressed", "true");
		expect(getComputedStyle(document.body).backgroundColor).toBe(DARK_BACKGROUND);
		expect(localStorage.getItem(THEME_KEY)).toBe("dark");

		await open("design-system");
		expect(document.documentElement.dataset.theme).toBe("dark");
		await expect.element(toggle).toHaveAttribute("aria-pressed", "true");
		expect(getComputedStyle(document.body).backgroundColor).toBe(DARK_BACKGROUND);
		// The system's scheme no longer decides.
		await commands.ufShellColorScheme("dark");
		await commands.ufShellColorScheme("light");
		expect(getComputedStyle(document.body).backgroundColor).toBe(DARK_BACKGROUND);
	});

	for (const scheme of ["light", "dark"] as const) {
		it(`has no axe violations in ${scheme}`, async () => {
			await commands.ufShellColorScheme(scheme);
			await open("design-system");
			// A component, so the controls region holds its form.
			(item("src/Button").element() as HTMLElement).click();
			await expect.element(page.getByRole("group", { name: "variant" })).toBeVisible();
			await expect.element(document.body).toHaveNoAxeViolations();
		});
	}
});

describe("defaults and author groups (ADR-0140)", () => {
	const form = () => page.getByRole("form", { name: "Controls" });
	/** The names a section's or the form's own fields and sections hold, in order. */
	const layout = (root: Element) =>
		[...root.children].map((child) =>
			child.hasAttribute("data-uf-section")
				? [labelOf(child), ...fieldNames(child)]
				: propName(child.querySelector(".uf-name")!),
		);
	const choices = (root: ReturnType<typeof form>, name: string) =>
		root
			.getByRole("group", { name: named(name) })
			.getByRole("radio")
			.elements()
			.map((radio) => [radio.parentElement!.textContent, (radio as HTMLInputElement).checked]);

	it("files a component's controls under its groups, the ungrouped first", async () => {
		await open("panel-groups", undefined, "#component:src/Chip");
		await expect.element(form()).toBeVisible();
		// `tone` and `count` name Appearance, and `on` and `mood` State, in a props type of another
		// file: each group in the order of its first member.
		expect(layout(form().element())).toEqual([
			"label",
			"note",
			"empty",
			["Appearance", "tone", "count"],
			["State", "on", "mood"],
		]);
		await expect.element(form().getByRole("group", { name: "Appearance" })).toBeVisible();
		await expect
			.element(form().getByRole("group", { name: "State" }).getByRole("group", { name: "on" }))
			.toBeVisible();
		// Each control shows its default, and Unset only where it has none.
		expect(choices(form(), "on")).toEqual([
			["true", true],
			["false", false],
		]);
		expect(choices(form(), "tone")).toEqual([
			["loud", false],
			["quiet", true],
		]);
		expect(choices(form(), "mood")).toEqual([
			["Unset", true],
			["happy", false],
			["sad", false],
		]);
		const field = (name: string) => form().getByLabelText(named(name));
		for (const [name, placeholder] of [
			["note", "Hello"],
			["empty", "Unset"],
			["count", "-1"],
		] as const) {
			await expect.element(field(name)).toHaveValue(name === "count" ? null : "");
			await expect.element(field(name)).toHaveAttribute("placeholder", placeholder);
		}
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({ label: "" });
		expect(statusText()).toBe("Nothing changed");

		// The default typed in, or chosen again, changes nothing and sends nothing.
		await userEvent.fill(field("note"), "Hello");
		await userEvent.fill(field("count"), "-1");
		await form().getByRole("radio", { name: "false" }).click();
		await form().getByRole("radio", { name: "true" }).click();
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({ label: "" });
		expect(statusText()).toBe("Nothing changed");
		// Another value is a change, and Reset all brings the defaults back.
		await form().getByRole("radio", { name: "loud" }).click();
		await form().getByRole("radio", { name: "false" }).click();
		await userEvent.fill(field("note"), "Bye");
		await expect
			.poll(() => renders.at(-1)?.props)
			.toStrictEqual({ label: "", note: "Bye", tone: "loud", on: false });
		expect(statusText()).toBe("3 changed");
		await userEvent.click(region().getByRole("button", { name: "Reset all" }));
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({ label: "" });
		expect(statusText()).toBe("Nothing changed");
		expect(choices(form(), "tone")).toEqual([
			["loud", false],
			["quiet", true],
		]);
		await expect.element(field("note")).toHaveValue("");
	});

	it("files an example's controls under the groups inside each component's group", async () => {
		await open("panel-groups");
		const chip = page.getByRole("group", { name: "Chip", exact: true });
		await expect.element(chip).toBeVisible();
		const fields = chip.element().querySelector("form")!;
		// `label` is set by the example.
		expect(layout(fields)).toEqual([
			"note",
			"empty",
			["Appearance", "tone", "count"],
			["State", "on", "mood"],
		]);
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({});
		await chip.getByRole("radio", { name: "happy" }).click();
		await expect
			.poll(() => renders.at(-1)?.props)
			.toStrictEqual({
				ufControl0: undefined,
				ufControl1: undefined,
				ufControl2: undefined,
				ufControl3: undefined,
				ufControl4: undefined,
				ufControl5: "happy",
			});
		await chip.getByRole("radio", { name: "Unset" }).click();
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({});
	});

	it("adds nothing to a panel whose props name no group", async () => {
		for (const fixture of ["example-controls", "panel-controls"] as const) {
			await open(fixture);
			const forms = [...document.querySelectorAll("[data-uf-controls], [data-uf-group] form")];
			const fields = forms.flatMap((each) => [...each.children]);
			// Each form holds its fields alone, as before groups: no section, no heading.
			expect(fields.length, fixture).toBeGreaterThan(0);
			expect(
				fields.every((child) => child.hasAttribute("data-uf-field")),
				fixture,
			).toBe(true);
			expect(document.querySelector("[data-uf-section]"), fixture).toBeNull();
		}
	});

	for (const scheme of ["light", "dark"] as const) {
		it(`has no axe violations in ${scheme} with groups`, async () => {
			await commands.ufShellColorScheme(scheme);
			await open("panel-groups", undefined, "#component:src/Chip");
			await expect.element(form()).toBeVisible();
			await expect.element(document.body).toHaveNoAxeViolations();
		});
	}
});

describe("the controls pane (ADR-0141)", () => {
	const toggle = () => region().getByRole("button", { name: "Controls", exact: true });
	const body = () => document.getElementById("uf-controls-body")!;

	it("collapses to a rail and back from its toggle, on Enter and Space", async () => {
		await open("panel-groups", undefined, "#component:src/Chip");
		await expect.element(toggle()).toHaveAttribute("aria-expanded", "true");
		expect(toggle().element().getAttribute("aria-controls")).toBe(body().id);
		// One Tab from the pane's heading: the toggle is in the Tab order.
		document.getElementById("uf-controls-label")!.focus();
		await userEvent.tab();
		expect(focused()).toBe(toggle().element());

		await userEvent.keyboard("{Enter}");
		await expect.element(toggle()).toHaveAttribute("aria-expanded", "false");
		expect(body().hidden).toBe(true);
		await expect.element(page.getByRole("form", { name: "Controls" })).not.toBeInTheDocument();
		expect(focused()).toBe(toggle().element());
		await expect
			.poll(() => getComputedStyle(document.body).gridTemplateColumns.split(" ").at(-1))
			.toBe("36px");

		await userEvent.keyboard(" ");
		await expect.element(toggle()).toHaveAttribute("aria-expanded", "true");
		expect(body().hidden).toBe(false);
		await expect.element(page.getByRole("form", { name: "Controls" })).toBeVisible();
	});

	it("stays collapsed across a load, and open once expanded again", async () => {
		await open("panel-groups", undefined, "#component:src/Chip");
		await userEvent.click(toggle());
		expect(localStorage.getItem(CONTROLS_KEY)).toBe("collapsed");

		await open("panel-groups", undefined, "#component:src/Chip");
		// Set in the head, before the first paint, so the pane never shows open first.
		expect(document.documentElement.dataset.controls).toBe("collapsed");
		await expect.element(toggle()).toHaveAttribute("aria-expanded", "false");
		expect(body().hidden).toBe(true);

		await userEvent.click(toggle());
		await open("panel-groups", undefined, "#component:src/Chip");
		await expect.element(toggle()).toHaveAttribute("aria-expanded", "true");
		expect(document.documentElement.dataset.controls).toBeUndefined();
	});

	it("puts one changed field back from its own Reset, named for its prop and default", async () => {
		await open("panel-groups", undefined, "#component:src/Chip");
		const form = page.getByRole("form", { name: "Controls" });
		const reset = (name: string) => form.getByRole("button", { name: `Reset ${name}` });
		// Nothing changed: no field offers a Reset.
		await expect.element(reset("tone")).not.toBeInTheDocument();
		await form.getByRole("radio", { name: "loud" }).click();
		await userEvent.fill(form.getByLabelText(named("note")), "Bye");
		await expect.element(reset("tone")).toBeVisible();
		await expect.element(reset("tone")).toHaveAttribute("title", "Reset to quiet");
		await expect.element(reset("empty")).not.toBeInTheDocument();
		await expect
			.poll(() => renders.at(-1)?.props)
			.toStrictEqual({ label: "", note: "Bye", tone: "loud" });

		await userEvent.click(reset("tone"));
		await expect.poll(() => renders.at(-1)?.props).toStrictEqual({ label: "", note: "Bye" });
		await expect.element(form.getByRole("radio", { name: "quiet" })).toBeChecked();
		// The focus goes to the field the button reset, since the button leaves with the change.
		expect(focused()).toBe(form.getByRole("radio", { name: "quiet" }).element());
		expect(statusText()).toBe("1 changed");
		await expect.element(reset("note")).toHaveAttribute("title", "Reset to Hello");

		await userEvent.fill(form.getByLabelText(named("empty")), "x");
		await expect.element(reset("empty")).toHaveAttribute("title", "Reset to Unset");
	});

	for (const scheme of ["light", "dark"] as const) {
		it(`has no axe violations in ${scheme}, collapsed with a change`, async () => {
			await commands.ufShellColorScheme(scheme);
			await open("panel-groups", undefined, "#component:src/Chip");
			await page.getByRole("radio", { name: "loud" }).click();
			await userEvent.click(toggle());
			await expect.element(toggle()).toHaveAttribute("aria-expanded", "false");
			await expect.element(document.body).toHaveNoAxeViolations();
		});
	}
});

describe("a page with references (ADR-0180)", () => {
	const captions = () =>
		[...document.querySelectorAll("figcaption > span")].map((each) => each.textContent);
	const states = () =>
		[...document.querySelectorAll<HTMLElement>("figcaption output")].map(
			(each) => each.dataset.state,
		);
	const box = () => document.querySelector<HTMLElement>("[data-uf-references]")!;
	const links = () =>
		[...document.querySelectorAll<HTMLAnchorElement>("figcaption a")].map((each) =>
			each.hidden ? null : each.getAttribute("href"),
		);
	const buttons = "example:examples/Buttons";
	const card = "example:examples/Card";

	it("shows no message, and no region for one, without a problem", async () => {
		await open("design-system");
		expect(box().hidden).toBe(true);
		expect(box().textContent).toBe("");
	});

	it("tells two frames of a target apart, and which of them lacks the entry", async () => {
		await open("design-system", undefined, `#${card}`, {
			frames: [
				{ target: "react" },
				{ target: "react", label: "react · one", entries: [buttons] },
				{ target: "vue", label: "vue · one", entries: [buttons] },
				{ target: "vue", label: "vue · two" },
			],
		});
		expect(captions()).toEqual(["react", "react · one", "vue · one", "vue · two"]);
		await expect.poll(states).toEqual(["rendered", "absent", "absent", "rendered"]);
		expect(renders.filter(({ entry }) => entry === card)).toHaveLength(2);
		// The absent frame may hold another entry's render, so it isn't shown.
		const frames = [...document.querySelectorAll("iframe")];
		expect(frames.map((each) => getComputedStyle(each).visibility)).toEqual([
			"visible",
			"hidden",
			"hidden",
			"visible",
		]);
		// The embed page opens the first frame of a target that has the example.
		const embed = (id: string, target: string) =>
			`embed.html?${new URLSearchParams({ example: id, target })}`;
		expect(links()).toEqual([
			embed("examples/Card", "react"),
			null,
			null,
			embed("examples/Card", "vue"),
		]);

		(item("Buttons").element() as HTMLElement).click();
		await expect.poll(states).toEqual(["rendered", "rendered", "rendered", "rendered"]);
		const own = `${location.origin}/.output/shell/frame.html`;
		expect(links()).toEqual([
			embed("examples/Buttons", "react"),
			`${own}?target=react&example=examples%2FButtons`,
			embed("examples/Buttons", "vue"),
			`${own}?target=vue&example=examples%2FButtons`,
		]);

		// One at a time, by caption.
		(page.getByRole("radio", { name: "vue · two" }).element() as HTMLElement).click();
		const shown = [...document.querySelectorAll<HTMLElement>("figure")].map((each) => !each.hidden);
		expect(shown).toEqual([false, false, false, true]);
	});

	/** Answers each reference's index when the test says so, in place of the network. */
	function hosts() {
		const waiting = new Map<string, (response: Response) => void>();
		vi.stubGlobal("fetch", (input: string) => {
			const { promise, resolve } = Promise.withResolvers<Response>();
			waiting.set(new URL(".", input).href, resolve);
			return promise;
		});
		return {
			answer(url: string, body: unknown, status = 200) {
				const response = new Response(JSON.stringify(body), { status });
				Object.defineProperty(response, "url", { value: `${url}preview.json` });
				waiting.get(url)!(response);
			},
		};
	}
	afterEach(() => vi.unstubAllGlobals());

	const one = { name: "one", url: `${location.origin}/.output/shell/one/` };
	const two = { name: "two", url: `${location.origin}/.output/shell/two/` };
	const entry = (id: string, title: string, controls: Array<unknown> = []) => ({
		key: `example:${id}`,
		id,
		category: ["Examples"],
		title,
		controls,
	});
	const index = (target: string, examples: Array<unknown>) => ({
		version: 1,
		shells: [],
		unlisted: "examples",
		targets: [{ target, frame: "react/frame.html" }],
		examples,
		components: [],
	});
	const loading = () => document.querySelector<HTMLElement>("[data-uf-loading]")!;

	it("names each reference that fails, as text", async () => {
		const host = hosts();
		const odd = { name: "<b>one</b>", url: one.url };
		await open("design-system", ["react"], "", { references: [odd, two] });
		host.answer(two.url, {}, 503);
		host.answer(one.url, {}, 404);
		await expect.poll(() => box().children.length).toBe(2);
		expect([...box().children].map((each) => each.textContent)).toEqual([
			`The reference "<b>one</b>" at ${one.url} has no valid preview.json: build that preview again with a version of Unframework that publishes one.`,
			`The reference "two" at ${two.url} answered 503: load this page again once it's up.`,
		]);
		expect(loading().hidden).toBe(true);
	});

	for (const scheme of ["light", "dark"] as const) {
		it(`has no axe violations in ${scheme} while it loads, and with a failure`, async () => {
			const host = hosts();
			await commands.ufShellColorScheme(scheme);
			await open("design-system", [], "#example:late", { references: [one, two] });
			expect(loading().textContent).toBe("Loading one, two…");
			expect(document.querySelector("h1")!.textContent).toBe("Loading the references…");
			await expect.element(document.body).toHaveNoAxeViolations();
			host.answer(one.url, {}, 503);
			await expect.poll(() => box().hidden).toBe(false);
			await expect.element(document.body).toHaveNoAxeViolations();
		});
	}

	it("waits for the entry its URL names, and lets a click win meanwhile", async () => {
		const host = hosts();
		const selected = () =>
			document.querySelector<HTMLElement>("[aria-selected='true']")?.dataset.entry;
		await open("design-system", ["react"], "#example:late", { references: [one] });
		expect(selected()).toBeUndefined();
		host.answer(one.url, index("vue", [entry("late", "Late")]));
		await expect.poll(selected).toBe("example:late");

		await open("design-system", ["react"], "#example:late", { references: [one] });
		(item("Card").element() as HTMLElement).click();
		host.answer(one.url, index("vue", [entry("late", "Late")]));
		await expect.element(item("Late")).toBeVisible();
		expect(selected()).toBe(card);

		// One that never comes gives way to the first entry.
		await open("design-system", ["react"], "#example:never", { references: [one] });
		host.answer(one.url, {}, 404);
		await expect.poll(selected).toBe(buttons);
	});

	it("leaves the frames, the focus, the filter and a changed field as they were", async () => {
		const host = hosts();
		await open("example-controls", ["react"], "", { references: [one, two] });
		await expect.poll(states).toEqual(["rendered"]);
		const frame = document.querySelector("iframe")!;
		const loads = vi.fn<() => void>();
		frame.addEventListener("load", loads);
		const field = document.querySelector<HTMLInputElement>("[data-uf-example-controls] input")!;
		field.click();
		const values = fieldValues();
		const group_ = item("Examples").element() as HTMLElement;
		group_.click();
		expect(group_.getAttribute("aria-expanded")).toBe("false");
		const heading = document.querySelector("h1")!.textContent;
		const before = renders.length;

		// The second arrives first, and the first then goes between the two.
		host.answer(two.url, index("vue", [entry("aaa", "AAA")]));
		await expect.poll(captions).toEqual(["react", "vue"]);
		host.answer(one.url, index("svelte", [entry("aab", "AAB")]));
		await expect.poll(captions).toEqual(["react", "svelte", "vue"]);
		expect(names(group(tree("Examples").element(), "Examples")).slice(0, 2)).toEqual([
			"AAA",
			"AAB",
		]);
		expect(document.querySelector("iframe")).toBe(frame);
		expect(loads).not.toHaveBeenCalled();
		expect(renders).toHaveLength(before);
		expect(focused()).toBe(group_);
		expect(group_.getAttribute("aria-expanded")).toBe("false");
		expect(document.querySelector("h1")!.textContent).toBe(heading);
		expect(fieldValues()).toEqual(values);
		expect(states()).toEqual(["rendered", "absent", "absent"]);

		const filter = document.querySelector<HTMLInputElement>("#uf-filter")!;
		expect(filter.value).toBe("");
	});

	it("takes the title and the controls of an earlier source that arrives late, but for one in use", async () => {
		const controls = (options: Array<string>) => [
			{
				component: "src/Tag",
				name: "Tag",
				controls: [
					{
						name: "tone",
						optional: true,
						kind: "select",
						options,
						initial: options[0],
						key: "ufControl0",
					},
				],
				setByExample: [],
				uncontrolled: [],
			},
		];
		const host = hosts();
		const heading = () => document.querySelector("h1")!.textContent;
		const options = () =>
			[...document.querySelectorAll("[data-uf-example-controls] input")].map(
				(each) => (each as HTMLInputElement).value,
			);
		const arrive = async (use: boolean) => {
			await open("design-system", [], "#example:late", { references: [one, two] });
			host.answer(two.url, index("vue", [entry("late", "Second", controls(["b", "bb"]))]));
			await expect.poll(heading).toBe("Second");
			const before = options();
			if (use) {
				document.querySelectorAll<HTMLInputElement>("[data-uf-example-controls] input")[1]!.click();
			}
			host.answer(one.url, index("react", [entry("late", "First", controls(["a", "aa"]))]));
			await expect.poll(heading).toBe("First");
			await expect.element(item("First")).toBeVisible();
			return before;
		};
		await expect(arrive(false)).resolves.not.toEqual([]);
		expect(options().join()).toContain("aa");
		const kept = await arrive(true);
		expect(options()).toEqual(kept);
		expect(document.querySelectorAll("[data-entry='example:late']")).toHaveLength(1);
	});

	it("filters what arrives, and shows two previews of a target apart", async () => {
		const host = hosts();
		await open("design-system", ["react"], "", { references: [one] });
		const filter = document.querySelector<HTMLInputElement>("#uf-filter")!;
		await userEvent.type(filter, "late");
		host.answer(one.url, index("react", [entry("late", "Late"), entry("other", "Other")]));
		await expect.element(item("Late")).toBeVisible();
		expect(filter.value).toBe("late");
		expect(focused()).toBe(filter);
		expect(document.querySelector<HTMLElement>("[data-entry='example:other']")!.hidden).toBe(true);
		expect(captions()).toEqual(["react", "react · one"]);
		await expect.element(page.getByRole("radio", { name: "react · one" })).toBeInTheDocument();
	});

	it("names a reference whose frame stays silent, until it says it is ready", async () => {
		const host = hosts();
		await open("design-system", ["react"], "", { references: [one] });
		vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
		try {
			// Nothing serves this frame's path, so it says nothing.
			host.answer(one.url, index("vue", [entry("examples/Buttons", "Buttons")]));
			await vi.waitFor(() => expect(captions()).toEqual(["react", "vue"]));
			// Waiting moved the clock a little.
			vi.advanceTimersByTime(29_000);
			expect(box().hidden).toBe(true);
			vi.advanceTimersByTime(1000);
			expect(box().textContent).toBe(
				`The reference "one" at ${one.url} isn't answering, so nothing shows for vue.`,
			);
			expect(states()[1]).toBe("failed");
			const vue = document.querySelector<HTMLIFrameElement>("figure[data-target='vue'] iframe")!;
			vue.src = `/.output/shell/frame.html?shell=${encodeURIComponent(location.origin)}`;
			await vi.waitFor(() => expect(box().hidden).toBe(true));
			await vi.waitFor(() => expect(states()).toEqual(["rendered", "rendered"]));
		} finally {
			vi.useRealTimers();
		}
	});
});
