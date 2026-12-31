// What the harness evens out between the engines' input and captures (ADR-0191), on the stub
// target, whose suite runs in Chromium alone: each test stages what the other engine does, and the
// nightly proves the fix in that engine.
import { expect, inject, it as vitestIt } from "vitest";
import { commands } from "vitest/browser";

import "../../../../../src/setup.ts";
import { moveFocusByKey } from "../../../../../src/browser/user.ts";
import { captureVisual, settlePaint } from "../../../../../src/browser/visual.ts";
import { describeTargets, it, mount } from "../../../../../src/index.ts";
import type { CaptureRequest } from "../../../../../src/visual-types.ts";
import type { StubComponent } from "../../../dom-target.ts";
import "../../../dom-target.ts";

const compositions = ["compositionstart", "compositionupdate", "compositionend"];

/** A field that lists the compositions it sees, and composes on each input, as Firefox's fill does. */
function composing(seen: Array<string>): StubComponent {
	return {
		html: '<label>Name <input type="text"></label>',
		setup(container, _emit, signal) {
			const field = container.querySelector("input")!;
			for (const type of compositions) {
				field.addEventListener(type, () => seen.push(type), { signal });
			}
			field.addEventListener(
				"input",
				() => {
					for (const type of compositions) {
						field.dispatchEvent(new CompositionEvent(type, { bubbles: true }));
					}
				},
				{ signal },
			);
		},
	};
}

describeTargets("stub/engine-input", () => {
	it("shows a component no composition while a field is filled or cleared, and each one after", async () => {
		const seen: Array<string> = [];
		const view = await mount(composing(seen));
		const field = view.getByRole("textbox");
		await view.user.fill(field, "Ada");
		await view.user.clear(field);
		expect(seen).toEqual([]);
		await view.user.type(field, "b");
		await view.expectParity("typed");
		expect(seen).toEqual(compositions);
	});

	it("moves onto an option of a list, scrolled out of view too, and refuses a disabled one", async () => {
		const view = await mount({
			html: `<label>Size <select multiple size="3" style="padding: 5px; border: 3px solid">${["a", "b", "c", "d", "e", "f"].map((name) => `<option${name === "b" ? " disabled" : ""}>${name}</option>`).join("")}</select></label>`,
		});
		const list = view.getByRole("listbox").element() as HTMLSelectElement;
		await view.user.click(view.getByRole("option", { name: "a" }));
		expect(list.value).toBe("a");
		await view.user.click(view.getByRole("option", { name: "f" }));
		expect([...list.selectedOptions].map((option) => option.value)).toEqual(["f"]);
		await view.expectParity("chosen");
		await expect(view.user.click(view.getByRole("option", { name: "b" }))).rejects.toThrow(
			"is disabled",
		);
	});
});

vitestIt("moves the focus by a real Tab key, and leaves nothing behind", async () => {
	const before = document.body.childElementCount;
	const keys: Array<string> = [];
	const focused: Array<string> = [];
	const controller = new AbortController();
	const { signal } = controller;
	document.addEventListener("keydown", (event) => keys.push(`${event.key} ${event.isTrusted}`), {
		signal,
	});
	document.addEventListener(
		"focusin",
		(event) => focused.push((event.target as Element).localName),
		{ signal },
	);
	await moveFocusByKey();
	controller.abort();
	expect(keys).toEqual(["Tab true"]);
	expect(focused).toEqual(["button", "button"]);
	expect(document.body.childElementCount).toBe(before);
});

vitestIt("gives a focus a script sets its ring, whatever an earlier test clicked", async () => {
	const button = document.createElement("button");
	button.textContent = "Clicked";
	const range = document.createElement("input");
	range.type = "range";
	document.body.append(button, range);
	const press = { kind: "press", clickCount: 1 } as const;
	const locator = { selector: "button", locator: "button" };
	await commands.ufInput({ kind: "move", locator, check: "click" });
	await commands.ufInput(press);
	await commands.ufInput({ ...press, kind: "release" });
	button.blur();
	await moveFocusByKey();
	range.focus();
	const ringed = range.matches(":focus-visible");
	button.remove();
	range.remove();
	expect(ringed).toBe(true);
});

/** A page wider than its frame, which something scrolls back a frame after the harness does. */
async function onWidePage(run: () => Promise<void>): Promise<void> {
	const wide = document.createElement("div");
	wide.style.cssText = "width: 3000px; height: 10px";
	document.body.append(wide);
	window.scrollTo(400, 0);
	try {
		await run();
	} finally {
		wide.remove();
		window.scrollTo(0, 0);
	}
}

vitestIt("holds the page at its origin, though it scrolls again a frame later", async () => {
	await onWidePage(async () => {
		let scrolls = 0;
		const back = () => {
			if (window.scrollX === 0 && scrolls === 0) {
				scrolls += 1;
				requestAnimationFrame(() => window.scrollTo(400, 0));
			}
		};
		window.addEventListener("scroll", back);
		const style = document.documentElement.getAttribute("style");
		const pointer = await settlePaint();
		window.removeEventListener("scroll", back);
		expect(scrolls).toBe(1);
		expect(window.scrollX).toBe(0);
		expect(pointer).toMatch(
			/^The pointer was at \d+, \d+, over <body> .*, and the page hovered <body> /,
		);
		expect(document.documentElement.getAttribute("style")).toBe(style);
	});
});

vitestIt(
	"repaints the whole page, and waits while the page hovers what the mouse left",
	async () => {
		const root = document.documentElement;
		const before = root.getAttribute("style");
		const styles: Array<string | null> = [];
		const observer = new MutationObserver(() => styles.push(root.getAttribute("style")));
		observer.observe(root, { attributeFilter: ["style"] });
		// Something else lies under the pointer for the first looks, as when an element has moved from
		// under it and the engine hasn't looked again.
		const elementFromPoint = document.elementFromPoint.bind(document);
		const elsewhere = document.createElement("i");
		const staleLooks = 8;
		let looks = 0;
		document.elementFromPoint = (x, y) => {
			looks += 1;
			return looks <= staleLooks ? elsewhere : elementFromPoint(x, y);
		};
		try {
			const pointer = await settlePaint();
			expect(looks).toBeGreaterThan(staleLooks);
			expect(pointer).toContain("over <body>");
		} finally {
			Reflect.deleteProperty(document, "elementFromPoint");
			observer.disconnect();
		}
		expect(styles.at(0)).toContain("opacity: 0.999 !important");
		expect(root.getAttribute("style")).toBe(before);
	},
);

vitestIt(
	"captures at the origin outside Chromium alone, and puts the scroll back",
	async ({ task }) => {
		const chromium = inject("ufHarness").browser === "chromium";
		await onWidePage(async () => {
			const container = document.createElement("div");
			document.body.append(container);
			let at: number | undefined;
			let request: CaptureRequest | undefined;
			await captureVisual(
				task,
				{
					case: "stub/engine-input",
					name: "wide",
					container,
					locator: { serialize: () => ({ selector: "div", locator: "div" }) } as never,
				},
				async (sent) => {
					at = window.scrollX;
					request = sent;
					return {
						pass: true,
						outcome: "matched",
						message: "",
						attachments: [],
						mode: "",
						role: "follower",
					};
				},
			);
			container.remove();
			expect(at).toBe(chromium ? 400 : 0);
			expect(request?.pointer === undefined).toBe(chromium);
			expect(window.scrollX).toBe(400);
		});
	},
);
