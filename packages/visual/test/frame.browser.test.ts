// The standalone frame's options in Chromium (ADR-0116), with a mount that records what it is
// given in place of a target's: the colour mode set before the first mount, the controls panel
// and the renders its fields ask for, a failed render shown in the example's area alone, the
// theme message taken from the parent window only, and a value the frame does not take.
import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { startFrame } from "../src/preview/frame.ts";
import type { ExampleControlGroup } from "../src/preview/instrument.ts";
import {
	EMBED_MESSAGE,
	PREVIEW_MESSAGE,
	SHELLS_ELEMENT_ID,
	STATIC_RENDER_MESSAGE,
} from "../src/preview/protocol.ts";
import type { FrameOptions } from "../src/preview/protocol.ts";

const PAGE = location.pathname + location.search;
const GROUPS: Array<ExampleControlGroup> = [
	{
		component: "src/Button",
		name: "Button",
		controls: [
			{
				name: "variant",
				optional: true,
				kind: "select",
				options: ["primary", "secondary"],
				initial: "primary",
				key: "ufControl0",
			},
		],
		setByExample: ["size"],
		uncontrolled: [{ name: "icon", type: "Element", reason: "its type is not one" }],
	},
];

/** Many controls, more than a short frame's pane shows at once. */
const MANY: Array<ExampleControlGroup> = [
	{
		component: "src/Button",
		name: "Button",
		controls: Array.from({ length: 14 }, (_, index) => ({
			name: `prop${index}`,
			optional: true,
			kind: "select" as const,
			options: ["primary", "secondary"],
			initial: "primary",
			key: `ufControl${index}`,
		})),
		setByExample: [],
		uncontrolled: [],
	},
];

/** A fresh frame page at `?<query>`, as `framePage` writes it, its `html` and `body` filling it. */
function framePage(query: string): void {
	history.replaceState(null, "", `${location.pathname}?${query}`);
	const html = document.documentElement;
	delete html.dataset.theme;
	html.style.removeProperty("color-scheme");
	// The frame page's own style, as the target's server writes it.
	if (!document.querySelector("style[data-frame-page]")) {
		const style = document.createElement("style");
		style.dataset.framePage = "";
		style.textContent = "html, body { margin: 0; height: 100%; }";
		document.head.append(style);
	}
	for (const name of ["ufEmbed", "ufSide", "ufCollapsed"]) {
		delete document.body.dataset[name];
	}
	document.body.style.removeProperty("--uf-pane-height");
	const root = document.createElement("div");
	root.dataset.ufPreviewRoot = "";
	document.body.replaceChildren(root);
}

/** What each call of the mount and of its rerender saw. */
interface Calls {
	mounts: Array<{ theme: string | undefined; scheme: string; panel: boolean; props: unknown }>;
	rerenders: Array<unknown>;
}

function frameOptions(
	calls: Calls,
	fail?: (props: unknown) => boolean,
	groups = GROUPS,
	example = "<button>Save</button>",
): FrameOptions {
	return {
		target: "vue",
		serverRender: false,
		entries: { "example:examples/Buttons": () => Promise.resolve({ default: {} }) },
		controls: { "example:examples/Buttons": groups },
		mount: (_component, container, options) => {
			calls.mounts.push({
				theme: document.documentElement.dataset.theme,
				scheme: getComputedStyle(document.documentElement).colorScheme,
				panel: document.querySelector("uf-embed-controls") !== null,
				props: options.props,
			});
			container.innerHTML = example;
			return Promise.resolve({
				rerender: (props) => {
					calls.rerenders.push(props);
					if (fail?.(props)) {
						return Promise.reject(new Error(STATIC_RENDER_MESSAGE));
					}
					container.innerHTML = `<button>${JSON.stringify(props)}</button>`;
					return Promise.resolve();
				},
				unmount: () => Promise.resolve(),
			});
		},
	};
}

/** The transport a static frame passes its mount, whose options are untyped (ADR-0111). */
const isRenderCommand = (
	value: unknown,
): value is (request: { id: string; props: unknown }) => Promise<{ html: string }> =>
	typeof value === "function";

const shadow = () => document.querySelector("uf-embed-controls")!.shadowRoot!;
const area = () => document.querySelector<HTMLElement>("[data-uf-embed-example]")!;

