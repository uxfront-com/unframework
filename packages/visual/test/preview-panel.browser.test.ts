// A control's field from a prop's API (ADR-0140): its default shown as a value or a placeholder,
// Unset only where the preview reads none, and the props it sends, through the panel's own kit.
import type { ApiMember } from "@unframework.dev/ir";
import { describe, expect, it } from "vitest";

import { controlOf, startingAt } from "../src/preview/controls.ts";
import type { PropControl } from "../src/preview/controls.ts";
import { controlKit } from "../src/preview/panel.ts";

const kit = controlKit();

/** A form with the field of each member, its status line, and the props it sends now. */
function panel(...members: Array<ApiMember>) {
	const controls = members.map((member): PropControl => {
		const control = controlOf(member);
		if (typeof control === "string") {
			throw new TypeError(`${member.name} has no control: ${control}.`);
		}
		return control;
	});
	const form = document.createElement("form");
	form.append(...controls.map((control) => kit.controlField(control, control.name, control.name)));
	const heading = document.createElement("h2");
	heading.tabIndex = -1;
	const line = kit.statusLine(() => form, heading);
	document.body.replaceChildren(heading, line, form);
	form.addEventListener("input", () => kit.refresh(form, line));
	kit.refresh(form, line);
	return {
		form,
		props: () => kit.componentProps(controls, (name) => kit.field(form, name)),
		status: () => line.querySelector("[role='status']")!.textContent,
		resetAll: () => line.querySelector("button")!.click(),
		choices: (name: string) =>
			[...form.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${name}"]`)].map(
				(radio) => [radio.parentElement!.textContent, radio.checked],
			),
		choose: (name: string, value: string) => {
			form.querySelector<HTMLInputElement>(`[name="${name}"][value="${value}"]`)!.click();
		},
	};
}

const member = (name: string, type: string, extra: Partial<ApiMember> = {}): ApiMember => ({
	name,
	optional: true,
	type,
	...extra,
});

describe("a control's default", () => {
	it("shows a boolean's or a union's default selected, with no Unset", () => {
		const { choices, form } = panel(
			member("on", "boolean", { default: "true" }),
			member("tone", '"loud" | "quiet"', { default: '"quiet"' }),
			member("size", '"xs" | "sm" | "md" | "lg" | "xl"', { default: '"md"' }),
		);
		expect(choices("on")).toEqual([
			["true", true],
			["false", false],
		]);
		expect(choices("tone")).toEqual([
			["loud", false],
			["quiet", true],
		]);
		const select = form.querySelector("select")!;
		expect([...select.options].map((option) => option.text)).toEqual([
			"xs",
			"sm",
			"md",
			"lg",
			"xl",
		]);
		expect(select.value).toBe("md");
		expect(form.textContent).not.toContain("Unset");
	});

	it("gives Unset, checked, to a choice with no default or one it can't read", () => {
		const { choices, form } = panel(
			member("on", "boolean"),
			member("tone", '"loud" | "quiet"', { default: '"other"' }),
			member("size", '"xs" | "sm" | "md" | "lg" | "xl"', { default: "`md`" }),
		);
		expect(choices("on")).toEqual([
			["Unset", true],
			["true", false],
			["false", false],
		]);
		expect(choices("tone")[0]).toEqual(["Unset", true]);
		const select = form.querySelector("select")!;
		expect(select.options[0]!.text).toBe("Unset");
		expect(select.value).toBe("");
	});

	it("shows a text or number field's default as its placeholder, and Unset without one", () => {
		const { form, props } = panel(
			member("label", "string", { default: '"Hello"' }),
			member("note", "string"),
			member("empty", "string", { default: '""' }),
			member("tag", "string", { default: "`x`" }),
			member("count", "number", { default: "-1" }),
		);
		const placeholders = [...form.querySelectorAll("input")].map((input) => [
			input.name,
			input.value,
			input.placeholder,
		]);
		expect(placeholders).toEqual([
			["label", "", "Hello"],
			["note", "", "Unset"],
			["empty", "", "Unset"],
			["tag", "", "Unset"],
			["count", "", "-1"],
		]);
		// Left empty, each sends nothing, so the component's default applies.
		expect(props()).toEqual({});
	});
});