afterEach(async () => {
	history.replaceState(null, "", PAGE);
	document.body.replaceChildren();
	document.body.removeAttribute("style");
	document.querySelector("style[data-frame-page]")?.remove();
	for (const name of ["ufEmbed", "ufSide", "ufCollapsed"]) {
		delete document.body.dataset[name];
	}
	delete document.documentElement.dataset.theme;
	document.documentElement.removeAttribute("style");
	localStorage.removeItem(SHELL_CONTROLS_KEY);
	await page.viewport(1280, 800);
});

/** Where the shell keeps its pane's state, which no embed reads. */
const SHELL_CONTROLS_KEY = "unframework-preview-controls";
/** The width under which a side pane stacks below the example (ADR-0141). */
const STACKING_WIDTH = 640;
/** The most a side pane adds to the height an embed reports (ADR-0141). */
const PANE_REPORT_LIMIT = 420;

const host = () => document.querySelector<HTMLElement>("uf-embed-controls")!;
const box = (element: Element) => element.getBoundingClientRect();
const toggle = () => shadow().querySelector<HTMLButtonElement>(".uf-toggle")!;
const paneBody = () => shadow().querySelector<HTMLElement>(".uf-body")!;

describe("startFrame, standalone with an embed's options", () => {
	// First: the tests share one document, and a theme listener an earlier test added stays.
	it("takes no theme message without `theme` in its URL, and draws nothing extra", async () => {
		framePage("example=examples/Buttons");
		const calls: Calls = { mounts: [], rerenders: [] };
		startFrame(frameOptions(calls));
		await vi.waitFor(() => expect(calls.mounts).toHaveLength(1));
		window.dispatchEvent(
			new MessageEvent("message", {
				data: { type: EMBED_MESSAGE, kind: "theme", theme: "dark" },
				source: window.parent,
			}),
		);
		expect(document.documentElement.dataset.theme).toBeUndefined();
		expect(document.body.dataset.ufEmbed).toBeUndefined();
		expect(document.querySelector("uf-embed-controls, [data-uf-embed-example]")).toBeNull();
		const styles = [...document.querySelectorAll("style")].map((each) => each.textContent);
		expect(styles.filter((each) => each.includes("data-uf-embed"))).toEqual([]);
	});

	it("sets the colour mode, and draws the panel, before the first mount", async () => {
		framePage("example=examples/Buttons&theme=dark&controls=true");
		const calls: Calls = { mounts: [], rerenders: [] };
		startFrame(frameOptions(calls));
		await vi.waitFor(() => expect(calls.mounts).toHaveLength(1));
		expect(calls.mounts[0]).toEqual({ theme: "dark", scheme: "dark", panel: true, props: {} });
		expect(document.querySelector("uf-embed-controls")!.getAttribute("data-theme")).toBe("dark");
	});

	it("renders the example again on each change, and shows a failure in its area alone", async () => {
		framePage("example=examples/Buttons&controls=true");
		const calls: Calls = { mounts: [], rerenders: [] };
		startFrame(frameOptions(calls, (props) => JSON.stringify(props).includes("secondary")));
		await vi.waitFor(() => expect(calls.mounts).toHaveLength(1));
		// The shell's groups, fields and lists.
		expect(shadow().querySelector("h2")!.textContent).toBe("Controls");
		expect(shadow().querySelector("[data-uf-group]")!.getAttribute("aria-labelledby")).toBe(
			"uf-controls-0",
		);
		const name = (each: Element) =>
			each.classList.contains("uf-name")
				? [...each.childNodes]
						.filter((node) => !(node instanceof Element && node.matches(".visually-hidden")))
						.map((node) => node.textContent)
						.join("")
				: each.textContent;
		expect(
			[...shadow().querySelectorAll(".uf-title, .uf-name, h3, li")].map((each) => name(each)),
		).toEqual([
			"Button",
			"variant",
			"Set by the example",
			"size",
			"Not controllable",
			"icon: its type is not one, Element",
		]);
		// `variant`, with no default, is a row of segments, Unset first and checked (ADR-0140).
		const variant = shadow().querySelector("fieldset")!;
		const radios = [...variant.querySelectorAll<HTMLInputElement>("input[type='radio']")];
		expect(radios.map((radio) => radio.parentElement!.textContent)).toEqual([
			"Unset",
			"primary",
			"secondary",
		]);
		expect(radios[0]!.checked).toBe(true);
		const status = () => shadow().querySelector("[role='status']")!;
		expect(status().textContent).toBe("Nothing changed");
		const choose = (value: string) => radios.find((radio) => radio.value === value)!.click();

		choose("primary");
		await vi.waitFor(() => expect(calls.rerenders).toEqual([{ ufControl0: "primary" }]));
		expect(area().textContent).toBe('{"ufControl0":"primary"}');
		expect(status().textContent).toBe("1 changed");
		expect(variant.hasAttribute("data-changed")).toBe(true);
		expect(variant.querySelector("legend")!.textContent).toBe("variant (changed)");

		choose("secondary");
		await vi.waitFor(() => expect(area().dataset.failed).toBe(""));
		expect(area().querySelector("[data-uf-embed-failure]")!.textContent).toBe(
			STATIC_RENDER_MESSAGE,
		);
		expect(getComputedStyle(area().querySelector("[data-uf-preview-root]")!).display).toBe("none");
		expect(document.querySelector("uf-embed-controls")).not.toBeNull();

		// Unset sends no props, and the example comes back.
		choose("");
		await vi.waitFor(() => expect(area().dataset.failed).toBeUndefined());
		expect(calls.rerenders.at(-1)).toEqual({});
		expect(area().querySelector("[data-uf-embed-failure]")).toBeNull();
		expect(area().querySelector("[data-uf-preview-root]")!.textContent).toBe("{}");
		expect(status().textContent).toBe("Nothing changed");

		// Reset all, beside the count, renders the example as written again.
		choose("primary");
		await vi.waitFor(() => expect(calls.rerenders.at(-1)).toEqual({ ufControl0: "primary" }));
		const resetAll = [...shadow().querySelectorAll("button")].find(
			(each) => each.textContent === "Reset all",
		)!;
		expect(resetAll.type).toBe("button");
		expect(resetAll.checkVisibility()).toBe(true);
		resetAll.click();
		await vi.waitFor(() => expect(calls.rerenders.at(-1)).toEqual({}));
		expect(radios[0]!.checked).toBe(true);
		expect(status().textContent).toBe("Nothing changed");
		expect(resetAll.checkVisibility()).toBe(false);
		expect(shadow().activeElement).toBe(shadow().querySelector("h2"));

		// A field's Enter submits its form, which must not load the page again.
		const submitted = new SubmitEvent("submit", { bubbles: true, cancelable: true });
		shadow().querySelector("form")!.dispatchEvent(submitted);
		expect(submitted.defaultPrevented).toBe(true);
	});

	it("renders a control the example starts with the pick, and with the example's own value once reset (ADR-0186)", async () => {
		framePage("example=examples/Buttons&controls=true");
		const calls: Calls = { mounts: [], rerenders: [] };
		// `variant` as the catalogue gives it where `@controls` names it: it starts at the example's
		// `secondary`, and the example reads it before its own value, as the rewrite binds it.
		const started: Array<ExampleControlGroup> = [
			{
				component: "src/Button",
				name: "Button",
				controls: [
					{
						name: "variant",
						optional: true,
						kind: "select",
						options: ["primary", "secondary"],
						initial: "secondary",
						default: "secondary",
						key: "ufControl0",
					},
				],
				setByExample: [],
				uncontrolled: [],
			},
		];
		const render = (props: unknown) =>
			`<button data-variant="${(props as { ufControl0?: string }).ufControl0 ?? "secondary"}">Cancel</button>`;
		startFrame({
			...frameOptions(calls),
			controls: { "example:examples/Buttons": started },
			mount: (_component, container, options) => {
				calls.mounts.push({ theme: undefined, scheme: "", panel: true, props: options.props });
				container.innerHTML = render(options.props);
				return Promise.resolve({
					rerender: (props) => {
						calls.rerenders.push(props);
						container.innerHTML = render(props);
						return Promise.resolve();
					},
					unmount: () => Promise.resolve(),
				});
			},
		});
		await vi.waitFor(() => expect(calls.mounts).toHaveLength(1));
		const shown = () => area().querySelector("button")!.dataset.variant;
		const radios = [...shadow().querySelectorAll<HTMLInputElement>("input[type='radio']")];
		const status = () => shadow().querySelector("[role='status']")!.textContent;

		// It opens on the example's value, with no Unset, and nothing is sent.
		expect(radios.map((radio) => [radio.value, radio.checked])).toEqual([
			["primary", false],
			["secondary", true],
		]);
		expect(shadow().textContent).not.toContain("Set by the example");
		expect(calls.mounts[0]!.props).toEqual({});
		expect(shown()).toBe("secondary");
		expect(status()).toBe("Nothing changed");

		radios[0]!.click();
		await vi.waitFor(() => expect(calls.rerenders).toEqual([{ ufControl0: "primary" }]));
		expect(shown()).toBe("primary");
		expect(status()).toBe("1 changed");

		[...shadow().querySelectorAll("button")]
			.find((each) => each.textContent === "Reset all")!
			.click();
		await vi.waitFor(() => expect(calls.rerenders.at(-1)).toEqual({}));
		expect(shown()).toBe("secondary");
		expect(radios[1]!.checked).toBe(true);
		expect(status()).toBe("Nothing changed");
	});

	it("says an example without controls has none, and renders it", async () => {
		framePage("example=examples/Buttons&controls=true");
		const calls: Calls = { mounts: [], rerenders: [] };
		startFrame({ ...frameOptions(calls), controls: {} });
		await vi.waitFor(() => expect(calls.mounts).toHaveLength(1));
		expect(shadow().querySelector(".uf-body > p")!.textContent).toBe(
			"This example has no controls.",
		);
		// The message shows alone, with no status line.
		expect(shadow().querySelector("[data-uf-status-line]")!.checkVisibility()).toBe(false);
		expect(shadow().querySelectorAll("[data-uf-group], input, select")).toHaveLength(0);
		expect(area().textContent).toBe("Save");
	});

	it("takes the theme message from its parent window only, in the documented shape", async () => {
		framePage("example=examples/Buttons&theme=light");
		const calls: Calls = { mounts: [], rerenders: [] };
		startFrame(frameOptions(calls));
		await vi.waitFor(() => expect(calls.mounts).toHaveLength(1));
		const html = document.documentElement;
		const post = (data: unknown, source: Window = window.parent) =>
			window.dispatchEvent(new MessageEvent("message", { data, source }));
		const ignored: Array<[unknown, Window?]> = [
			[{ type: EMBED_MESSAGE, kind: "theme", theme: "dark" }, window],
			[{ type: EMBED_MESSAGE, kind: "theme", theme: "blue" }],
			[{ type: EMBED_MESSAGE, kind: "theme", theme: "dark", extra: 1 }],
			[{ type: "unframework:preview", kind: "theme", theme: "dark" }],
			[{ type: EMBED_MESSAGE, kind: "resize", theme: "dark" }],
			[[EMBED_MESSAGE, "theme", "dark"]],
			["dark"],
			[null],
		];
		for (const [data, source] of ignored) {
			post(data, source);
			expect(html.dataset.theme, JSON.stringify(data)).toBe("light");
		}
		post({ type: EMBED_MESSAGE, kind: "theme", theme: "dark" });
		expect(html.dataset.theme).toBe("dark");
		expect(html.style.colorScheme).toBe("dark");
		// The mode changes in place: the example rendered once.
		expect(calls.mounts).toHaveLength(1);
	});

	it("shows why for a value it does not take, and mounts nothing", () => {
		for (const [query, message] of [
			["controls=yes", 'The controls parameter takes true, right, left or bottom, not "yes".'],
			["collapsed=true", "The collapsed parameter takes effect only with the controls parameter."],
			["theme=blue", 'The theme parameter takes light or dark, not "blue".'],
			["resize=1", 'The resize parameter takes true, not "1".'],
		]) {
			framePage(`example=examples/Buttons&${query}`);
			const calls: Calls = { mounts: [], rerenders: [] };
			startFrame(frameOptions(calls));
			expect(document.body.textContent, query).toBe(message);
			expect(calls.mounts, query).toEqual([]);
		}
	});
});

describe("an embed's controls on a side (ADR-0141)", () => {
	/** Starts a frame at `query`, `width` × `height`, and waits for its first render. */
	async function start(query: string, width: number, height: number, options?: FrameOptions) {
		await page.viewport(width, height);
		framePage(`example=examples/Buttons&${query}`);
		const calls: Calls = { mounts: [], rerenders: [] };
		startFrame(options ?? frameOptions(calls, undefined, MANY));
		await vi.waitFor(() => expect(area().querySelector("button")).not.toBeNull());
		return calls;
	}

	it("puts the pane right of the example, or left of it, as tall as the frame", async () => {
		for (const [query, side] of [
			["controls=true", "right"],
			["controls=right", "right"],
			["controls=left", "left"],
		] as const) {
			await start(query, 1000, 500);
			const [pane, example] = [box(host()), box(area())];
			if (side === "right") {
				expect(pane.left, query).toBeGreaterThanOrEqual(example.right - 0.5);
			} else {
				expect(pane.right, query).toBeLessThanOrEqual(example.left + 0.5);
			}
			expect([pane.top, pane.bottom], query).toEqual([0, 500]);
			expect([example.top, example.bottom], query).toEqual([0, 500]);
			// The toggle sits at the pane's outer edge, and first in the bar on the left.
			const bar = [...shadow().querySelector(".uf-bar")!.children];
			expect(bar.indexOf(toggle()) === 0, query).toBe(side === "left");
		}
	});

	it("scrolls the pane on its own in a short frame, and keeps the example in view", async () => {
		await start("controls=true", STACKING_WIDTH + 200, 300);
		expect(paneBody().scrollHeight).toBeGreaterThan(paneBody().clientHeight);
		paneBody().scrollTop = paneBody().scrollHeight;
		const save = box(area().querySelector("button")!);
		expect(save.top).toBeGreaterThanOrEqual(0);
		expect(save.bottom).toBeLessThanOrEqual(300);
		// The bar stays at the top while the body scrolls.
		expect(box(shadow().querySelector(".uf-bar")!).top).toBe(0);
		expect(document.documentElement.scrollHeight).toBe(300);
	});

	it("stacks a side pane below the example in a narrow frame", async () => {
		for (const query of ["controls=true", "controls=left"]) {
			await start(query, STACKING_WIDTH - 1, 600);
			expect(box(host()).top, query).toBeGreaterThanOrEqual(box(area()).bottom - 0.5);
			expect(box(host()).height, query).toBeLessThanOrEqual(300.5);
		}
	});

	it("keeps today's bottom pane for `controls=bottom`", async () => {
		await start("controls=bottom", 1000, 500);
		expect(box(host()).top).toBeGreaterThanOrEqual(box(area()).bottom - 0.5);
		expect(box(host()).width).toBe(1000);
	});

	it("reports the example's height, or the pane's up to a limit, with `resize=true`", async () => {
		const reported: Array<number> = [];
		const spy = vi.spyOn(window.parent, "postMessage").mockImplementation((message) => {
			const data = message as { kind?: string; height?: number };
			if (data.kind === "resize") {
				reported.push(data.height!);
			}
		});
		try {
			// Many controls: the pane stops at the limit and scrolls past it.
			await start("controls=true&resize=true", 1000, 800);
			await vi.waitFor(() => expect(reported.at(-1)).toBe(PANE_REPORT_LIMIT));
			expect(paneBody().scrollHeight).toBeGreaterThan(paneBody().clientHeight);

			// A tall example: its own height, and the pane as tall.
			const tall = '<div style="height: 600px">Tall</div><button>Save</button>';
			const calls: Calls = { mounts: [], rerenders: [] };
			await start(
				"controls=true&resize=true",
				1000,
				800,
				frameOptions(calls, undefined, MANY, tall),
			);
			const example = Math.ceil(box(area()).height);
			expect(example).toBeGreaterThan(PANE_REPORT_LIMIT);
			await vi.waitFor(() => expect(reported.at(-1)).toBe(example));
			expect(box(host()).height).toBe(example);

			// Few controls: the pane's own height, and nothing scrolls.
			await start("controls=true&resize=true", 1000, 800, frameOptions(calls));
			await vi.waitFor(() => expect(reported.at(-1)).toBeLessThan(PANE_REPORT_LIMIT));
			expect(paneBody().scrollHeight).toBeLessThanOrEqual(paneBody().clientHeight);
			expect(reported.at(-1)).toBeGreaterThan(
				Math.ceil(box(area().querySelector("button")!).bottom),
			);

			// Collapsed, the rail adds nothing: the example's height alone.
			await start("controls=true&resize=true&collapsed=true", 1000, 800);
			await vi.waitFor(() =>
				expect(reported.at(-1)).toBe(
					Math.ceil(box(area().querySelector("[data-uf-preview-root]")!).height),
				),
			);
		} finally {
			spy.mockRestore();
		}
	});

	it("starts collapsed with `collapsed=true`, and its toggle expands it", async () => {
		await start("controls=true&collapsed=true", 1000, 500);
		expect(toggle().getAttribute("aria-expanded")).toBe("false");
		expect(paneBody().hidden).toBe(true);
		expect(document.body.dataset.ufCollapsed).toBe("");
		expect(Math.round(box(host()).width)).toBe(36);
		toggle().click();
		expect(toggle().getAttribute("aria-expanded")).toBe("true");
		expect(paneBody().hidden).toBe(false);
		expect(Math.round(box(host()).width)).toBe(288);
		// An embed keeps no state: the same URL starts collapsed again, and the shell's is never read.
		expect(localStorage.getItem(SHELL_CONTROLS_KEY)).toBeNull();
		await start("controls=true&collapsed=true", 1000, 500);
		expect(toggle().getAttribute("aria-expanded")).toBe("false");
		localStorage.setItem(SHELL_CONTROLS_KEY, "collapsed");
		await start("controls=true", 1000, 500);
		expect(toggle().getAttribute("aria-expanded")).toBe("true");
	});

	it("names its toggle Controls, tied to the pane's body and its count", async () => {
		await start("controls=true", 1000, 500);
		expect(toggle().getAttribute("aria-label")).toBe("Controls");
		expect(toggle().getAttribute("aria-controls")).toBe(paneBody().id);
		const status = shadow().getElementById(toggle().getAttribute("aria-describedby")!)!;
		expect(status.getAttribute("role")).toBe("status");
		await userEvent.click(page.elementLocator(toggle()));
		expect(toggle().getAttribute("aria-expanded")).toBe("false");
	});

	it("opens an embed URL that worked before sides, and its controls drive the example", async () => {
		const calls: Calls = { mounts: [], rerenders: [] };
		await start("controls=true&theme=dark&resize=true", 1000, 800, frameOptions(calls));
		expect(document.body.textContent).not.toMatch(/parameter takes/);
		expect(document.documentElement.dataset.theme).toBe("dark");
		const radio = shadow().querySelector<HTMLInputElement>("input[value='secondary']")!;
		radio.click();
		await vi.waitFor(() => expect(area().textContent).toBe('{"ufControl0":"secondary"}'));
		expect(calls.rerenders).toEqual([{ ufControl0: "secondary" }]);
	});
});