describe("what a control sends", () => {
	it("counts a change only from the default, and Reset puts the default back", () => {
		const { choose, form, props, resetAll, status } = panel(
			member("on", "boolean", { default: "true" }),
			member("label", "string", { default: '"Hello"' }),
			member("count", "number", { default: "-1" }),
		);
		const type = (name: string, value: string) => {
			const input = form.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
			input.value = value;
			input.dispatchEvent(new Event("input", { bubbles: true }));
		};
		expect(status()).toBe("Nothing changed");
		// The default typed in, or chosen again, is no change.
		type("label", "Hello");
		type("count", "-1");
		choose("on", "false");
		choose("on", "true");
		expect(props()).toEqual({});
		expect(status()).toBe("Nothing changed");
		type("label", "Bye");
		type("count", "3");
		choose("on", "false");
		expect(props()).toEqual({ label: "Bye", count: 3, on: false });
		expect(status()).toBe("3 changed");
		expect(form.querySelectorAll("[data-changed]")).toHaveLength(3);
		resetAll();
		expect(props()).toEqual({});
		expect(status()).toBe("Nothing changed");
		expect(form.querySelector<HTMLInputElement>('[name="on"][value="true"]')!.checked).toBe(true);
	});

	it("reads Unset on a held prop, whose value the component's own expression decides", () => {
		// As Accent's `tone` passes Base's on (`root-component-own-values`): held, with no default.
		const { choices, choose, form, props, resetAll, status } = panel(
			member("tone", "Tone", {
				references: ["Tone"],
				literals: ['"plain"', '"loud"', '"soft"'],
				held: true,
			}),
		);
		expect(choices("tone")).toEqual([
			["Unset", true],
			["plain", false],
			["loud", false],
			["soft", false],
		]);
		expect(props()).toEqual({});
		choose("tone", "plain");
		expect(props()).toEqual({ tone: "plain" });
		expect(status()).toBe("1 changed");
		expect(form.querySelector("[data-changed]")).not.toBeNull();
		resetAll();
		expect(choices("tone")[0]).toEqual(["Unset", true]);
		expect(props()).toEqual({});
		expect(status()).toBe("Nothing changed");
	});
});

describe("a control an example starts at its own value (ADR-0186)", () => {
	/** A member's control as the catalogue gives it to an example whose `@controls` names it. */
	const started = (key: string, value: string, of: ApiMember) => {
		const control = controlOf(of);
		if (typeof control === "string") {
			throw new TypeError(`${of.name} has no control: ${control}.`);
		}
		return { ...startingAt({ ...control, optional: true }, value)!, key };
	};

	it("opens on that value, sends nothing there, sends a pick and resets to the value", () => {
		const controls = [
			// The component's default is `info`, and `label` is required: the example's values win.
			started(
				"ufControl0",
				'"warn"',
				member("tone", '"info" | "warn" | "error"', { default: '"info"' }),
			),
			started("ufControl1", '"first"', member("label", "string", { optional: false })),
			{ ...(controlOf(member("on", "boolean")) as PropControl), key: "ufControl2" },
		];
		const form = document.createElement("form");
		form.append(...controls.map((control) => kit.controlField(control, control.key, control.key)));
		const heading = document.createElement("h2");
		heading.tabIndex = -1;
		const line = kit.statusLine(() => form, heading);
		document.body.replaceChildren(heading, line, form);
		form.addEventListener("input", () => kit.refresh(form, line));
		kit.refresh(form, line);
		const props = () => kit.exampleProps(controls, (key) => kit.field(form, key));
		const status = () => line.querySelector("[role='status']")!.textContent;
		const tone = (value: string) =>
			form.querySelector<HTMLInputElement>(`[name="ufControl0"][value="${value}"]`)!;
		const label = form.querySelector<HTMLInputElement>('input[name="ufControl1"]')!;

		// No Unset: the control has a value to start at, and shows it.
		expect(
			[...form.querySelectorAll<HTMLInputElement>('[name="ufControl0"]')].map((radio) => [
				radio.value,
				radio.checked,
			]),
		).toEqual([
			["info", false],
			["warn", true],
			["error", false],
		]);
		expect([label.value, label.placeholder]).toEqual(["", "first"]);
		expect(props()).toEqual({});
		expect(status()).toBe("Nothing changed");

		// A pick goes with every key, the others `undefined`, so each instance's own value holds.
		tone("error").click();
		expect(props()).toEqual({ ufControl0: "error", ufControl1: undefined, ufControl2: undefined });
		expect(status()).toBe("1 changed");
		// The component's default is a change here, and the example's value is none.
		tone("info").click();
		expect(props()).toEqual({ ufControl0: "info", ufControl1: undefined, ufControl2: undefined });
		tone("warn").click();
		expect(props()).toEqual({});
		expect(status()).toBe("Nothing changed");

		tone("error").click();
		line.querySelector("button")!.click();
		expect(tone("warn").checked).toBe(true);
		expect(props()).toEqual({});
		expect(status()).toBe("Nothing changed");
	});
});