describe("startFrame, for a shell in a static preview (ADR-0180)", () => {
	const LISTED = ["https://preview.example.com", "https://*.example.org"];

	/** Whether a static frame whose page lists these shells says it is ready to the shell its URL names. */
	function answers(shell: string, shells?: Array<string>, view?: string): Array<unknown> {
		const sent: Array<unknown> = [];
		const spy = vi.spyOn(window.parent, "postMessage").mockImplementation(((
			message: unknown,
			origin: unknown,
		) => {
			sent.push([(message as { kind?: unknown }).kind, origin]);
		}) as typeof window.parent.postMessage);
		try {
			framePage(new URLSearchParams({ shell, ...(view ? { view } : {}) }).toString());
			if (shells) {
				const list = document.createElement("script");
				list.type = "application/json";
				list.id = SHELLS_ELEMENT_ID;
				list.textContent = JSON.stringify(shells);
				document.body.append(list);
			}
			startFrame({ ...frameOptions({ mounts: [], rerenders: [] }), staticPreview: true });
			return sent;
		} finally {
			spy.mockRestore();
		}
	}

	it("answers its own origin and those listed, each at that origin alone", () => {
		for (const shell of [location.origin, LISTED[0]!, "https://a.example.org"]) {
			expect(answers(shell, LISTED), shell).toEqual([["ready", shell]]);
		}
	});

	it("answers no other origin, and none but its own without a list", () => {
		for (const shell of ["https://example.org", "https://evil.com/.example.org", "*", "/", ""]) {
			expect(answers(shell, LISTED), shell).toEqual([]);
			expect(document.body.textContent).toContain("This page is a frame of unframework preview");
		}
		expect(answers(LISTED[0]!)).toEqual([]);
	});

	it("answers any origin with view=examples, and nothing that isn't an origin", () => {
		expect(answers("https://other.example", LISTED, "examples")).toEqual([
			["ready", "https://other.example"],
		]);
		for (const shell of ["*", "/", "", "null", "https://other.example/path"]) {
			expect(answers(shell, LISTED, "examples"), shell).toEqual([]);
		}
		expect(answers("https://other.example", LISTED, "all")).toEqual([]);
	});

	it("renders an example with no props with view=examples, and fails a component", async () => {
		const calls: Calls = { mounts: [], rerenders: [] };
		const sent: Array<Record<string, unknown>> = [];
		const spy = vi.spyOn(window.parent, "postMessage").mockImplementation(((message: unknown) => {
			// An earlier test's embed still reports its height to this window, which no shell reads.
			if ((message as { type?: unknown }).type === PREVIEW_MESSAGE) {
				sent.push(message as Record<string, unknown>);
			}
		}) as typeof window.parent.postMessage);
		try {
			const shell = "https://reader.example";
			framePage(new URLSearchParams({ shell, view: "examples" }).toString());
			const options = frameOptions(calls);
			// The preview has the component, as a built one does: only the view keeps it back.
			options.entries["component:src/Button"] = () => Promise.resolve({ default: {} });
			startFrame({ ...options, staticPreview: true });
			const ask = (seq: number, entry: string) =>
				window.dispatchEvent(
					new MessageEvent("message", {
						source: window.parent,
						origin: shell,
						data: { type: PREVIEW_MESSAGE, kind: "render", seq, entry, props: { html: "<img>" } },
					}),
				);
			ask(1, "example:examples/Buttons");
			ask(2, "example:examples/Buttons");
			ask(3, "component:src/Button");
			await vi.waitFor(() => expect(sent).toHaveLength(4));
			expect(sent.map(({ kind }) => kind)).toEqual(["ready", "rendered", "rendered", "failed"]);
			expect(sent.at(-1)!.message).toBe(
				"This preview shows only its examples to a page it doesn't list.",
			);
			expect(calls.mounts.map(({ props }) => props)).toEqual([{}]);
			expect(calls.rerenders).toEqual([{}]);
		} finally {
			spy.mockRestore();
		}
	});

	it("reads a render again after a redeploy, though the browser kept the one before", async () => {
		const entry = "example:examples/Buttons";
		let deployed = "<button>Before</button>";
		// The browser's cache in front of a host that lets it keep a file for ten minutes: only a
		// request that asks the host sees what it has now.
		const kept = new Map<string, string>();
		vi.stubGlobal("fetch", (file: string, init: RequestInit = {}) => {
			const { cache } = new Request(new URL(file, location.href), init);
			if (cache === "no-cache" || !kept.has(file)) {
				kept.set(file, deployed);
			}
			return Promise.resolve(Response.json({ props: {}, html: kept.get(file) }));
		});
		const open = async () => {
			framePage(new URLSearchParams({ example: "examples/Buttons" }).toString());
			startFrame({
				...frameOptions({ mounts: [], rerenders: [] }),
				staticPreview: true,
				staticRenders: { [entry]: "./renders/0.json" },
				mount: async (_component, container, { props, renderCommand }) => {
					if (!isRenderCommand(renderCommand)) {
						throw new Error("The frame passed no render command.");
					}
					container.innerHTML = (await renderCommand({ id: entry, props })).html;
					return { rerender: () => Promise.resolve(), unmount: () => Promise.resolve() };
				},
			});
			await vi.waitFor(() => expect(document.querySelector("button")).not.toBeNull());
			return document.querySelector("button")!.textContent;
		};
		try {
			await expect(open()).resolves.toBe("Before");
			deployed = "<button>After</button>";
			await expect(open()).resolves.toBe("After");
		} finally {
			vi.unstubAllGlobals();
		}
	});
});
